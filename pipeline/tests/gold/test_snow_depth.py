"""Snow on the ground at the base and the top: bulletin depth, plus snowfall, minus melt."""

from __future__ import annotations

from datetime import UTC, date, datetime

import polars as pl
from _factories import ensemble_frame

from bluebird_pipeline.config import Config
from bluebird_pipeline.context import RunContext
from bluebird_pipeline.demo import demo_snow_cover
from bluebird_pipeline.gold import AGGREGATORS
from bluebird_pipeline.gold.aggregator_snow_depth import depth_at
from bluebird_pipeline.gold.base import KpiResult
from bluebird_pipeline.silver._snow_cover import SNOW_COVER_DATASET, SNOW_COVER_SCHEMA
from bluebird_pipeline.storage import LocalStorage

NOW = datetime(2027, 1, 15, 5, 7, tzinfo=UTC)  # the 06:00 refresh (Paris)
TODAY, TOMORROW = date(2027, 1, 15), date(2027, 1, 16)
ISSUED = datetime(2027, 1, 14, 15, 50, tzinfo=UTC)

# Haute-Bigorre (Cauterets: base 1850, mid 2130, summit 2415).
DEPTHS = {"N": {1500: 40, 2000: 100, 2500: 160}, "S": {1500: 20, 2000: 60, 2500: 120}}


def cover(day: date, number: int = 66) -> list[dict]:
    return [
        {
            "massif_number": number,
            "day": day,
            "elevation_m": z,
            "aspect": aspect,
            "depth_cm": depth,
            "limit_m": 1300,
            "issued_at": ISSUED,
        }
        for aspect, levels in DEPTHS.items()
        for z, depth in levels.items()
    ]


def run(
    repo_config: Config,
    tmp_path,
    rows: list[dict],
    *,
    kpi_id: str = "snow_depth_base",
    snow: float = 0.0,
    temp: float = -5.0,
    round_cm: int = 1,
) -> dict[date, KpiResult]:
    ctx = RunContext.create(repo_config, LocalStorage(tmp_path), now=NOW)
    ctx._silver_cache[SNOW_COVER_DATASET] = pl.DataFrame(rows, schema=SNOW_COVER_SCHEMA)
    # Half the members get `snow` cm per hour from 14 January 10:00 to 20:00 UTC;
    # both bands at 2000 m.
    ctx._silver_cache["ensemble_hourly"] = ensemble_frame(
        stations=["cauterets"],
        bands=["mid", "summit"],
        members=10,
        start=datetime(2027, 1, 13, tzinfo=UTC),
        hours=96,
        values=lambda station, member, when: {
            "snowfall_cm": snow if member < 5 and 10 < when.hour <= 20 and when.day == 14 else 0.0,
            "temperature_c": temp,
        },
    )
    kpi = ctx.config.kpi(kpi_id)
    kpi = kpi.model_copy(update={"params": {**kpi.params, "round_cm": round_cm}})
    results = AGGREGATORS.get(kpi.aggregator)(kpi).aggregate(ctx)
    return {r.forecast_date: r for r in results if r.station_id == "cauterets"}


def test_depth_between_the_bulletin_elevations() -> None:
    levels = {1500: 40.0, 2000: 100.0, 2500: 160.0}
    assert depth_at(2000, levels, None) == 100
    assert depth_at(2250, levels, None) == 130
    assert depth_at(2800, levels, None) == 160  # above the top: its depth
    assert depth_at(1400, levels, None) == 40  # below the bottom, no limit: its depth
    assert depth_at(1400, levels, 1300) == 20  # half way to the snow limit
    assert depth_at(1200, levels, 1300) == 0


def test_snowfall_since_the_bulletin_is_added(repo_config: Config, tmp_path) -> None:
    # Yesterday morning's bulletin; 10 h of 0.5 cm/h for half the members, no melt.
    results = run(repo_config, tmp_path, cover(date(2027, 1, 14)), snow=0.5)
    today = results[TODAY]
    # Base 1850 m: north 82, south 48 -> 65 cm; + 1.4 x 5 cm for half the members.
    assert today.drivers["depth_cm_p10"] == 65
    assert today.drivers["depth_cm_p90"] == 72
    assert today.drivers["bulletin_cm"] == 65
    assert today.drivers["bulletin_day"] == "2027-01-14"
    assert today.drivers["elevation_m"] == 1850
    assert today.drivers["members"] == 10
    assert today.probability == 1.0  # every member has 40 cm or more at the base
    assert today.window_start == datetime(2027, 1, 14, 5, tzinfo=UTC)
    assert set(results) == {TODAY, TOMORROW}

    # Summit 2415 m: north 149.8, south 109.8 -> 129.8 cm, same snowfall.
    top = run(repo_config, tmp_path, cover(date(2027, 1, 14)), kpi_id="snow_depth_summit", snow=0.5)
    assert top[TODAY].drivers["depth_cm_p10"] == 130
    assert top[TODAY].drivers["depth_cm_p90"] == 137
    assert top[TODAY].drivers["elevation_m"] == 2415


def test_rain_at_the_base_adds_no_snow_and_south_melts_more(repo_config: Config, tmp_path) -> None:
    # +3 °C at 2000 m: about +4 °C at the base (rain, melt), +0.3 °C at the summit (snow).
    base = run(repo_config, tmp_path, cover(date(2027, 1, 14)), snow=0.5, temp=3.0)[TODAY]
    assert base.drivers["depth_cm_p10"] == base.drivers["depth_cm_p90"] == 61
    assert base.drivers["north_cm"] == 79  # 82 - 0.7 x 3.98 degree-days
    assert base.drivers["south_cm"] == 44  # 48 - 1.1 x 3.98
    top = run(
        repo_config,
        tmp_path,
        cover(date(2027, 1, 14)),
        kpi_id="snow_depth_summit",
        snow=0.5,
        temp=3.0,
    )[TODAY]
    assert top.drivers["depth_cm_p10"] == 130
    assert top.drivers["depth_cm_p90"] == 137


def test_the_bulletin_morning_itself_is_the_bulletin_value(repo_config: Config, tmp_path) -> None:
    results = run(repo_config, tmp_path, cover(TODAY), round_cm=5)
    today = results[TODAY]
    assert today.drivers["depth_cm_p50"] == 65  # the bulletin at the base, rounded to 5 cm
    assert today.drivers["members"] == 0
    assert today.confidence == "high"


def test_no_result_without_a_recent_bulletin(repo_config: Config, tmp_path) -> None:
    assert run(repo_config, tmp_path, cover(date(2027, 1, 10))) == {}  # 5 days old
    assert run(repo_config, tmp_path, cover(date(2027, 1, 14), number=73)) == {}  # another massif
    assert run(repo_config, tmp_path, []) == {}


def test_demo_snow_cover_feeds_every_massif(repo_config: Config, tmp_path) -> None:
    ctx = RunContext.create(repo_config, LocalStorage(tmp_path), now=NOW)
    frame = demo_snow_cover(ctx)
    assert frame.schema == SNOW_COVER_SCHEMA
    numbers = {ref.station.avalanche_massif for ref in ctx.stations()}
    assert numbers <= set(frame["massif_number"].to_list())
    assert frame["day"].max() == date(2027, 1, 14)  # today's bulletin is not out at 06:00
