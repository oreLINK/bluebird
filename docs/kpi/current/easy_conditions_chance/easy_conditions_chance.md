# KPI `easy_conditions_chance` — Easy conditions

> ![Published](../../../features/badges/published.svg) &nbsp; Added **2026-10-07** · PR #7 · [All current KPIs](../../current.md)
>
> Conditions faciles · Easy conditions · Condiciones fáciles

Probability of easy conditions for beginners during the time slot, at mid-mountain.

This page follows the data from the source to the screen. For the rules that apply to every KPI, see
[CONTEXT.md](../../../../CONTEXT.md); for the tile axes, [TILES.md](../../../../TILES.md).

## At a glance

| | |
|---|---|
| Kind | `live`, refreshed every 6 hours (00:00, 06:00, 12:00, 18:00 Paris), November to May |
| Category / filter | `snow-quality` (Snow quality) → Beginners |
| Periods | `day`, `morning`, `midday`, `afternoon`, today and tomorrow |
| Display | `levels`: Verte ≥ 75 %, Bleue ≥ 50 %, Rouge ≥ 25 %, Noire ≥ 0 %; note driver `min_temp_c_p50` (`{note}` of the verdicts) |
| Sentence | `verdicts`, 4 bands |
| Tiles | ranking `easy_conditions` (`compact`); station page `station_easy_conditions` (`solo`, `effect: piste_totem`) |
| Home page | in the layout order (snow-quality), visibility priority 0.55, floor 0.5, strong 0.9 |
| Certified | no |

## The data journey

### 0. Configuration

`config/kpis.yaml` (`easy_conditions_chance`), aggregator `easy_conditions_chance`. Params:

| Param | Value |
|---|---|
| `ski_start` | 09:00 |
| `ski_end` | 17:00 |
| `band` | mid |
| `wind_max_kmh` | 25 |
| `temp_min_c` | -10 |
| `snowfall_max_cm` | 2.0 |
| `white_share_max_pct` | 25 |

`config/tiles.yaml`: `easy_conditions`, `station_easy_conditions`; `config/layout.yaml`: the ranking tile in `default`, the solo tile in `station`.

### 1. Bronze and silver — the ensemble

No source of its own: the Open-Meteo ensemble (`open_meteo_ensemble`, `ecmwf_ifs025` 51 members + `icon_seamless` 40 members = 91 scenarios), read from silver `ensemble_hourly`, at the `mid` band (mid-mountain, between base and summit).

### 2. Gold — `gold/aggregator_easy_conditions_chance.py`

The method, as the back of the tile says it (`method`, params filled in):

> For each of the 91 scenarios, at mid-mountain, the slot is easy when the wind stays below 25 km/h, the temperature above -10 °C, less than 2.0 cm of snow falls and at most 25 % of its hours are white (same rule as the white day). The probability is the share of scenarios giving it. For the whole day, the window runs from 09:00 to 17:00.

Results are built with `Aggregator.result()` (probability in [0, 1], confidence from the spread, metadata); only the periods not over at `generated_at` are computed (invariant 20). Drivers published with each station:

| Driver | Label | Unit |
|---|---|---|
| `max_wind_kmh_p50` | Maximum wind (median) | km/h |
| `min_temp_c_p50` | Slot minimum (median) | °C |
| `members` | Scenarios analysed |  |

### 3. Diamond

`DisplayerMassifDaily` publishes one ranking per period in `diamond/<massif>/latest.json` (schema 3), each entry with its probability, `reliability` and drivers.

### 4. On the site

