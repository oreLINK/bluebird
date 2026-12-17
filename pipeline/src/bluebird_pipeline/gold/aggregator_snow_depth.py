"""KPIs ``snow_depth_base`` / ``snow_depth_summit``: snow on the ground (an estimate).

The snow depth at the start of the ski day at the bottom (``level: base``) or
the top (``level: summit``) of the resort's slopes. A mix of two sources, each
doing what it does well:

1. **Anchor**: the snow depth of the Météo-France avalanche bulletin of the
   station's massif (silver ``snow_cover``: cm at 1500, 2000 and 2500 m, north
   and south facing), the latest morning at or before the period's ski day,
   taken at the ``level`` elevation of the station (linear between the
   bulletin's elevations, the bottom one down to the snow limit, the top one
   above it).
2. **Change since then**, member by member of the ensemble forecast
   (``ensemble_hourly`` at ``band``), from that morning (``day_start``) to the
   period's: ``snowfall_factor`` × the snowfall of the hours cold enough to
   snow at that elevation (≤ ``snow_max_c``), minus a melt of
   ``melt_cm_per_degree_day`` (plus ``melt_south_extra_cm`` on south facing
   slopes) per degree-day above 0 °C, the temperature brought from the band to
   the elevation with ``lapse_c_per_km``. The coefficients were fitted on
   season 2025/26 (BRA archive): about 30 % smaller errors than the bulletin
   alone on days the snow changes.

The value is the median over the members of the mean of north and south,
rounded to ``round_cm``; ``p10``/``p90`` give the likely range and the
reliability. The probability is the share of members with at least
``enough_cm``. Not a certified value: the bulletin is only its starting point.
Only the whole-day period (``day``): today and tomorrow. Out of season (no
bulletin) there is no result, which is normal (``empty_ok``).
"""

from __future__ import annotations

from datetime import datetime
from itertools import pairwise
from typing import ClassVar, Literal

import polars as pl
from pydantic import Field

from ..config import Band, StationRef
from ..context import PeriodInstance, RunContext
from ..silver._snow_cover import SNOW_COVER_DATASET
from ._ensemble import member_table
from .base import Aggregator, AggregatorParams, DriverValue, KpiResult, register_aggregator

ASPECTS = ("N", "S")


class SnowDepthParams(AggregatorParams):
    level: Literal["base", "summit"] = Field(description="Bottom or top of the slopes.")
    band: Band = Field(default="mid", description="Ensemble band brought to the level.")
    snowfall_factor: float = Field(
        default=1.4, gt=0, description="cm on the ground per cm of snowfall."
    )
    melt_cm_per_degree_day: float = Field(default=0.7, ge=0)
    melt_south_extra_cm: float = Field(default=0.4, ge=0, description="Extra melt on south slopes.")
    lapse_c_per_km: float = Field(default=6.5, ge=0)
    snow_max_c: float = Field(
        default=1.0, description="Warmest temperature at the level where snowfall still adds snow."
    )
    max_anchor_age_days: int = Field(default=3, ge=0, description="Oldest usable bulletin depth.")
    round_cm: int = Field(default=5, ge=1)
    enough_cm: float = Field(default=60, gt=0, description="Depth counted as enough snow.")


def depth_at(elevation: int, levels: dict[int, float], limit: int | None) -> float:
    """Snow depth at ``elevation`` from the bulletin's depths per elevation.

    Linear between the bulletin's elevations; above the top one, its depth;
    below the bottom one, linear down to 0 at the snow ``limit`` when it is
    lower, else the bottom depth.
    """
    points = sorted(levels.items())
    if not points:
        return 0.0
    (low_z, low_d), (top_z, top_d) = points[0], points[-1]
    if elevation >= top_z:
        return top_d
    if elevation <= low_z:
        if limit is not None and limit < low_z:
            if elevation <= limit:
                return 0.0
            return low_d * (elevation - limit) / (low_z - limit)
        return low_d
    for (z0, d0), (z1, d1) in pairwise(points):
        if z0 <= elevation <= z1:
            return d0 + (d1 - d0) * (elevation - z0) / (z1 - z0)
    return top_d


def rounded(value: float, step: int) -> int:
    return int(round(value / step) * step)


