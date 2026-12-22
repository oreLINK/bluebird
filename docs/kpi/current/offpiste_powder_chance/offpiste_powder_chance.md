# KPI `offpiste_powder_chance` — Off-piste powder

> ![Published](../../../features/badges/published.svg) &nbsp; Added **2026-10-03** · PR #1 · [All current KPIs](../../current.md)
>
> Poudreuse hors-piste · Off-piste powder · Nieve polvo fuera de pista

Probability of fresh off-piste powder at the start of the time slot, near the summit.

This page follows the data from the source to the screen. For the rules that apply to every KPI, see
[CONTEXT.md](../../../../CONTEXT.md); for the tile axes, [TILES.md](../../../../TILES.md).

## At a glance

| | |
|---|---|
| Kind | `live`, refreshed every 6 hours (00:00, 06:00, 12:00, 18:00 Paris), November to May |
| Category / filter | `snow-quality` (Snow quality) → Powder |
| Periods | `day`, `morning`, `midday`, `afternoon`, today and tomorrow |
| Display | `percent`; note driver `new_snow_cm_p50` (`{note}` of the verdicts) |
| Sentence | `verdicts`, 4 bands |
| Tiles | ranking `offpiste_powder` (`compact`); station page `station_offpiste_powder` (`solo`, `effect: fresh_tracks`) |
| Home page | in the layout order (snow-quality), visibility priority 0.9, floor 0.3, strong 0.7 |
| Certified | no |

## The data journey

### 0. Configuration

`config/kpis.yaml` (`offpiste_powder_chance`), aggregator `offpiste_powder_chance`. Params:

| Param | Value |
|---|---|
| `band` | summit |
| `lookback_hours` | 36 |
| `threshold_cm` | 15.0 |
| `wind_lookback_hours` | 12 |
| `wind_ok_kmh` | 25.0 |
| `wind_bad_kmh` | 60.0 |
| `wind_floor` | 0.3 |
| `thaw_lookback_hours` | 12 |
| `thaw_temp_c` | 0.5 |
| `thaw_factor` | 0.3 |

`config/tiles.yaml`: `offpiste_powder`, `station_offpiste_powder`; `config/layout.yaml`: the ranking tile in `default`, the solo tile in `station`.

### 1. Bronze and silver — the ensemble

No source of its own: the Open-Meteo ensemble (`open_meteo_ensemble`, `ecmwf_ifs025` 51 members + `icon_seamless` 40 members = 91 scenarios), read from silver `ensemble_hourly`, at the `summit` band (the summit elevation).

### 2. Gold — `gold/aggregator_offpiste_powder_chance.py`

The method, as the back of the tile says it (`method`, params filled in):

> For each scenario, near the summit: snow over the 36 hours before the time slot starts (lifts opening at the earliest) must reach 15.0 cm. The score drops with wind over the last 12 hours (above 25.0 km/h, snow is blown away) and with a thaw above 0.5 °C. The probability is the average score of the scenarios.

Results are built with `Aggregator.result()` (probability in [0, 1], confidence from the spread, metadata); only the periods not over at `generated_at` are computed (invariant 20). Drivers published with each station:

| Driver | Label | Unit |
|---|---|---|
| `new_snow_cm_p50` | Fresh snow (median) | cm |
| `max_wind_kmh_p50` | Recent max wind | km/h |
| `max_temp_c_p50` | Recent max temperature | °C |
| `members` | Scenarios analysed |  |

### 3. Diamond

`DisplayerMassifDaily` publishes one ranking per period in `diamond/<massif>/latest.json` (schema 3), each entry with its probability, `reliability` and drivers.

### 4. On the site

