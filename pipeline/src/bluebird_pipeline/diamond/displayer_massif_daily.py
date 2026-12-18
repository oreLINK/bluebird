"""One JSON payload per massif with every KPI ranking, per period.

Outputs (relative to the storage root):

- ``diamond/{massif_id}/latest.json``: what the site loads.
- ``diamond/{massif_id}/{ski_day}.json``: dated archive of the same payload.

Only periods not over at the run time are published, and each period keeps the
time its values were computed: values carried over from an earlier run (see
``gold.base.read_gold``) are older than the payload, which the site flags.
``diamond/manifest.json`` is written by the final status step
(:mod:`._status`), once every massif is done.
"""

from __future__ import annotations

import polars as pl

from ..config import Kpi, Massif
from ..context import RunContext
from ..gold.base import KpiResult, frame_to_results, read_gold
from ..storage import diamond_key
from ._payload import kpi_source_ids, source_payloads, station_payloads
from .base import DiamondArtifact, Displayer, register_displayer
from .models import (
    DiamondKpi,
    DiamondKpiPeriod,
    DiamondMassifDaily,
    DiamondRankingEntry,
)


@register_displayer("massif_daily")
class DisplayerMassifDaily(Displayer):
    """Rank stations for every live KPI and period of every massif.

    Highest probability first, or lowest for a KPI with ``order: asc``.
    """

    def display(self, ctx: RunContext) -> list[DiamondArtifact]:
        gold = read_gold(ctx, [kpi.id for kpi in ctx.config.enabled_kpis(kind="live")])
        if gold.is_empty():
            raise FileNotFoundError(
                f"no gold data for {ctx.run_date} or the day before; run the gold layer first"
            )
        artifacts: list[DiamondArtifact] = []
        for massif in ctx.massifs():
            payload = self._massif_payload(ctx, massif, gold)
            if not payload.kpis:
                continue
            artifacts += [
                DiamondArtifact(diamond_key(massif.id, "latest"), payload),
                DiamondArtifact(diamond_key(massif.id, ctx.run_date.isoformat()), payload),
            ]
        return artifacts

    def _kpi_periods(
        self, ctx: RunContext, massif: Massif, kpi: Kpi, gold: pl.DataFrame
    ) -> list[DiamondKpiPeriod]:
        rows = gold.filter((pl.col("kpi_id") == kpi.id) & (pl.col("massif_id") == massif.id))
        sign = 1 if kpi.order == "asc" else -1
        out: list[DiamondKpiPeriod] = []
        for instance in ctx.period_instances(massif, kpi.periods):
            selected = rows.filter(
                (pl.col("period_id") == instance.period_id)
                & (pl.col("forecast_date") == instance.ski_day)
            )
            if selected.is_empty():
                continue
            results = sorted(frame_to_results(selected), key=lambda r: _rank_key(kpi, sign, r))
            out.append(
                DiamondKpiPeriod(
                    key=instance.key,
                    period_id=instance.period_id,
                    ski_day=instance.ski_day,
                    start=instance.start,
                    end=instance.end,
                    generated_at=selected["generated_at"].max(),  # type: ignore[arg-type]
                    ranking=[
                        DiamondRankingEntry(
                            station_id=r.station_id,
                            probability=r.probability,
                            reliability=r.confidence,
                            window_start=r.window_start.astimezone(massif.tz),
                            window_end=r.window_end.astimezone(massif.tz),
                            members=r.members,
                            drivers=r.drivers,
                        )
                        for r in results
                    ],
                )
            )
        return out

    def _massif_payload(
        self, ctx: RunContext, massif: Massif, gold: pl.DataFrame
    ) -> DiamondMassifDaily:
        refs = [ref for ref in ctx.stations() if ref.massif.id == massif.id]
        kpis: dict[str, DiamondKpi] = {}
        for kpi in ctx.config.enabled_kpis(kind="live"):
            periods = self._kpi_periods(ctx, massif, kpi, gold)
            if not periods:
                continue
            versions = gold.filter(pl.col("kpi_id") == kpi.id)["aggregator_version"]
            kpis[kpi.id] = DiamondKpi(
                kpi_id=kpi.id,
                aggregator_version=str(versions.max()),
                periods=periods,
                source_ids=kpi_source_ids(ctx.config, kpi),
            )
        return DiamondMassifDaily(
            massif_id=massif.id,
            forecast_date=ctx.run_date,
            generated_at=ctx.generated_at,
            timezone=massif.timezone,
            stations=station_payloads(refs),
            kpis=kpis,
            sources=source_payloads(ctx.config.enabled_sources(schedule="daily")),
        )


def _rank_key(kpi: Kpi, sign: int, result: KpiResult) -> tuple[bool, float, str]:
    """Ranking order: by the shown value for a `value` display, else by probability.

    Stations without the value come last.
    """
    if kpi.display.kind == "value" and kpi.display.driver:
        value = result.drivers.get(kpi.display.driver)
        if not isinstance(value, int | float):
            return (True, 0.0, result.station_id)
        return (False, sign * float(value), result.station_id)
    return (False, sign * result.probability, result.station_id)
