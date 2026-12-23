# KPI `chains_chance` — Chains needed

> ![Published](../../../features/badges/published.svg) &nbsp; Added **2026-10-07** · PR #7 · [All current KPIs](../../current.md)
>
> Chaînes nécessaires · Chains needed · Cadenas necesarias

Probability of snow on the access road in the morning, at the bottom of the resort.

This page follows the data from the source to the screen. For the rules that apply to every KPI, see
[CONTEXT.md](../../../../CONTEXT.md); for the tile axes, [TILES.md](../../../../TILES.md).

## At a glance

| | |
|---|---|
| Kind | `live`, refreshed every 6 hours (00:00, 06:00, 12:00, 18:00 Paris), November to May |
| Category / filter | `access` (Getting there) → Road |
| Periods | `day`, today and tomorrow |
| Display | `levels`: Oui ≥ 60 %, Possible ≥ 25 %, Non ≥ 0 %; note driver `road_snow_cm_p50` (`{note}` of the verdicts) |
| Sentence | `verdicts`, 3 bands |
| Ski area | `domain: min` (an area shows the value of its station with the lowest value) |
| Tiles | ranking `chains` (`compact`); station page `station_chains` (`solo`, `effect: chains`) |
| Home page | in the layout order (access), visibility priority 0.85, floor 0.25, strong 0.6, alert 0.6 |
| Certified | no |

## The data journey

### 0. Configuration

`config/kpis.yaml` (`chains_chance`), aggregator `chains_chance`. Params:

| Param | Value |
|---|---|
| `since` | 20:00 |
| `until` | 10:00 |
| `road_temp_max_c` | 1.0 |
| `threshold_cm` | 2.0 |

`config/tiles.yaml`: `chains`, `station_chains`; `config/layout.yaml`: the ranking tile in `default`, the solo tile in `station`.

### 1. Bronze and silver — the ensemble

No source of its own: the Open-Meteo ensemble (`open_meteo_ensemble`, `ecmwf_ifs025` 51 members + `icon_seamless` 40 members = 91 scenarios), read from silver `ensemble_hourly`, at the band of the station (the road is placed at the base elevation, from the mid-mountain temperature).

### 2. Gold — `gold/aggregator_chains_chance.py`

The method, as the back of the tile says it (`method`, params filled in):

> The scenarios do not describe the road: Bluebird places it at the bottom of the resort and brings the mid-mountain temperature down to it (0.65 °C warmer per 100 m lower). For each of the 91 scenarios, it adds up the snow fallen from 20:00 the evening before to 10:00 during the hours when that temperature is at most 1.0 °C. Chains are needed from 2.0 cm; the probability is the share of scenarios giving it. Snow clearing is not taken into account, and the mountain winter equipment rules apply anyway. The tile shows "Yes" from 60 %, "Possible" from 25 %, otherwise "No".

Results are built with `Aggregator.result()` (probability in [0, 1], confidence from the spread, metadata); only the periods not over at `generated_at` are computed (invariant 20). Drivers published with each station:

| Driver | Label | Unit |
|---|---|---|
| `road_snow_cm_p50` | Snow on the road (median) | cm |
| `road_temp_min_c_p50` | Lowest road temperature (median) | °C |
| `base_m` | Road elevation | m |
| `members` | Scenarios analysed |  |

### 3. Diamond

`DisplayerMassifDaily` publishes one ranking per period in `diamond/<massif>/latest.json` (schema 3), each entry with its probability, `reliability` and drivers.

### 4. On the site

