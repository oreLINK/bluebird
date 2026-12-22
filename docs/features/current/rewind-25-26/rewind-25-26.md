# Feature `rewind-25-26` — Rewind 25/26

> ![In test](../../badges/in-test.svg) &nbsp; Added **2026-10-04** · hidden since 2026-12-19 · [All current features](../../current.md)

The review of the closed 2025/26 season in the Pyrenees (2025-12-01 →
2026-05-01): which resort got the most snow, the longest snowfall, the
snowiest slopes and off-piste, the most days with ideal snow cover, the
fewest white days. Built once from an archive, never by the daily run.

## At a glance

| | |
|---|---|
| State | built and kept working; **hidden**: `enabled: false` on its filter in `config/filters.yaml` |
| Where (when shown) | KPI view, its Christmas-red filter chip, first of level 1; the line "Saison 2025/2026" above the tiles |
| Configuration | `config/rewinds.yaml` (season, massifs, KPIs, filter), season KPIs (`kind: season`) in `config/kpis.yaml` |
| Pipeline | `rewind.py` (`run_rewind`, `load_season`, `is_over`), `bronze/extractor_open_meteo_historical.py`, `bronze/_season_points.py`, `gold/aggregator_season_*.py`, `diamond/displayer_rewind.py` |
| Archive | `config/rewind/2025-26/pyrenees.hourly.parquet` and `.json` (generated, committed) |
| KPIs | [`season_total_snowfall`](../../../kpi/current/season_total_snowfall/season_total_snowfall.md), [`season_longest_snowfall`](../../../kpi/current/season_longest_snowfall/season_longest_snowfall.md), [`season_domain_snowfall`](../../../kpi/current/season_domain_snowfall/season_domain_snowfall.md), [`season_offpiste_snowfall`](../../../kpi/current/season_offpiste_snowfall/season_offpiste_snowfall.md), [`season_deep_snow_days`](../../../kpi/current/season_deep_snow_days/season_deep_snow_days.md), [`season_white_days`](../../../kpi/current/season_white_days/season_white_days.md) |

## How it works

```mermaid
flowchart LR
  A["Open-Meteo archive<br>season sources"] --> B["bluebird rewind<br>(season over)"]
  B --> H["season_hourly<br>committed Parquet"]
  H --> G["SeasonAggregators<br>values, not probabilities"]
  G --> J["committed payload .json"]
  J --> S["site: seasonView<br>Rewind badge, no time badge"]
```

1. `bluebird rewind --rewind 2025-26` refuses a season that is not over,
   fetches the archive (station point, domain points along pistes, an
   off-piste ring; two requests per station), and writes the hourly file.
2. Season aggregators compute values in their native unit; the displayer
   writes the ranked payload the site bundles.
3. Rewind tiles are not split by period and only show under their filter
   (never on the home feed).

## How to bring it back

1. Set `enabled: true` on the Rewind filter in `config/filters.yaml`.
2. `uv run bluebird validate`, `npm test`, screenshots at 390 px; the season
   KPI pages get their screenshots back (they have none while hidden).
3. Move this feature to "Published" in [current.md](../../current.md).

## Rules to keep

- Live and season stay apart (invariant 18); `config/rewind/` is generated,
  never hand-edited.
- Archive pitfalls: weighted long ranges, no snow depth in AROME, two
  sources of one model merge by column (CONTEXT.md §8).

## Limits and next

- [A Rewind each season](../../future/rewind-each-season/rewind-each-season.md),
  [Rewind calendar](../../future/rewind-calendar/rewind-calendar.md),
  [Avalanche bulletin archive](../../future/avalanche-archive/avalanche-archive.md).

## Code map

| Part | File |
|---|---|
| Config | `config/rewinds.yaml`, `config/filters.yaml`, `config/kpis.yaml` |
| Pipeline | `pipeline/src/bluebird_pipeline/rewind.py`, `bronze/extractor_open_meteo_historical.py`, `bronze/_season_points.py`, `gold/_season.py`, `gold/aggregator_season_*.py`, `diamond/displayer_rewind.py` |
| Site | `web/src/lib/kpiView.ts` (`seasonView`, `rewindOfKpi`), `web/src/components/AppSeason.svelte`, `web/src/tiles/parts/BadgeRewind.svelte`, `web/src/lib/config.ts` (`enabledRewinds`) |
| Docs | README.md "Add a Rewind (a closed season)", PROJECT.md "Rewind 25/26" |
