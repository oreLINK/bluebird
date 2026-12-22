# KPI `onpiste_powder_chance` — On-piste powder

> ![Published](../../../features/badges/published.svg) &nbsp; Added **2026-10-03** · PR #1 · [All current KPIs](../../current.md)
>
> Poudreuse sur piste · On-piste powder · Nieve polvo en pista

Snow fallen on the pistes since grooming ended, at the start of the time slot, at mid-mountain.

This page follows the data from the source to the screen. For the rules that apply to every KPI, see
[CONTEXT.md](../../../../CONTEXT.md); for the tile axes, [TILES.md](../../../../TILES.md).

## At a glance

| | |
|---|---|
| Kind | `live`, refreshed every 6 hours (00:00, 06:00, 12:00, 18:00 Paris), November to May |
| Category / filter | `snow-quality` (Snow quality) → Powder |
| Periods | `day`, `morning`, `midday`, `afternoon`, today and tomorrow |
| Display | `value` of `snow_after_grooming_cm_p50` (cm), range `snow_after_grooming_cm_p10`–`snow_after_grooming_cm_p90`, tolerance 4; note driver `window_hours` (`{note}` of the verdicts) |
| Sentence | `verdicts`, 4 bands |
| Tiles | ranking `onpiste_powder` (`banner`, photo); station page `station_onpiste_powder` (`solo`, `effect: corduroy`) |
| Home page | in the layout order (snow-quality), visibility priority 0.95, floor 5, strong 20 |
| Certified | no |

## The data journey

### 0. Configuration

`config/kpis.yaml` (`onpiste_powder_chance`), aggregator `onpiste_powder_chance`. Params:

| Param | Value |
|---|---|
| `band` | mid |
| `threshold_cm` | 5.0 |

`config/tiles.yaml`: `onpiste_powder`, `station_onpiste_powder`; `config/layout.yaml`: the ranking tile in `default`, the solo tile in `station`.

### 1. Bronze and silver — the ensemble

No source of its own: the Open-Meteo ensemble (`open_meteo_ensemble`, `ecmwf_ifs025` 51 members + `icon_seamless` 40 members = 91 scenarios), read from silver `ensemble_hourly`, at the `mid` band (mid-mountain, between base and summit).

### 2. Gold — `gold/aggregator_onpiste_powder_chance.py`

The method, as the back of the tile says it (`method`, params filled in):

> For each resort, Bluebird adds up the snow forecast between the end of grooming and the start of the time slot (lifts opening at the earliest), at mid-mountain, in each of the 91 scenarios. The tile shows the median: half of the scenarios give more, half give less. The groomed pistes are covered with powder from 5.0 cm. Reliability is high when 8 scenarios out of 10 fall within 4 cm of each other.

Results are built with `Aggregator.result()` (probability in [0, 1], confidence from the spread, metadata); only the periods not over at `generated_at` are computed (invariant 20). Drivers published with each station:

| Driver | Label | Unit |
|---|---|---|
| `snow_after_grooming_cm_p10` | Snow since grooming – low scenario | cm |
| `snow_after_grooming_cm_p50` | Snow since grooming (median) | cm |
| `snow_after_grooming_cm_p90` | Snow since grooming – high scenario | cm |
| `window_hours` | Hours since grooming | h |
| `members` | Scenarios analysed |  |

### 3. Diamond

`DisplayerMassifDaily` publishes one ranking per period in `diamond/<massif>/latest.json` (schema 3), each entry with its probability, `reliability` and drivers.

### 4. On the site

