# KPI `season_white_days` — White days of the season

> ![In test](../../../features/badges/in-test.svg) &nbsp; Added **2026-10-04** · PR #2 · [All current KPIs](../../current.md)
>
> Jours blancs de la saison · White days of the season · Días blancos de la temporada

Number of white days of the season on the slopes: days without visible relief, inside the cloud, in snowfall or in flat light. The resort with the fewest comes first.

A **season** KPI of the Rewinds: a value over a closed season, computed once by `bluebird rewind`, never by the daily run (invariant 18). For the rules that apply to every KPI, see [CONTEXT.md](../../../../CONTEXT.md); for the tile axes, [TILES.md](../../../../TILES.md).

## At a glance

| | |
|---|---|
| Kind | `season` |
| Rewind | 2025-26 (2025-12-01 → 2026-05-01) |
| Value | unit `d`, decimals 0, fewest first (`order: asc`) |
| Tiles | `rewind_2025_26_white_days` (`banner`, photo) |
| Shown | under its Rewind filter only, never on the home page; the Rewind filter is **hidden for now** (`enabled: false` in `filters.yaml`) |

## The data journey

### 0. Configuration

`config/kpis.yaml` (`season_white_days`), aggregator `season_white_days`. Params:

| Param | Value |
|---|---|
| `points` | domain |
| `min_point_share` | 0.5 |
| `min_coverage` | 0.9 |
| `ski_start` | 09:00 |
| `ski_end` | 17:00 |
| `rh_min_pct` | 98 |
| `low_cloud_min_pct` | 90 |
| `snowfall_min_cm_h` | 0.5 |
| `clear_sky_index_max` | 0.3 |
| `min_white_hours` | 6 |

### 1. Bronze and silver — the season archive

The season sources (`schedule: season`, refused by `bluebird run`): the Open-Meteo historical forecast archive (`open_meteo_historical`, AROME `meteofrance_seamless`; `open_meteo_historical_snowpack`, ICON, for the snow depth), sampled at deterministic points (`bronze/_season_points.py`: the station, points along the pistes, an off-piste ring). `bluebird rewind` writes the season hour by hour to `config/rewind/<id>/<massif>.hourly.parquet` (committed), read back by `rewind.load_season()`.

### 2. Gold — `gold/aggregator_season_white_days.py`

A `SeasonAggregator` (`aggregate(ctx, rewind, hourly)`, helpers in `gold/_season.py`). The method, as the back of the tile says it:

> On the points spread along the pistes, Bluebird checks every ski hour (09:00–17:00) with the archived AROME model. An hour is white when half of the points are inside the cloud (humidity ≥ 98 % and low cloud ≥ 90 %), under at least 0.5 cm/h of snow or in flat light (sunlight below 0.3 times a clear sky's). A day is white from 6 white hours.

A station whose hours cover less than `min_coverage` of the season gets no value.

### 3. Diamond

`DisplayerRewind` (`schedule = "season"`) writes the ranked payload `config/rewind/<id>/<massif>.json`, bundled with the site.

### 4. On the site

`seasonView` of `lib/kpiView.ts`: values in the KPI unit, bars against the best (or `value.max`); the ranking tile shows the season (`AppSeason`: "Saison 2025/2026") and a Rewind badge, one panel (no periods).

## Visuals

No screenshot: the Rewind filter is hidden for now, so its tiles are not reachable on the site. The tile pictures of [TILES.md](../../../../TILES.md) §4 show a season tile.

## Limits

- No visibility or fog code in the AROME archive: humidity, low cloud, snowfall and radiation stand for them (CONTEXT.md §8).

## Run and test

```bash
cd pipeline
uv run bluebird rewind --rewind 2025-26 --no-fetch   # recompute from the committed hourly file
uv run pytest tests/test_rewind.py tests/gold/test_season.py
```

## Code map

| File | Role |
|---|---|
| `pipeline/src/bluebird_pipeline/gold/aggregator_season_white_days.py` | The season value |
| `pipeline/src/bluebird_pipeline/gold/_season.py` | Season window, point totals, `longest_episode` |
| `pipeline/src/bluebird_pipeline/rewind.py`, `diamond/displayer_rewind.py` | The Rewind run and its payload |
| `config/rewinds.yaml`, `config/rewind/` | The Rewind and its generated files |
| `web/src/lib/kpiView.ts` | `seasonView` |
