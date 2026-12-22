# KPI `snowmaking_chance` — Snow cannons

> ![Published](../../../features/badges/published.svg) &nbsp; Added **2026-10-07** · PR #7 · [All current KPIs](../../current.md)
>
> Canons à neige · Snow cannons · Cañones de nieve

Hours of the night cold and dry enough to make snow on the pistes.

This page follows the data from the source to the screen. For the rules that apply to every KPI, see
[CONTEXT.md](../../../../CONTEXT.md); for the tile axes, [TILES.md](../../../../TILES.md).

## At a glance

| | |
|---|---|
| Kind | `live`, refreshed every 6 hours (00:00, 06:00, 12:00, 18:00 Paris), November to May |
| Category / filter | `snow` (Snow) → Snow cannons |
| Periods | `overnight`, `night`, today and tomorrow |
| Display | `value` of `cold_hours_p50` (h), range `cold_hours_p10`–`cold_hours_p90`, tolerance 3; note driver `wet_bulb_min_c_p50` (`{note}` of the verdicts) |
| Sentence | `verdicts`, 4 bands |
| Tiles | ranking `snowmaking` (`compact`); station page `station_snowmaking` (`solo`, `effect: snow_gun`) |
| Home page | in the layout order (snow), visibility priority 0.45, floor 3, strong 8 |
| Certified | no |

## The data journey

### 0. Configuration

`config/kpis.yaml` (`snowmaking_chance`), aggregator `snowmaking_chance`. Params:

| Param | Value |
|---|---|
| `band` | mid |
| `evening_start` | 20:00 |
| `wet_bulb_max_c` | -2.5 |
| `min_hours` | 6 |

`config/tiles.yaml`: `snowmaking`, `station_snowmaking`; `config/layout.yaml`: the ranking tile in `default`, the solo tile in `station`.

### 1. Bronze and silver — the ensemble

No source of its own: the Open-Meteo ensemble (`open_meteo_ensemble`, `ecmwf_ifs025` 51 members + `icon_seamless` 40 members = 91 scenarios), read from silver `ensemble_hourly`, at the `mid` band (mid-mountain, between base and summit).

### 2. Gold — `gold/aggregator_snowmaking_chance.py`

The method, as the back of the tile says it (`method`, params filled in):

