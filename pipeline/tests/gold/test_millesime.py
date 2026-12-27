"""KPI ``millesime``: the rating of the ski day out of 100, from the other live KPIs."""

from __future__ import annotations

from dataclasses import replace
from datetime import UTC, datetime
from types import SimpleNamespace

import pytest
from pydantic import ValidationError

from bluebird_pipeline.checks import plugin_errors
from bluebird_pipeline.config import Config
from bluebird_pipeline.context import RunContext
from bluebird_pipeline.gold import AGGREGATORS
from bluebird_pipeline.gold.aggregator_millesime import (
    AggregatorMillesime,
    DayInputs,
    MillesimeParams,
    caps_of,
    depth_score,
    rate_day,
)
from bluebird_pipeline.gold.base import Aggregator, KpiResult
from bluebird_pipeline.storage import LocalStorage

P = MillesimeParams()

GREAT = DayInputs(
    depth_base_cm=120,
    depth_summit_cm=200,
    powder=1.0,
    spring=0.0,
    hard=0.0,
    heavy=0.0,
    sunny_pct=100,
    whiteout=0.0,
    lift_wind=0.0,
    wind_chill=0.0,
    mild=1.0,
    avalanche_level=2,
)


def test_depth_curve() -> None:
    assert depth_score(0, P) == 0
    assert depth_score(25, P) == pytest.approx(0.3)
    assert depth_score(50, P) == pytest.approx(0.6)
    assert depth_score(75, P) == pytest.approx(0.8)
    assert depth_score(100, P) == 1
    assert depth_score(300, P) == 1
    assert depth_score(-5, P) == 0


def test_a_perfect_day_is_a_hundred() -> None:
    rating = rate_day(GREAT, P)
    assert rating.rating == 100
    assert rating.cap is None
    assert all(value == pytest.approx(1) for value in rating.pillars.values())


def test_the_worked_example_is_a_premier_cru() -> None:
    """The example of docs/kpi/millesime: 180 cm at the top, 60 cm at the base, powder, sun."""
    day = DayInputs(
        depth_base_cm=60,
        depth_summit_cm=180,
        powder=0.7,
        spring=0.0,
        hard=0.1,
        heavy=0.0,
        sunny_pct=100,
        whiteout=0.5,
        lift_wind=0.1,
        wind_chill=0.8,
        mild=1.0,
    )
    rating = rate_day(day, P)
    # snow cover 0.4 x 0.68 + 0.6 x 1, quality 0.8, sky 0.85, wind 0.9, comfort 0.6
    assert rating.pillars["snow_cover"] == pytest.approx(0.872)
    assert rating.pillars["snow_quality"] == pytest.approx(0.8)
    assert rating.pillars["sky"] == pytest.approx(0.85)
    assert rating.pillars["comfort"] == pytest.approx(0.6)
    # share (26.16 + 20 + 17 + 13.5 + 6) / 100 = 0.8266, then 50 + 50 x 0.8266
    assert rating.rating == 91
    assert rating.cap is None


@pytest.mark.parametrize(
    ("change", "cap", "value"),
    [
        ({"depth_base_cm": 10, "depth_summit_cm": 20}, "thin_snow", 60),
        ({"avalanche_level": 5}, "avalanche", 65),
        ({"avalanche_level": 4}, "avalanche", 80),
        ({"lift_wind": 0.7}, "lift_wind", 70),
        ({"whiteout": 0.75}, "whiteout", 75),
    ],
)
def test_caps(change: dict, cap: str, value: float) -> None:
    rating = rate_day(replace(GREAT, **change), P)
    assert rating.cap == cap
    assert rating.cap_value == value
    assert rating.rating == value
    assert rating.base > value


def test_the_lowest_cap_wins_and_a_cap_above_the_rating_is_not_shown() -> None:
    day = replace(GREAT, avalanche_level=4, lift_wind=0.8)
    assert {c for c, _ in caps_of(day, P)} == {"avalanche", "lift_wind"}
    assert rate_day(day, P).cap == "lift_wind"
    poor = replace(
        GREAT,
        avalanche_level=4,
        depth_base_cm=30,
        depth_summit_cm=40,
        powder=0,
        hard=1,
        sunny_pct=0,
        whiteout=0.6,
        mild=0,
        wind_chill=1,
    )
    rating = rate_day(poor, P)
    assert rating.rating < 80
    assert rating.cap is None


def test_snow_on_the_base_alone_is_not_thin() -> None:
    assert caps_of(replace(GREAT, depth_base_cm=10, depth_summit_cm=80), P) == []


def test_weights_must_add_up_to_100() -> None:
    with pytest.raises(ValidationError, match="add up to 100"):
        MillesimeParams(weight_snow_cover=40)


def test_inputs_of_the_repo_config_are_consistent(repo_config: Config) -> None:
    kpi = repo_config.kpi("millesime")
    assert AggregatorMillesime(kpi).config_errors(repo_config) == []
    assert plugin_errors(repo_config) == []