@register_aggregator("snow_depth")
class AggregatorSnowDepth(Aggregator):
    """Snow on the ground at a level: bulletin depth + ensemble snowfall − melt since."""

    version: ClassVar[str] = "2"
    Params: ClassVar[type[AggregatorParams]] = SnowDepthParams
    empty_ok: ClassVar[bool] = True
    required_datasets: ClassVar[tuple[str, ...]] = (SNOW_COVER_DATASET, "ensemble_hourly")
    params: SnowDepthParams

    def anchor(
        self, cover: pl.DataFrame, number: int, period: PeriodInstance
    ) -> tuple[datetime, pl.DataFrame] | None:
        """Latest bulletin morning at or before the ski day, and its rows."""
        rows = cover.filter((pl.col("massif_number") == number) & (pl.col("day") <= period.ski_day))
        if rows.is_empty():
            return None
        day = rows["day"].max()
        if (period.ski_day - day).days > self.params.max_anchor_age_days:
            return None
        local = period.start.tzinfo
        start = datetime.combine(day, period.start.timetz().replace(tzinfo=None), tzinfo=local)
        return start, rows.filter(pl.col("day") == day)

    def compute(self, ctx: RunContext, ref: StationRef, period: PeriodInstance) -> KpiResult | None:
        number = ref.station.avalanche_massif
        if not period.period.native_window or number is None:
            return None
        found = self.anchor(ctx.silver(SNOW_COVER_DATASET), number, period)
        if found is None:
            return None
        since, rows = found
        p = self.params
        elevation = (
            ref.station.elevation.base if p.level == "base" else ref.station.elevation.summit
        )
        # Bulletin depth at the level, per aspect.
        anchor: dict[str, float] = {}
        for aspect in ASPECTS:
            side = rows.filter(pl.col("aspect") == aspect)
            if side.is_empty():
                return None
            levels = dict(
                zip(side["elevation_m"].to_list(), side["depth_cm"].to_list(), strict=True)
            )
            limit = side["limit_m"].drop_nulls()
            anchor[aspect] = depth_at(elevation, levels, int(limit[0]) if len(limit) else None)

        target = period.start
        if target > since:
            ensemble = ctx.silver("ensemble_hourly")
            band_rows = ensemble.filter(
                (pl.col("station_id") == ref.id) & (pl.col("band") == p.band)
            )
            if band_rows.is_empty():
                return None
            band_z = int(band_rows["elevation_m"][0])
            temp = pl.col("temperature_c") - p.lapse_c_per_km / 1000 * (elevation - band_z)
            members = member_table(
                band_rows,
                station_id=ref.id,
                band=p.band,
                start=since,
                end=target,
                aggs={
                    "sf": pl.when(temp <= p.snow_max_c)
                    .then(pl.col("snowfall_cm"))
                    .otherwise(0.0)
                    .sum(),
                    "pdd": temp.clip(lower_bound=0).sum() / 24,
                },
                required=["snowfall_cm", "temperature_c"],
            )
            if members.is_empty():
                return None
        else:
            members = pl.DataFrame({"sf": [0.0], "pdd": [0.0]})

        def depth(aspect: str) -> pl.Expr:
            melt = p.melt_cm_per_degree_day + (p.melt_south_extra_cm if aspect == "S" else 0)
            change = p.snowfall_factor * pl.col("sf") - melt * pl.col("pdd")
            return (anchor[aspect] + change).clip(lower_bound=0)

        table = members.select(N=depth("N"), S=depth("S")).with_columns(
            depth=(pl.col("N") + pl.col("S")) / 2
        )
        scenarios = members.height if target > since else 0

        def q(column: str, quantile: float) -> int:
            return rounded(
                float(table[column].quantile(quantile, interpolation="linear")), p.round_cm
            )

        drivers: dict[str, DriverValue] = {
            "depth_cm_p10": q("depth", 0.1),
            "depth_cm_p50": q("depth", 0.5),
            "depth_cm_p90": q("depth", 0.9),
            "north_cm": q("N", 0.5),
            "south_cm": q("S", 0.5),
            "bulletin_cm": rounded((anchor["N"] + anchor["S"]) / 2, p.round_cm),
            "bulletin_day": since.date().isoformat(),
            "elevation_m": elevation,
            "members": scenarios,
        }
        return self.result(
            ctx,
            ref,
            period,
            probability=float((table["depth"] >= p.enough_cm).cast(pl.Float64).mean()),
            members=scenarios,
            window_start=since,
            window_end=target,
            drivers=drivers,
            # The bulletin's own morning: no scenario to compare, as reliable as the bulletin.
            confidence="high" if scenarios == 0 else None,
        )