> Snow cannons need a low wet-bulb temperature (which takes the air's humidity into account). For each of the 91 scenarios, Bluebird counts the hours from 20:00 to 06:00 when it is at -2.5 °C or below, at mid-mountain. The tile shows the median: half of the scenarios give more, half give less. A useful night for the cannons has at least 6. Reliability is high when 8 scenarios out of 10 fall within 3 hours of each other.

Results are built with `Aggregator.result()` (probability in [0, 1], confidence from the spread, metadata); only the periods not over at `generated_at` are computed (invariant 20). Drivers published with each station:

| Driver | Label | Unit |
|---|---|---|
| `cold_hours_p10` | Suitable hours – low scenario | h |
| `cold_hours_p90` | Suitable hours – high scenario | h |
| `cold_hours_p50` | Suitable hours (median) | h |
| `wet_bulb_min_c_p50` | Lowest wet-bulb temperature (median) | °C |
| `members` | Scenarios analysed |  |

### 3. Diamond

`DisplayerMassifDaily` publishes one ranking per period in `diamond/<massif>/latest.json` (schema 3), each entry with its probability, `reliability` and drivers.

### 4. On the site

- **Ranking tile** `snowmaking` (`compact`): the podium of the massif swiped by period (Snow cannons); a tap opens the expanded ranking (every resort, a link to its station page; a ski area as one row, `groupSkiAreas`), "?" the explanation (`TileBack`).
- **Solo tile** `station_snowmaking` on the station page: the resort's value, the sentence of its band with the KPI's number in it (`{note}` = `wet_bulb_min_c_p50`, written by `driverNote`: rounded, with its unit, a real minus sign), the reliability dots; swiped through its periods; a tap opens the expanded tile (value, range or scenarios, reliability, rank).
- **Effect** `snow_gun`: a French fan gun at night: orange padded mast, turret, nozzle (`snowGunStage`, `tileSoloStageSnow.ts`). A painted scene (TILES.md §2 "Painted scenes"): dark in both modes, its texts take the ink that reads on the pixels under them (`tileSoloInk.ts`, TILES.md §9).

  | Band | Value | Sentence (fr) | Sentence (en) | Scene |
  |---|---|---|---|---|
  | 1 | ≤ 0 h | Trop doux pour les canons, {note} au plus froid. | Too mild for the cannons, {note} at coldest. | the gun idle, too mild |
  | 2 | 0–5 h | Quelques heures de canons, jusqu’à {note}. | A few hours of snowmaking, down to {note}. | a short plume from the centre of the nozzle |
  | 3 | 5–9 h | Bonne nuit pour les canons, {note} au plus froid. | A good night for the cannons, {note} at coldest. | a longer, denser plume reaching left |
  | 4 | > 9 h | Canons à plein régime toute la nuit ({note}). | Cannons at full blast all night ({note}). | a full plume across the tile |

## Visuals

The solo tile (values forced band by band over the demo payload, Cauterets, 390 px):

| Band | Tile (same in both modes) |
|---|---|
| 1 | <img src="screenshots/solo-1.jpg" width="300" alt="Solo tile Snow cannons, band 1"> |
| 2 | <img src="screenshots/solo-2.jpg" width="300" alt="Solo tile Snow cannons, band 2"> |
| 3 | <img src="screenshots/solo-3.jpg" width="300" alt="Solo tile Snow cannons, band 3"> |
| 4 | <img src="screenshots/solo-4.jpg" width="300" alt="Solo tile Snow cannons, band 4"> |

| Ranking tile (light, fr) | Expanded solo tile (dark, fr, top band) |
|---|---|
| <img src="screenshots/ranking-light-fr.jpg" width="300" alt="Ranking tile Snow cannons on the KPI view"> | <img src="screenshots/expanded-dark-fr.jpg" width="300" alt="Expanded solo tile Snow cannons: the scene in the header, then the date, the description and the facts"> |

## Limits

- Says when the air allows snowmaking, not whether the resort runs its guns (water, staff, policy).
- Mid-mountain wet-bulb only: the base, where most guns stand, can be milder.

## Run and test

```bash
cd pipeline
uv run bluebird run --layer gold --kpi snowmaking_chance   # after bronze and silver
uv run pytest tests/gold/test_live_conditions.py tests/test_end_to_end.py
uv run bluebird demo                       # demo payload for the site
```

## Code map

| File | Role |
|---|---|
| `pipeline/src/bluebird_pipeline/gold/aggregator_snowmaking_chance.py` | The probability and the drivers |
| `pipeline/src/bluebird_pipeline/gold/_ensemble.py` | `member_window`, `member_table`, `share`, `quantile` |
| `pipeline/src/bluebird_pipeline/gold/_conditions.py` | Wet bulb, wind chill, base temperature helpers |
| `config/kpis.yaml`, `config/tiles.yaml`, `config/layout.yaml` | KPI, tiles, order |
| `web/src/lib/kpiView.ts` | `liveView` (display, `driverNote`), `groupSkiAreas` |
| `web/src/lib/stationPage.ts` | `soloPanels`, `verdictOf` (fills `{note}`), `bandOf`, `effectStrength` |
| `web/src/tiles/solo/tileSoloStage*.ts` | The painted scene and its registry (`STAGES`) |
| `web/src/tiles/solo/tileSoloInk.ts` | The ink of the texts over the scene |
| `web/src/tiles/solo/tileSoloScene.ts` | `sceneOf`: the sky and flakes band by band; `SoloCanvas` |
