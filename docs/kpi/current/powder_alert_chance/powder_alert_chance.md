# KPI `powder_alert_chance` — Snow alert

> ![Published](../../../features/badges/published.svg) &nbsp; Added **2026-10-07** · PR #7 · [All current KPIs](../../current.md)
>
> Alerte neige · Snow alert · Alerta de nieve

Snow expected at mid-mountain over 36 hours from the morning.

This page follows the data from the source to the screen. For the rules that apply to every KPI, see
[CONTEXT.md](../../../../CONTEXT.md); for the tile axes, [TILES.md](../../../../TILES.md).

## At a glance

| | |
|---|---|
| Kind | `live`, refreshed every 6 hours (00:00, 06:00, 12:00, 18:00 Paris), November to May |
| Category / filter | `snow` (Snow) → Snowfall |
| Periods | `day`, today and tomorrow |
| Display | `value` of `snow_cm_p50` (cm), range `snow_cm_p10`–`snow_cm_p90`, tolerance 15; bands light (≤ 10), good (≤ 29), alert; note driver `snow_cm_p90` (`{note}` of the verdicts) |
| Sentence | `verdicts`, 4 bands |
| Tiles | ranking `powder_alert` (`compact`); station page `station_powder_alert` (`solo`, `effect: spruce`) |
| Home page | in the layout order (snow), visibility priority 1.0, floor 20, strong 50 |
| Certified | no |

## The data journey

### 0. Configuration

`config/kpis.yaml` (`powder_alert_chance`), aggregator `powder_alert_chance`. Params:

| Param | Value |
|---|---|
| `band` | mid |
| `start` | 06:00 |
| `hours` | 36 |
| `threshold_cm` | 30.0 |

`config/tiles.yaml`: `powder_alert`, `station_powder_alert`; `config/layout.yaml`: the ranking tile in `default`, the solo tile in `station`.

### 1. Bronze and silver — the ensemble

No source of its own: the Open-Meteo ensemble (`open_meteo_ensemble`, `ecmwf_ifs025` 51 members + `icon_seamless` 40 members = 91 scenarios), read from silver `ensemble_hourly`, at the `mid` band (mid-mountain, between base and summit).

### 2. Gold — `gold/aggregator_powder_alert_chance.py`

The method, as the back of the tile says it (`method`, params filled in):

> For each of the 91 scenarios, Bluebird adds up the snow forecast at mid-mountain over 36 hours from 06:00. The tile shows the median: half of the scenarios give more, half give less. The alert starts at 30.0 cm. Reliability is high when 8 scenarios out of 10 fall within 15 cm of each other.

Results are built with `Aggregator.result()` (probability in [0, 1], confidence from the spread, metadata); only the periods not over at `generated_at` are computed (invariant 20). Drivers published with each station:

| Driver | Label | Unit |
|---|---|---|
| `snow_cm_p10` | Snow – low scenario | cm |
| `snow_cm_p50` | Expected snow (median) | cm |
| `snow_cm_p90` | Snow – high scenario | cm |
| `members` | Scenarios analysed |  |

### 3. Diamond

`DisplayerMassifDaily` publishes one ranking per period in `diamond/<massif>/latest.json` (schema 3), each entry with its probability, `reliability` and drivers.

### 4. On the site

- **Ranking tile** `powder_alert` (`compact`): the podium of the massif swiped by period (Snow alert); a tap opens the expanded ranking (every resort, a link to its station page; a ski area as one row, `groupSkiAreas`), "?" the explanation (`TileBack`).
- **Solo tile** `station_powder_alert` on the station page: the resort's value, the sentence of its band with the KPI's number in it (`{note}` = `snow_cm_p90`, written by `driverNote`: rounded, with its unit, a real minus sign), the reliability dots; swiped through its periods; a tap opens the expanded tile (value, range or scenarios, reliability, rank).
- **Effect** `spruce`: a spruce in the snow (`spruceStage`, `tileSoloStageSnow.ts`). A painted scene (TILES.md §2 "Painted scenes"): dark in both modes, its texts take the ink that reads on the pixels under them (`tileSoloInk.ts`, TILES.md §9).

  | Band | Value | Sentence (fr) | Sentence (en) | Scene |
  |---|---|---|---|---|
  | 1 | ≤ 4 cm | Quelques flocons, jusqu’à {note} au mieux. | A few flakes, {note} at most. | a few flakes, the branches barely white |
  | 2 | 4–10 cm | Petite couche, jusqu’à {note} si ça charge. | A thin layer, up to {note} if it builds. | a thin layer on the branches, light snowfall |
  | 3 | 10–29 cm | Bonne chute en vue, jusqu’à {note}. | A good fall ahead, up to {note}. | loaded branches, steady snowfall |
  | 4 | > 29 cm | Alerte poudre : jusqu’à {note} en 36 h ! | Powder alert: up to {note} in 36 h! | branches bent under the snow, heavy snowfall |

## Visuals

The solo tile (values forced band by band over the demo payload, Cauterets, 390 px):

| Band | Tile (same in both modes) |
|---|---|
| 1 | <img src="screenshots/solo-1.jpg" width="300" alt="Solo tile Snow alert, band 1"> |
| 2 | <img src="screenshots/solo-2.jpg" width="300" alt="Solo tile Snow alert, band 2"> |
| 3 | <img src="screenshots/solo-3.jpg" width="300" alt="Solo tile Snow alert, band 3"> |
| 4 | <img src="screenshots/solo-4.jpg" width="300" alt="Solo tile Snow alert, band 4"> |

| Ranking tile (light, fr) | Expanded solo tile (dark, fr, top band) |
|---|---|
| <img src="screenshots/ranking-light-fr.jpg" width="300" alt="Ranking tile Snow alert on the KPI view"> | <img src="screenshots/expanded-dark-fr.jpg" width="300" alt="Expanded solo tile Snow alert: the scene in the header, then the date, the description and the facts"> |

## Limits

- A 36-hour sum from 06:00: snow fallen before 06:00 is not counted, the next day is partly.
- The high scenario (p90) in the sentence is a ceiling, not a forecast.

## Run and test

```bash
cd pipeline
uv run bluebird run --layer gold --kpi powder_alert_chance   # after bronze and silver
uv run pytest tests/gold/test_live_conditions.py tests/test_end_to_end.py
uv run bluebird demo                       # demo payload for the site
```

## Code map

| File | Role |
|---|---|
| `pipeline/src/bluebird_pipeline/gold/aggregator_powder_alert_chance.py` | The probability and the drivers |
| `pipeline/src/bluebird_pipeline/gold/_ensemble.py` | `member_window`, `member_table`, `share`, `quantile` |
| `config/kpis.yaml`, `config/tiles.yaml`, `config/layout.yaml` | KPI, tiles, order |
| `web/src/lib/kpiView.ts` | `liveView` (display, `driverNote`), `groupSkiAreas` |
| `web/src/lib/stationPage.ts` | `soloPanels`, `verdictOf` (fills `{note}`), `bandOf`, `effectStrength` |
| `web/src/tiles/solo/tileSoloStage*.ts` | The painted scene and its registry (`STAGES`) |
| `web/src/tiles/solo/tileSoloInk.ts` | The ink of the texts over the scene |
| `web/src/tiles/solo/tileSoloScene.ts` | `sceneOf`: the sky and flakes band by band; `SoloCanvas` |
