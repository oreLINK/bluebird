# KPI `bluebird_day_chance` — Bluebird

> ![Published](../../../features/badges/published.svg) &nbsp; Added **2026-10-07** · PR #7 · [All current KPIs](../../current.md)
>
> Bluebird · Bluebird · Bluebird

Probability of a clear, sunny ski day right after a snowfall, at mid-mountain.

This page follows the data from the source to the screen. For the rules that apply to every KPI, see
[CONTEXT.md](../../../../CONTEXT.md); for the tile axes, [TILES.md](../../../../TILES.md).

## At a glance

| | |
|---|---|
| Kind | `live`, refreshed every 6 hours (00:00, 06:00, 12:00, 18:00 Paris), November to May |
| Category / filter | `sky` (Sky) → Sun |
| Periods | `day`, today and tomorrow |
| Display | `percent` |
| Sentence | `verdicts`, 4 bands |
| Tiles | ranking `bluebird_day` (`full`, photo, LIVE webcam rule); station page `station_bluebird` (`solo`, `effect: bluebird`) |
| Home page | pinned first, visibility priority 1.0, floor 0.25, strong 0.7 |
| Certified | no |

## The data journey

### 0. Configuration

`config/kpis.yaml` (`bluebird_day_chance`), aggregator `bluebird_day_chance`. Params:

| Param | Value |
|---|---|
| `band` | mid |
| `lookback_hours` | 36 |
| `threshold_cm` | 15.0 |
| `ski_start` | 09:00 |
| `ski_end` | 17:00 |
| `cloud_max_pct` | 30 |
| `clear_sky_index_min` | 0.6 |
| `min_sunny_hours` | 6 |

`config/tiles.yaml`: `bluebird_day`, `station_bluebird`; `config/layout.yaml`: the ranking tile in `default`, the solo tile in `station`.

### 1. Bronze and silver — the ensemble

No source of its own: the Open-Meteo ensemble (`open_meteo_ensemble`, `ecmwf_ifs025` 51 members + `icon_seamless` 40 members = 91 scenarios), read from silver `ensemble_hourly`, at the `mid` band (mid-mountain, between base and summit).

### 2. Gold — `gold/aggregator_bluebird_day_chance.py`

The method, as the back of the tile says it (`method`, params filled in):

> For each of the 91 scenarios, Bluebird adds up the snow fallen at mid-mountain in the 36 hours before 09:00: at least 15.0 cm are needed. Then it checks every ski hour (09:00–17:00): an hour is sunny when clouds cover at most 30 % of the sky and sunlight reaches 0.6 times a clear sky's. At least 6 sunny hours are needed; the probability is the share of scenarios meeting both.

Results are built with `Aggregator.result()` (probability in [0, 1], confidence from the spread, metadata); only the periods not over at `generated_at` are computed (invariant 20). Drivers published with each station:

| Driver | Label | Unit |
|---|---|---|
| `new_snow_cm_p50` | Fresh snow (median) | cm |
| `sunny_hours_p50` | Sunny hours (median) | h |
| `members` | Scenarios analysed |  |

### 3. Diamond

`DisplayerMassifDaily` publishes one ranking per period in `diamond/<massif>/latest.json` (schema 3), each entry with its probability, `reliability` and drivers.

### 4. On the site

- **Ranking tile** `bluebird_day` (`full`): the podium of the massif swiped by period (Bluebird); a tap opens the expanded ranking (every resort, a link to its station page; a ski area as one row, `groupSkiAreas`), "?" the explanation (`TileBack`).
- **Solo tile** `station_bluebird` on the station page: the resort's value, the sentence of its band, the reliability dots; swiped through its periods; a tap opens the expanded tile (value, range or scenarios, reliability, rank).
- **Effect** `bluebird`: `bluebird`: the painted sky of the sun scene over snowy ridges with glints (`tileSoloScene.ts`; light in light mode, deep in dark mode).

  | Band | Value | Sentence (fr) | Sentence (en) | Scene |
  |---|---|---|---|---|
  | 1 | 0–24 % | Peu de chances de grand beau sur neige fraîche. | Little chance of blue sky on fresh snow. | a grey sky |
  | 2 | 25–49 % | Grand beau sur neige fraîche possible. | Blue sky on fresh snow is possible. | sun piercing cumulus |
  | 3 | 50–74 % | Une belle journée bluebird se profile. | A fine bluebird day is shaping up. | sunny spells |
  | 4 | 75–100 % | Journée bluebird quasi assurée ! | A bluebird day is all but certain! | full sun in a deep blue sky, glints on the snow |

## Visuals

The solo tile (values forced band by band over the demo payload, Cauterets, 390 px):

| Band | Light | Dark |
|---|---|---|
| 1 | <img src="screenshots/solo-light-1.jpg" width="300" alt="Solo tile Bluebird, band 1, light mode"> | <img src="screenshots/solo-dark-1.jpg" width="300" alt="Same tile in dark mode"> |
| 2 | <img src="screenshots/solo-light-2.jpg" width="300" alt="Solo tile Bluebird, band 2, light mode"> | <img src="screenshots/solo-dark-2.jpg" width="300" alt="Same tile in dark mode"> |
| 3 | <img src="screenshots/solo-light-3.jpg" width="300" alt="Solo tile Bluebird, band 3, light mode"> | <img src="screenshots/solo-dark-3.jpg" width="300" alt="Same tile in dark mode"> |
| 4 | <img src="screenshots/solo-light-4.jpg" width="300" alt="Solo tile Bluebird, band 4, light mode"> | <img src="screenshots/solo-dark-4.jpg" width="300" alt="Same tile in dark mode"> |

| Ranking tile (light, fr) | Expanded solo tile (dark, fr, top band) |
|---|---|
| <img src="screenshots/ranking-light-fr.jpg" width="300" alt="Ranking tile Bluebird on the KPI view"> | <img src="screenshots/expanded-dark-fr.jpg" width="300" alt="Expanded solo tile Bluebird: the scene in the header, then the date, the description and the facts"> |

## Limits

- Needs both fresh snow and sun: a sunny day without fresh snow scores 0.
- Whole day only (period `day`).

## Run and test

```bash
cd pipeline
uv run bluebird run --layer gold --kpi bluebird_day_chance   # after bronze and silver
uv run pytest tests/gold/test_bluebird_day.py tests/test_end_to_end.py
uv run bluebird demo                       # demo payload for the site
```

## Code map

| File | Role |
|---|---|
| `pipeline/src/bluebird_pipeline/gold/aggregator_bluebird_day_chance.py` | The probability and the drivers |
| `pipeline/src/bluebird_pipeline/gold/_ensemble.py` | `member_window`, `member_table`, `share`, `quantile` |
| `pipeline/src/bluebird_pipeline/gold/_whiteout.py` | Ski hours (`SkiHours`, `day_or_slot`), white or sunny hour rules, clear-sky radiation |
| `config/kpis.yaml`, `config/tiles.yaml`, `config/layout.yaml` | KPI, tiles, order |
| `web/src/lib/kpiView.ts` | `liveView` (display, `driverNote`), `groupSkiAreas` |
| `web/src/lib/stationPage.ts` | `soloPanels`, `verdictOf` (fills `{note}`), `bandOf`, `effectStrength` |
| `web/src/tiles/solo/tileSoloScene.ts` | `sceneOf`: the sky and flakes band by band; `SoloCanvas` |