- **Ranking tile** `easy_conditions` (`compact`): the podium of the massif swiped by period (Easy conditions); a tap opens the expanded ranking (every resort, a link to its station page; a ski area as one row, `groupSkiAreas`), "?" the explanation (`TileBack`).
- **Solo tile** `station_easy_conditions` on the station page: the resort's value, the sentence of its band with the KPI's number in it (`{note}` = `min_temp_c_p50`, written by `driverNote`: rounded, with its unit, a real minus sign), the reliability dots; swiped through its periods; a tap opens the expanded tile (value, range or scenarios, reliability, rank).
- **Effect** `piste_totem`: a piste sign in the piste colours, lit on the colour shown (`pisteTotemStage`, `tileSoloStageGlide.ts`). A painted scene (TILES.md §2 "Painted scenes"): dark in both modes, its texts take the ink that reads on the pixels under them (`tileSoloInk.ts`, TILES.md §9).

  | Band | Value | Sentence (fr) | Sentence (en) | Scene |
  |---|---|---|---|---|
  | 1 | 0–24 % | Journée noire pour débuter : {note} et du vent. | A black day for beginners: {note} and wind. | black |
  | 2 | 25–49 % | Corsé pour débuter, {note} au plus froid. | Tough for beginners, {note} at the coldest. | red |
  | 3 | 50–74 % | Correct pour débuter, {note} au plus froid. | Fine for beginners, {note} at the coldest. | blue |
  | 4 | 75–100 % | Tout en douceur : {note} et peu de vent. | Easy does it: {note} and little wind. | green |

## Visuals

The solo tile (values forced band by band over the demo payload, Cauterets, 390 px):

| Band | Tile (same in both modes) |
|---|---|
| 1 | <img src="screenshots/solo-1.jpg" width="300" alt="Solo tile Easy conditions, band 1"> |
| 2 | <img src="screenshots/solo-2.jpg" width="300" alt="Solo tile Easy conditions, band 2"> |
| 3 | <img src="screenshots/solo-3.jpg" width="300" alt="Solo tile Easy conditions, band 3"> |
| 4 | <img src="screenshots/solo-4.jpg" width="300" alt="Solo tile Easy conditions, band 4"> |

| Ranking tile (light, fr) | Expanded solo tile (dark, fr, top band) |
|---|---|
| <img src="screenshots/ranking-light-fr.jpg" width="300" alt="Ranking tile Easy conditions on the KPI view"> | <img src="screenshots/expanded-dark-fr.jpg" width="300" alt="Expanded solo tile Easy conditions: the scene in the header, then the date, the description and the facts"> |

## Limits

- Shown as a piste colour (green to black) from the probability; the percentage is in the expanded tile.
- Weather only: crowds, piste grooming and the beginner area are not known.

## Run and test

```bash
cd pipeline
uv run bluebird run --layer gold --kpi easy_conditions_chance   # after bronze and silver
uv run pytest tests/gold/test_live_conditions.py tests/test_end_to_end.py
uv run bluebird demo                       # demo payload for the site
```

## Code map

| File | Role |
|---|---|
| `pipeline/src/bluebird_pipeline/gold/aggregator_easy_conditions_chance.py` | The probability and the drivers |
| `pipeline/src/bluebird_pipeline/gold/_ensemble.py` | `member_window`, `member_table`, `share`, `quantile` |
| `pipeline/src/bluebird_pipeline/gold/_whiteout.py` | Ski hours (`SkiHours`, `day_or_slot`), white or sunny hour rules, clear-sky radiation |
| `pipeline/src/bluebird_pipeline/gold/_conditions.py` | Wet bulb, wind chill, base temperature helpers |
| `config/kpis.yaml`, `config/tiles.yaml`, `config/layout.yaml` | KPI, tiles, order |
| `web/src/lib/kpiView.ts` | `liveView` (display, `driverNote`), `groupSkiAreas` |
| `web/src/lib/stationPage.ts` | `soloPanels`, `verdictOf` (fills `{note}`), `bandOf`, `effectStrength` |
| `web/src/tiles/solo/tileSoloStage*.ts` | The painted scene and its registry (`STAGES`) |
| `web/src/tiles/solo/tileSoloInk.ts` | The ink of the texts over the scene |
| `web/src/tiles/solo/tileSoloScene.ts` | `sceneOf`: the sky and flakes band by band; `SoloCanvas` |