def test_an_unknown_or_disabled_input_is_an_error(repo_config: Config) -> None:
    kpi = repo_config.kpi("millesime")
    params = {**kpi.params, "inputs": {"sun": "nope"}}
    other = kpi.model_copy(update={"params": params})
    assert "input 'sun' is unknown KPI 'nope'" in AggregatorMillesime(other).config_errors(
        repo_config
    )
    # config_errors only reads the KPIs of the configuration.
    disabled = SimpleNamespace(
        kpis=[
            k.model_copy(update={"enabled": False}) if k.id == "mild_day_chance" else k
            for k in repo_config.kpis
        ]
    )
    errors = AggregatorMillesime(kpi).config_errors(disabled)  # type: ignore[arg-type]
    assert errors == ["input 'mild': KPI 'mild_day_chance' is not an enabled live KPI"]


class Fixed(Aggregator):
    """An input KPI returning fixed results (probability and drivers)."""

    id = "fixed"

    def __init__(self, kpi, probability: float, drivers: dict, confidence="high") -> None:
        super().__init__(kpi.model_copy(update={"params": {}}))
        self.values = (probability, drivers, confidence)

    def compute(self, ctx, ref, period) -> KpiResult | None:
        probability, drivers, confidence = self.values
        return self.result(
            ctx,
            ref,
            period,
            probability=probability,
            members=91,
            window_start=period.start,
            window_end=period.end,
            drivers=drivers,
            confidence=confidence,
        )


def stub_run(repo_config: Config, tmp_path, inputs: dict[str, Aggregator]) -> list[KpiResult]:
    ctx = RunContext.create(
        repo_config, LocalStorage(tmp_path), now=datetime(2027, 1, 15, 5, 7, tzinfo=UTC)
    )
    kpi = ctx.config.kpi("millesime")
    aggregator = AGGREGATORS.get(kpi.aggregator)(kpi)
    assert isinstance(aggregator, AggregatorMillesime)
    aggregator._inputs = inputs
    return Aggregator.aggregate(aggregator, ctx)


def great_inputs(repo_config: Config, **overrides: Aggregator) -> dict[str, Aggregator]:
    kpi = repo_config.kpi("millesime")
    depth = {"depth_cm_p10": 100, "depth_cm_p50": 120, "depth_cm_p90": 150}
    sun = {"sunny_pct_p50": 100, "sunny_hours_p10": 6, "sunny_hours_p50": 8, "sunny_hours_p90": 8}
    inputs: dict[str, Aggregator] = {
        "depth_base": Fixed(kpi, 0.9, depth),
        "depth_summit": Fixed(kpi, 0.9, {k: v + 80 for k, v in depth.items()}),
        "powder": Fixed(kpi, 1.0, {}),
        "spring": Fixed(kpi, 0.0, {}),
        "hard": Fixed(kpi, 0.0, {}),
        "heavy": Fixed(kpi, 0.0, {}),
        "sun": Fixed(kpi, 1.0, sun, "medium"),
        "whiteout": Fixed(kpi, 0.0, {}),
        "lift_wind": Fixed(kpi, 0.0, {}),
        "wind_chill": Fixed(kpi, 0.0, {}),
        "mild": Fixed(kpi, 1.0, {}),
        "avalanche": Fixed(kpi, 0.25, {"level": 2}),
    }
    return {**inputs, **overrides}


def test_compute_from_the_input_kpis(repo_config: Config, tmp_path) -> None:
    results = stub_run(repo_config, tmp_path, great_inputs(repo_config))
    days = repo_config.periods.horizon_days  # every day of the horizon
    assert len(results) == days * len(repo_config.station_refs())
    first = results[0]
    assert first.period_id == "day"
    assert first.drivers["rating"] == 100
    assert first.probability == 1
    assert first.confidence == "medium"  # the sunshine's
    # The low scenario: 6 sunny hours of 8.
    assert first.drivers["rating_low"] < first.drivers["rating_high"] == 100
    assert first.drivers["cap"] is None


def test_no_rating_without_a_snow_depth(repo_config: Config, tmp_path) -> None:
    kpi = repo_config.kpi("millesime")

    class Empty(Fixed):
        def compute(self, ctx, ref, period):
            return None

    inputs = great_inputs(repo_config, depth_summit=Empty(kpi, 0, {}))
    assert stub_run(repo_config, tmp_path, inputs) == []


def test_the_avalanche_level_is_optional(repo_config: Config, tmp_path) -> None:
    kpi = repo_config.kpi("millesime")

    class Missing(Fixed):
        def compute(self, ctx, ref, period):
            raise FileNotFoundError("no avalanche bulletin")

    results = stub_run(
        repo_config, tmp_path, great_inputs(repo_config, avalanche=Missing(kpi, 0, {}))
    )
    assert results and results[0].drivers["avalanche_level"] is None
    level_5 = great_inputs(repo_config, avalanche=Fixed(kpi, 1, {"level": 5}))
    capped = stub_run(repo_config, tmp_path, level_5)[0]
    assert (capped.drivers["rating"], capped.drivers["cap"]) == (65, "avalanche")