- **Ranking tile** `chains` (`compact`): the podium of the massif swiped by period (Chains needed); a tap opens the expanded ranking (every resort, a link to its station page; a ski area as one row, `groupSkiAreas`), "?" the explanation (`TileBack`).
- **Solo tile** `station_chains` on the station page: the resort's value, the sentence of its band with the KPI's number in it (`{note}` = `road_snow_cm_p50`, written by `driverNote`: rounded, with its unit, a real minus sign), the reliability dots; swiped through its periods; a tap opens the expanded tile (value, range or scenarios, reliability, rank).
- **Effect** `chains`: a car's front wheel coming from the right; sky still, far ridge ×0.08, forest ×0.4, the road at speed (`chainsStage`, `tileSoloStageMountain.ts`). A painted scene (TILES.md §2 "Painted scenes"): dark in both modes, its texts take the ink that reads on the pixels under them (`tileSoloInk.ts`, TILES.md §9).

  | Band | Value | Sentence (fr) | Sentence (en) | Scene |
  |---|---|---|---|---|
  | 1 | 0–24 % | Route dégagée jusqu’à la station. | Clear road up to the resort. | wet asphalt with its lines |
  | 2 | 25–59 % | Route peut-être blanche : {note} possibles. | The road may turn white: {note} possible. | slush with wheel tracks, a snow bank |
  | 3 | 60–100 % | Prévoyez les chaînes : {note} sur la route. | Bring chains: {note} on the road. | packed snow with ruts, chains on, the tyre slipping now and then |

## Visuals

The solo tile (values forced band by band over the demo payload, Cauterets, 390 px):

| Band | Tile (same in both modes) |
|---|---|
| 1 | <img src="screenshots/solo-1.jpg" width="300" alt="Solo tile Chains needed, band 1"> |
| 2 | <img src="screenshots/solo-2.jpg" width="300" alt="Solo tile Chains needed, band 2"> |
| 3 | <img src="screenshots/solo-3.jpg" width="300" alt="Solo tile Chains needed, band 3"> |

| Ranking tile (light, fr) | Expanded solo tile (dark, fr, top band) |
|---|---|
| <img src="screenshots/ranking-light-fr.jpg" width="300" alt="Ranking tile Chains needed on the KPI view"> | <img src="screenshots/expanded-dark-fr.jpg" width="300" alt="Expanded solo tile Chains needed: the scene in the header, then the date, the description and the facts"> |

## Alerts

Family **Access** of `alerts` in `config/layout.yaml` (README.md "Alerts"): warning (yellow) from 25 %, danger (red) from 60 %, on the whole-day period of the day chosen; low reliability lowers a danger to a warning. Shown in the alert capsule of the Spot page and the station page (`lib/alerts.ts`); "Aller à la tuile" leads to this KPI's solo tile.

## Limits

- The road is placed at the base elevation with a standard lapse rate (0.65 °C per 100 m): real roads climb from far below.
- Snow clearing is not known; winter equipment rules apply anyway.
- A ski area shows its lowest chance (`domain: min`).

## Run and test

```bash
cd pipeline
uv run bluebird run --layer gold --kpi chains_chance   # after bronze and silver
uv run pytest tests/gold/test_live_conditions.py tests/test_end_to_end.py
uv run bluebird demo                       # demo payload for the site
```

## Code map

| File | Role |
|---|---|
| `pipeline/src/bluebird_pipeline/gold/aggregator_chains_chance.py` | The probability and the drivers |
| `pipeline/src/bluebird_pipeline/gold/_ensemble.py` | `member_window`, `member_table`, `share`, `quantile` |
| `pipeline/src/bluebird_pipeline/gold/_conditions.py` | Wet bulb, wind chill, base temperature helpers |
| `config/kpis.yaml`, `config/tiles.yaml`, `config/layout.yaml` | KPI, tiles, order |
| `web/src/lib/kpiView.ts` | `liveView` (display, `driverNote`), `groupSkiAreas` |
| `web/src/lib/stationPage.ts` | `soloPanels`, `verdictOf` (fills `{note}`), `bandOf`, `effectStrength` |
| `web/src/tiles/solo/tileSoloStage*.ts` | The painted scene and its registry (`STAGES`) |
| `web/src/tiles/solo/tileSoloInk.ts` | The ink of the texts over the scene |
| `web/src/tiles/solo/tileSoloScene.ts` | `sceneOf`: the sky and flakes band by band; `SoloCanvas` |