- **Ranking tile** `onpiste_powder` (`banner`): the podium of the massif swiped by period (On-piste powder); a tap opens the expanded ranking (every resort, a link to its station page; a ski area as one row, `groupSkiAreas`), "?" the explanation (`TileBack`).
- **Solo tile** `station_onpiste_powder` on the station page: the resort's value, the sentence of its band with the KPI's number in it (`{note}` = `window_hours`, written by `driverNote`: rounded, with its unit, a real minus sign), the reliability dots; swiped through its periods; a tap opens the expanded tile (value, range or scenarios, reliability, rank).
- **Effect** `corduroy`: a groomed piste in corduroy, its edge between the value and the sentence, fir shadows across it (`corduroyStage`, `tileSoloStageGlide.ts`). A painted scene (TILES.md §2 "Painted scenes"): dark in both modes, its texts take the ink that reads on the pixels under them (`tileSoloInk.ts`, TILES.md §9).

  | Band | Value | Sentence (fr) | Sentence (en) | Scene |
  |---|---|---|---|---|
  | 1 | ≤ 0 cm | Damé impeccable : rien n’est tombé en {note}. | Spotless corduroy: nothing fell in {note}. | clean corduroy |
  | 2 | 0–4 cm | Une fine pellicule sur le damé, tombée en {note}. | A thin dusting on the corduroy, in {note}. | a dusting over the corduroy |
  | 3 | 4–14 cm | Belle poudre sur piste, tombée en {note}. | Lovely powder on the piste, fallen in {note}. | powder hiding the ridges |
  | 4 | > 14 cm | Grosse couche sur les pistes, tombée en {note}. | A thick layer on the pistes, fallen in {note}. | a thick layer, the corduroy gone |

## Visuals

The solo tile (values forced band by band over the demo payload, Cauterets, 390 px):

| Band | Tile (same in both modes) |
|---|---|
| 1 | <img src="screenshots/solo-1.jpg" width="300" alt="Solo tile On-piste powder, band 1"> |
| 2 | <img src="screenshots/solo-2.jpg" width="300" alt="Solo tile On-piste powder, band 2"> |
| 3 | <img src="screenshots/solo-3.jpg" width="300" alt="Solo tile On-piste powder, band 3"> |
| 4 | <img src="screenshots/solo-4.jpg" width="300" alt="Solo tile On-piste powder, band 4"> |

| Ranking tile (light, fr) | Expanded solo tile (dark, fr, top band) |
|---|---|
| <img src="screenshots/ranking-light-fr.jpg" width="300" alt="Ranking tile On-piste powder on the KPI view"> | <img src="screenshots/expanded-dark-fr.jpg" width="300" alt="Expanded solo tile On-piste powder: the scene in the header, then the date, the description and the facts"> |

## Limits

- The grooming end and the lifts opening come from configuration (`grooming_end`, `lifts_open`), the same every day.
- No wind: blown snow can leave the pistes bare or loaded.

## Run and test

```bash
cd pipeline
uv run bluebird run --layer gold --kpi onpiste_powder_chance   # after bronze and silver
uv run pytest tests/gold/test_aggregators.py tests/test_end_to_end.py
uv run bluebird demo                       # demo payload for the site
```

## Code map

| File | Role |
|---|---|
| `pipeline/src/bluebird_pipeline/gold/aggregator_onpiste_powder_chance.py` | The probability and the drivers |
| `pipeline/src/bluebird_pipeline/gold/_ensemble.py` | `member_window`, `member_table`, `share`, `quantile` |
| `config/kpis.yaml`, `config/tiles.yaml`, `config/layout.yaml` | KPI, tiles, order |
| `web/src/lib/kpiView.ts` | `liveView` (display, `driverNote`), `groupSkiAreas` |
| `web/src/lib/stationPage.ts` | `soloPanels`, `verdictOf` (fills `{note}`), `bandOf`, `effectStrength` |
| `web/src/tiles/solo/tileSoloStage*.ts` | The painted scene and its registry (`STAGES`) |
| `web/src/tiles/solo/tileSoloInk.ts` | The ink of the texts over the scene |
| `web/src/tiles/solo/tileSoloScene.ts` | `sceneOf`: the sky and flakes band by band; `SoloCanvas` |