- **Ranking tile** `offpiste_powder` (`compact`): the podium of the massif swiped by period (Off-piste powder); a tap opens the expanded ranking (every resort, a link to its station page; a ski area as one row, `groupSkiAreas`), "?" the explanation (`TileBack`).
- **Solo tile** `station_offpiste_powder` on the station page: the resort's value, the sentence of its band with the KPI's number in it (`{note}` = `new_snow_cm_p50`, written by `driverNote`: rounded, with its unit, a real minus sign), the reliability dots; swiped through its periods; a tap opens the expanded tile (value, range or scenarios, reliability, rank).
- **Effect** `fresh_tracks`: an untracked face with fresh tracks, no skier (`freshTracksStage`, `tileSoloStageGlide.ts`). A painted scene (TILES.md §2 "Painted scenes"): dark in both modes, its texts take the ink that reads on the pixels under them (`tileSoloInk.ts`, TILES.md §9).

  | Band | Value | Sentence (fr) | Sentence (en) | Scene |
  |---|---|---|---|---|
  | 1 | 0–24 % | Seulement {note} de fraîche : pas de vraie poudre. | Only {note} of fresh snow: no real powder. | a crusty face |
  | 2 | 25–49 % | {note} de fraîche, déjà travaillée par le vent. | {note} of fresh snow, already wind-worked. | wind-worked snow |
  | 3 | 50–74 % | {note} de poudre : de belles faces à tracer. | {note} of powder: fine faces to track. | fresh powder, a few tracks |
  | 4 | 75–100 % | {note} de poudre légère : journée de rêve ! | {note} of light powder: a dream day! | deep light powder, clean tracks, glints |

## Visuals

The solo tile (values forced band by band over the demo payload, Cauterets, 390 px):

| Band | Tile (same in both modes) |
|---|---|
| 1 | <img src="screenshots/solo-1.jpg" width="300" alt="Solo tile Off-piste powder, band 1"> |
| 2 | <img src="screenshots/solo-2.jpg" width="300" alt="Solo tile Off-piste powder, band 2"> |
| 3 | <img src="screenshots/solo-3.jpg" width="300" alt="Solo tile Off-piste powder, band 3"> |
| 4 | <img src="screenshots/solo-4.jpg" width="300" alt="Solo tile Off-piste powder, band 4"> |

| Ranking tile (light, fr) | Expanded solo tile (dark, fr, top band) |
|---|---|
| <img src="screenshots/ranking-light-fr.jpg" width="300" alt="Ranking tile Off-piste powder on the KPI view"> | <img src="screenshots/expanded-dark-fr.jpg" width="300" alt="Expanded solo tile Off-piste powder: the scene in the header, then the date, the description and the facts"> |

## Limits

- A score per scenario (wind and thaw lower it), not a strict share: read it as a likelihood of good powder.
- Summit grid cell only: aspect, sun and terrain are unknown.
- Says nothing about avalanche danger: read the avalanche bulletin.

## Run and test

```bash
cd pipeline
uv run bluebird run --layer gold --kpi offpiste_powder_chance   # after bronze and silver
uv run pytest tests/gold/test_aggregators.py tests/test_end_to_end.py
uv run bluebird demo                       # demo payload for the site
```

## Code map

| File | Role |
|---|---|
| `pipeline/src/bluebird_pipeline/gold/aggregator_offpiste_powder_chance.py` | The probability and the drivers |
| `pipeline/src/bluebird_pipeline/gold/_ensemble.py` | `member_window`, `member_table`, `share`, `quantile` |
| `config/kpis.yaml`, `config/tiles.yaml`, `config/layout.yaml` | KPI, tiles, order |
| `web/src/lib/kpiView.ts` | `liveView` (display, `driverNote`), `groupSkiAreas` |
| `web/src/lib/stationPage.ts` | `soloPanels`, `verdictOf` (fills `{note}`), `bandOf`, `effectStrength` |
| `web/src/tiles/solo/tileSoloStage*.ts` | The painted scene and its registry (`STAGES`) |
| `web/src/tiles/solo/tileSoloInk.ts` | The ink of the texts over the scene |
| `web/src/tiles/solo/tileSoloScene.ts` | `sceneOf`: the sky and flakes band by band; `SoloCanvas` |
