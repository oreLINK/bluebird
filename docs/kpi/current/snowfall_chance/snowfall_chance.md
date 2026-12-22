# KPI `snowfall_chance` — Snowfall

> ![Published](../../../features/badges/published.svg) &nbsp; Added **2026-10-03** · PR #1 · [All current KPIs](../../current.md)
>
> Chutes de neige · Snowfall · Nevadas

Snow expected during the time slot shown, at mid-mountain.

This page follows the data from the source to the screen. For the rules that apply to every KPI, see
[CONTEXT.md](../../../../CONTEXT.md); for the tile axes, [TILES.md](../../../../TILES.md).

## At a glance

| | |
|---|---|
| Kind | `live`, refreshed every 6 hours (00:00, 06:00, 12:00, 18:00 Paris), November to May |
| Category / filter | `snow` (Snow) → Snowfall |
| Periods | `day`, `morning`, `midday`, `afternoon`, `evening`, `night`, today and tomorrow |
| Display | `value` of `snow_cm_p50` (cm), range `snow_cm_p10`–`snow_cm_p90`, tolerance 3 |
| Sentence | `verdicts`, 5 bands |
| Tiles | ranking `snowfall_today` (`full`, photo); station page `station_snow` (`solo`, `effect: snow`), **not shown** (left out of `station`) |
| Home page | in the layout order (snow), visibility priority 1.0, floor 5, strong 30 |
| Certified | no |

## The data journey

### 0. Configuration

`config/kpis.yaml` (`snowfall_chance`), aggregator `snowfall_chance`. Params:

| Param | Value |
|---|---|
| `band` | mid |
| `window_start` | 08:00 |
| `window_end` | 17:00 |
| `threshold_cm` | 1.0 |

`config/tiles.yaml`: `snowfall_today`, `station_snow`; `config/layout.yaml`: the ranking tile in `default`.

### 1. Bronze and silver — the ensemble

No source of its own: the Open-Meteo ensemble (`open_meteo_ensemble`, `ecmwf_ifs025` 51 members + `icon_seamless` 40 members = 91 scenarios), read from silver `ensemble_hourly`, at the `mid` band (mid-mountain, between base and summit).

### 2. Gold — `gold/aggregator_snowfall_chance.py`

The method, as the back of the tile says it (`method`, params filled in):

> For each resort, Bluebird adds up the snow forecast at mid-mountain during the time slot (for the whole day: from 08:00 to 17:00) in each of the 91 ensemble forecast scenarios (ECMWF and DWD). The tile shows the median: half of the scenarios give more, half give less. Reliability is high when 8 scenarios out of 10 fall within 3 cm of each other.

Results are built with `Aggregator.result()` (probability in [0, 1], confidence from the spread, metadata); only the periods not over at `generated_at` are computed (invariant 20). Drivers published with each station:

| Driver | Label | Unit |
|---|---|---|
| `snow_cm_p10` | Snow – low scenario | cm |
| `snow_cm_p50` | Expected snow (median) | cm |
| `snow_cm_p90` | Snow – high scenario | cm |
| `deterministic_snow_cm` | Snow per Météo-France | cm |
| `members` | Scenarios analysed |  |

### 3. Diamond

`DisplayerMassifDaily` publishes one ranking per period in `diamond/<massif>/latest.json` (schema 3), each entry with its probability, `reliability` and drivers.

### 4. On the site

- **Ranking tile** `snowfall_today` (`full`): the podium of the massif swiped by period (Snowfall); a tap opens the expanded ranking (every resort, a link to its station page; a ski area as one row, `groupSkiAreas`), "?" the explanation (`TileBack`).
- **Solo tile** `station_snow` on the station page (defined, not shown): the resort's value, the sentence of its band, the reliability dots; swiped through its periods; a tap opens the expanded tile (value, range or scenarios, reliability, rank).
- **Effect** `snow`: .

## Visuals

| Ranking tile (light, fr) |
|---|
| <img src="screenshots/ranking-light-fr.jpg" width="300" alt="Ranking tile Snowfall on the KPI view"> |

## Limits

- Mid-mountain only: the summit may get more snow, the base rain.
- Snowfall is fresh snow from the sky, not the snow on the ground (see `snow_depth_base`, `snow_depth_summit`).
- Not on the station page: the snow alert (`powder_alert_chance`) takes its place there.

## Run and test

```bash
cd pipeline
uv run bluebird run --layer gold --kpi snowfall_chance   # after bronze and silver
uv run pytest tests/gold/test_aggregators.py tests/test_end_to_end.py
uv run bluebird demo                       # demo payload for the site
```

## Code map

| File | Role |
|---|---|
| `pipeline/src/bluebird_pipeline/gold/aggregator_snowfall_chance.py` | The probability and the drivers |
| `pipeline/src/bluebird_pipeline/gold/_ensemble.py` | `member_window`, `member_table`, `share`, `quantile` |
| `config/kpis.yaml`, `config/tiles.yaml`, `config/layout.yaml` | KPI, tiles, order |
| `web/src/lib/kpiView.ts` | `liveView` (display, `driverNote`), `groupSkiAreas` |
| `web/src/lib/stationPage.ts` | `soloPanels`, `verdictOf` (fills `{note}`), `bandOf`, `effectStrength` |
| `web/src/tiles/solo/tileSoloScene.ts` | `sceneOf`: the sky and flakes band by band; `SoloCanvas` |
