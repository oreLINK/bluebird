# KPI `season_longest_snowfall` — Longest snowfall

> ![In test](../../../features/badges/in-test.svg) &nbsp; Added **2026-10-04** · PR #2 · [All current KPIs](../../current.md)
>
> Plus longue chute de neige · Longest snowfall · Nevada más larga

The longest continuous snowfall of the season at the resort, in hours.

A **season** KPI of the Rewinds: a value over a closed season, computed once by `bluebird rewind`, never by the daily run (invariant 18). For the rules that apply to every KPI, see [CONTEXT.md](../../../../CONTEXT.md); for the tile axes, [TILES.md](../../../../TILES.md).

## At a glance

| | |
|---|---|
| Kind | `season` |
| Rewind | 2025-26 (2025-12-01 → 2026-05-01) |
| Value | unit `h`, decimals 0 |
| Tiles | `rewind_2025_26_longest_snowfall` (`banner`, photo) |
| Shown | under its Rewind filter only, never on the home page; the Rewind filter is **hidden for now** (`enabled: false` in `filters.yaml`) |

## The data journey

### 0. Configuration

`config/kpis.yaml` (`season_longest_snowfall`), aggregator `season_longest_snowfall`. Params:

| Param | Value |
|---|---|
| `min_rate_cm_h` | 0.1 |
| `max_gap_hours` | 1 |
| `min_coverage` | 0.9 |

### 1. Bronze and silver — the season archive

The season sources (`schedule: season`, refused by `bluebird run`): the Open-Meteo historical forecast archive (`open_meteo_historical`, AROME `meteofrance_seamless`; `open_meteo_historical_snowpack`, ICON, for the snow depth), sampled at deterministic points (`bronze/_season_points.py`: the station, points along the pistes, an off-piste ring). `bluebird rewind` writes the season hour by hour to `config/rewind/<id>/<massif>.hourly.parquet` (committed), read back by `rewind.load_season()`.

### 2. Gold — `gold/aggregator_season_longest_snowfall.py`

A `SeasonAggregator` (`aggregate(ctx, rewind, hourly)`, helpers in `gold/_season.py`). The method, as the back of the tile says it:

> An hour is snowy when at least 0.1 cm falls at mid-mountain. Bluebird looks for the longest run of snowy hours of the season; a lull of 1 h or less does not break it.

A station whose hours cover less than `min_coverage` of the season gets no value.

### 3. Diamond

`DisplayerRewind` (`schedule = "season"`) writes the ranked payload `config/rewind/<id>/<massif>.json`, bundled with the site.

### 4. On the site

`seasonView` of `lib/kpiView.ts`: values in the KPI unit, bars against the best (or `value.max`); the ranking tile shows the season (`AppSeason`: "Saison 2025/2026") and a Rewind badge, one panel (no periods).

## Visuals

No screenshot: the Rewind filter is hidden for now, so its tiles are not reachable on the site. The tile pictures of [TILES.md](../../../../TILES.md) §4 show a season tile.

## Limits

- A lull of one hour or less does not break an episode (`max_gap_hours`).

## Run and test

```bash
cd pipeline
uv run bluebird rewind --rewind 2025-26 --no-fetch   # recompute from the committed hourly file
uv run pytest tests/test_rewind.py tests/gold/test_season.py
```

## Code map

| File | Role |
|---|---|
| `pipeline/src/bluebird_pipeline/gold/aggregator_season_longest_snowfall.py` | The season value |
| `pipeline/src/bluebird_pipeline/gold/_season.py` | Season window, point totals, `longest_episode` |
| `pipeline/src/bluebird_pipeline/rewind.py`, `diamond/displayer_rewind.py` | The Rewind run and its payload |
| `config/rewinds.yaml`, `config/rewind/` | The Rewind and its generated files |
| `web/src/lib/kpiView.ts` | `seasonView` |
