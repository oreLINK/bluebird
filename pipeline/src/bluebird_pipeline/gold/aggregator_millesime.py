"""KPI ``millesime``: a rating of the ski day out of 100, from the other live KPIs.

The day of a resort is rated like a vintage. Five pillars, each from 0 to 1,
are read from the results of KPIs already configured in ``kpis.yaml`` (their
ids are the ``inputs`` param, their own params apply):

- snow cover (``snow_depth_base``, ``snow_depth_summit``): each depth through
  a piecewise-linear curve (0 cm -> 0, ``depth_mid_cm`` -> ``depth_mid_pct`` %,
  ``depth_full_cm`` -> 1), the base weighing ``base_share_pct`` %;
- snow quality: ``0.5 + 0.5 * (good - bad)``, good = the highest probability
  of on-piste powder or spring snow, bad = of hard or heavy snow;
- sky: ``sun_share_pct`` % of the sunny share of the ski hours + the rest x
  (1 - the white day probability);
- wind: 1 - the probability of lifts slowed or stopped by the wind;
- comfort: the mean of (1 - the wind chill probability) and the mild day one.

Rating, on the scale of the wine guides (``rating_floor`` to 100, 50 by
default: a day with every pillar at 0 is a 50, every pillar at 1 a 100) =
``rating_floor`` + (100 - ``rating_floor``) x the weighted sum of the pillars
(weights in %), a whole number, then capped by the lowest cap that applies
(thin snow, avalanche danger 4 or 5, strong wind on the lifts, a white day).
The probability is the rating's position between the floor and 100
(invariant 6).

The aggregator computes its inputs itself, from the same silver tables, with
the input KPIs' aggregators: the gold step keeps one independent job per KPI
(no order between them). Without both snow depths (no bulletin, out of
season) there is no rating (``empty_ok``); the avalanche level is optional.

Reliability is the lowest of: both snow depths, the snow quality KPI that
decides the pillar (the most likely of the four), the sunny hours. The
``rating_low`` / ``rating_high`` drivers rate the low and high scenarios of
the snow depths and the sunny hours.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import ClassVar

from pydantic import BaseModel, ConfigDict, Field, model_validator

from ..config import Config, StationRef
from ..context import PeriodInstance, RunContext
from ..silver._avalanche import AVALANCHE_DATASET
from ..silver._snow_cover import SNOW_COVER_DATASET
from .base import (
    AGGREGATORS,
    Aggregator,
    AggregatorParams,
    Confidence,
    DriverValue,
    KpiResult,
    register_aggregator,
)

RANK: dict[Confidence, int] = {"low": 0, "medium": 1, "high": 2}


class MillesimeInputs(BaseModel):
    """Ids of the KPIs (config/kpis.yaml) the rating reads, by role."""

    model_config = ConfigDict(extra="forbid")

    depth_base: str = "snow_depth_base"
    depth_summit: str = "snow_depth_summit"
    powder: str = "onpiste_powder_chance"
    spring: str = "spring_snow_chance"
    hard: str = "hard_snow_chance"
    heavy: str = "heavy_snow_chance"
    sun: str = "sunny_slot_chance"
    whiteout: str = "whiteout_chance"
    lift_wind: str = "lift_wind_chance"
    wind_chill: str = "wind_chill_chance"
    mild: str = "mild_day_chance"
    avalanche: str = "avalanche_risk"

    def roles(self) -> dict[str, str]:
        return self.model_dump()


#: Inputs without which there is no rating; the others are needed too, except these.
OPTIONAL_ROLES = frozenset({"avalanche"})


class MillesimeParams(AggregatorParams):
    inputs: MillesimeInputs = Field(default_factory=MillesimeInputs)
    #: Weights of the pillars, in % of the rating (they add up to 100).
    weight_snow_cover: float = Field(default=30, ge=0, le=100)
    weight_snow_quality: float = Field(default=25, ge=0, le=100)
    weight_sky: float = Field(default=20, ge=0, le=100)
    weight_wind: float = Field(default=15, ge=0, le=100)
    weight_comfort: float = Field(default=10, ge=0, le=100)
    depth_mid_cm: float = Field(default=50, gt=0)
    depth_mid_pct: float = Field(default=60, gt=0, lt=100)
    depth_full_cm: float = Field(default=100, gt=0)
    base_share_pct: float = Field(default=40, ge=0, le=100)
    sun_share_pct: float = Field(default=70, ge=0, le=100)
    thin_base_cm: float = Field(default=20, ge=0)
    thin_summit_cm: float = Field(default=30, ge=0)
    #: The lowest rating (every pillar at 0), as in the wine guides' scale out of 100.
    rating_floor: float = Field(default=50, ge=0, lt=100)
    thin_cap: float = Field(default=60, ge=0, le=100)
    avalanche_5_cap: float = Field(default=65, ge=0, le=100)
    avalanche_4_cap: float = Field(default=85, ge=0, le=100)
    lift_wind_min_pct: float = Field(default=70, ge=0, le=100)
    lift_wind_cap: float = Field(default=70, ge=0, le=100)
    whiteout_min_pct: float = Field(default=70, ge=0, le=100)
    whiteout_cap: float = Field(default=75, ge=0, le=100)

    @model_validator(mode="after")
    def _consistent(self) -> MillesimeParams:
        total = (
            self.weight_snow_cover
            + self.weight_snow_quality
            + self.weight_sky
            + self.weight_wind
            + self.weight_comfort
        )
        if abs(total - 100) > 1e-6:
            raise ValueError(f"the five weights must add up to 100 (got {total:g})")
        if self.depth_full_cm <= self.depth_mid_cm:
            raise ValueError("`depth_full_cm` must be above `depth_mid_cm`")
        caps = (
            self.thin_cap,
            self.avalanche_5_cap,
            self.avalanche_4_cap,
            self.lift_wind_cap,
            self.whiteout_cap,
        )
        if any(cap < self.rating_floor for cap in caps):
            raise ValueError("every cap must be at or above `rating_floor`")
        return self


@dataclass(frozen=True)
class DayInputs:
    """What the rating reads for one station and one day (probabilities in 0..1)."""

    depth_base_cm: float
    depth_summit_cm: float
    powder: float
    spring: float
    hard: float
    heavy: float
    sunny_pct: float
    whiteout: float
    lift_wind: float
    wind_chill: float
    mild: float
    avalanche_level: int | None = None


@dataclass(frozen=True)
class Rating:
    """The rating of a day and how it was reached (pillars in 0..1)."""

    rating: float
    base: float
    pillars: dict[str, float]
    cap: str | None
    cap_value: float | None


def depth_score(depth_cm: float, p: MillesimeParams) -> float:
    """0 cm -> 0, ``depth_mid_cm`` -> ``depth_mid_pct`` %, ``depth_full_cm`` and more -> 1."""
    depth = max(0.0, depth_cm)
    mid = p.depth_mid_pct / 100
    if depth <= p.depth_mid_cm:
        return mid * depth / p.depth_mid_cm
    if depth >= p.depth_full_cm:
        return 1.0
    span = (depth - p.depth_mid_cm) / (p.depth_full_cm - p.depth_mid_cm)
    return mid + (1 - mid) * span


def caps_of(day: DayInputs, p: MillesimeParams) -> list[tuple[str, float]]:
    """Caps that apply to the day: ``(reason, highest rating allowed)``."""
    caps: list[tuple[str, float]] = []
    if day.depth_base_cm < p.thin_base_cm and day.depth_summit_cm < p.thin_summit_cm:
        caps.append(("thin_snow", p.thin_cap))
    if day.avalanche_level is not None and day.avalanche_level >= 5:
        caps.append(("avalanche", p.avalanche_5_cap))
    elif day.avalanche_level == 4:
        caps.append(("avalanche", p.avalanche_4_cap))
    if 100 * day.lift_wind >= p.lift_wind_min_pct:
        caps.append(("lift_wind", p.lift_wind_cap))
    if 100 * day.whiteout >= p.whiteout_min_pct:
        caps.append(("whiteout", p.whiteout_cap))
    return caps


def rate_day(day: DayInputs, p: MillesimeParams) -> Rating:
    """The rating out of 100 of one day (whole, from ``rating_floor``): weighted pillars, caps."""
    clamp = lambda x: min(1.0, max(0.0, x))  # noqa: E731
    base_share, sun_share = p.base_share_pct / 100, p.sun_share_pct / 100
    pillars = {
        "snow_cover": base_share * depth_score(day.depth_base_cm, p)
        + (1 - base_share) * depth_score(day.depth_summit_cm, p),
        "snow_quality": clamp(0.5 + 0.5 * (max(day.powder, day.spring) - max(day.hard, day.heavy))),
        "sky": sun_share * clamp(day.sunny_pct / 100) + (1 - sun_share) * (1 - day.whiteout),
        "wind": 1 - clamp(day.lift_wind),
        "comfort": ((1 - clamp(day.wind_chill)) + clamp(day.mild)) / 2,
    }
    weights = {
        "snow_cover": p.weight_snow_cover,
        "snow_quality": p.weight_snow_quality,
        "sky": p.weight_sky,
        "wind": p.weight_wind,
        "comfort": p.weight_comfort,
    }
    share = sum(weights[name] * value for name, value in pillars.items()) / 100
    base = p.rating_floor + (100 - p.rating_floor) * share
    caps = caps_of(day, p)
    cap, cap_value = min(caps, key=lambda c: c[1]) if caps else (None, None)
    rating = min(base, cap_value) if cap_value is not None else base
    return Rating(
        rating=round(rating),
        base=round(base),
        pillars=pillars,
        cap=cap if cap_value is not None and cap_value < base else None,
        cap_value=cap_value if cap_value is not None and cap_value < base else None,
    )


def _num(result: KpiResult, driver: str) -> float | None:
    value = result.drivers.get(driver)
    return float(value) if isinstance(value, int | float) else None


@register_aggregator("millesime")
class AggregatorMillesime(Aggregator):
    """Rating of the ski day out of 100, from snow, snow quality, sky, wind and comfort."""

    # 2: out of 100 from a floor of 50 (the wine guides' scale), was out of 10.
    version: ClassVar[str] = "2"
    Params: ClassVar[type[AggregatorParams]] = MillesimeParams
    empty_ok: ClassVar[bool] = True
    # The datasets of its inputs: the snow depths need the bulletin's snow cover.
    required_datasets: ClassVar[tuple[str, ...]] = ("ensemble_hourly", SNOW_COVER_DATASET)
    optional_datasets: ClassVar[tuple[str, ...]] = (AVALANCHE_DATASET,)
    params: MillesimeParams

    def config_errors(self, config: Config) -> list[str]:
        """Each input must be an enabled live KPI computed for every period of the rating."""
        errors: list[str] = []
        kpis = {k.id: k for k in config.kpis}
        for role, kpi_id in self.params.inputs.roles().items():
            kpi = kpis.get(kpi_id)
            if kpi is None:
                errors.append(f"input '{role}' is unknown KPI '{kpi_id}'")
            elif kpi.kind != "live" or not kpi.enabled:
                errors.append(f"input '{role}': KPI '{kpi_id}' is not an enabled live KPI")
            elif missing := sorted(set(self.kpi.periods) - set(kpi.periods)):
                errors.append(
                    f"input '{role}': KPI '{kpi_id}' is not computed for {', '.join(missing)}"
                )
        return errors

    def aggregate(self, ctx: RunContext) -> list[KpiResult]:
        errors = self.config_errors(ctx.config)
        if errors:
            raise ValueError("; ".join(errors))
        self._inputs: dict[str, Aggregator] = {}
        for role, kpi_id in self.params.inputs.roles().items():
            kpi = ctx.config.kpi(kpi_id)
            aggregator = AGGREGATORS.get(kpi.aggregator)(kpi)
            assert isinstance(aggregator, Aggregator)
            self._inputs[role] = aggregator
        return super().aggregate(ctx)

    def _input(
        self, role: str, ctx: RunContext, ref: StationRef, period: PeriodInstance
    ) -> KpiResult | None:
        try:
            return self._inputs[role].compute(ctx, ref, period)
        except FileNotFoundError:
            if role in OPTIONAL_ROLES:  # e.g. no avalanche bulletin today
                return None
            raise

    def compute(self, ctx: RunContext, ref: StationRef, period: PeriodInstance) -> KpiResult | None:
        p = self.params
        results = {role: self._input(role, ctx, ref, period) for role in p.inputs.roles()}
        if any(results[role] is None for role in results if role not in OPTIONAL_ROLES):
            return None
        r = {role: res for role, res in results.items() if res is not None}

        def depth(role: str, driver: str) -> float | None:
            return _num(r[role], driver)

        sun = r["sun"]
        sunny_pct = _num(sun, "sunny_pct_p50")
        hours = {q: _num(sun, f"sunny_hours_{q}") for q in ("p10", "p50", "p90")}
        depths = {
            q: (depth("depth_base", f"depth_cm_{q}"), depth("depth_summit", f"depth_cm_{q}"))
            for q in ("p10", "p50", "p90")
        }
        if sunny_pct is None or None in depths["p50"]:
            return None
        avalanche = r.get("avalanche")
        level = _num(avalanche, "level") if avalanche is not None else None

        def day(q: str) -> DayInputs:
            base, summit = depths[q]
            base = depths["p50"][0] if base is None else base
            summit = depths["p50"][1] if summit is None else summit
            pct = sunny_pct
            h50, hq = hours["p50"], hours[q]
            if q != "p50" and h50 and hq is not None:
                pct = min(100.0, sunny_pct * hq / h50)
            elif q != "p50" and hq is not None and sunny_pct == 0:
                window_h = (sun.window_end - sun.window_start).total_seconds() / 3600
                pct = min(100.0, 100 * hq / window_h) if window_h > 0 else 0.0
            return DayInputs(
                depth_base_cm=float(base or 0),
                depth_summit_cm=float(summit or 0),
                powder=r["powder"].probability,
                spring=r["spring"].probability,
                hard=r["hard"].probability,
                heavy=r["heavy"].probability,
                sunny_pct=pct,
                whiteout=r["whiteout"].probability,
                lift_wind=r["lift_wind"].probability,
                wind_chill=r["wind_chill"].probability,
                mild=r["mild"].probability,
                avalanche_level=int(level) if level is not None else None,
            )

        mid, low, high = rate_day(day("p50"), p), rate_day(day("p10"), p), rate_day(day("p90"), p)
        quality = max(
            (r["powder"], r["spring"], r["hard"], r["heavy"]), key=lambda res: res.probability
        )
        confidence = min(
            (
                r["depth_base"].confidence,
                r["depth_summit"].confidence,
                quality.confidence,
                sun.confidence,
            ),
            key=RANK.__getitem__,
        )
        members = (
            min(res.members for res in r.values() if res.members > 0)
            if any(res.members > 0 for res in r.values())
            else 0
        )
        drivers: dict[str, DriverValue] = {
            "rating": mid.rating,
            "rating_low": min(low.rating, high.rating),
            "rating_high": max(low.rating, high.rating),
            "rating_before_cap": mid.base,
            "cap": mid.cap,
            "cap_value": mid.cap_value,
            **{f"{name}_score": round(100 * value) for name, value in mid.pillars.items()},
            "depth_base_cm": depths["p50"][0],
            "depth_summit_cm": depths["p50"][1],
            "sunny_pct": sunny_pct,
            "avalanche_level": int(level) if level is not None else None,
            "members": members,
        }
        return self.result(
            ctx,
            ref,
            period,
            probability=(mid.rating - p.rating_floor) / (100 - p.rating_floor),
            members=members,
            window_start=sun.window_start,
            window_end=sun.window_end,
            drivers=drivers,
            confidence=confidence,
        )
