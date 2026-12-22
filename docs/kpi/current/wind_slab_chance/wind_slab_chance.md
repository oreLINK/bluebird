# KPI `wind_slab_chance` — Wind-blown snow

> ![Published](../../../features/badges/published.svg) &nbsp; Added **2026-10-07** · PR #7 · [All current KPIs](../../current.md)
>
> Neige ventée · Wind-blown snow · Nieve venteada

Probability that the wind moves fresh snow near the summit, a warning sign off-piste. Never a replacement for the avalanche bulletin.

This page follows the data from the source to the screen. For the rules that apply to every KPI, see
[CONTEXT.md](../../../../CONTEXT.md); for the tile axes, [TILES.md](../../../../TILES.md).

## At a glance

| | |
|---|---|
| Kind | `live`, refreshed every 6 hours (00:00, 06:00, 12:00, 18:00 Paris), November to May |
| Category / filter | `safety` (Safety) → Off-piste |
| Periods | `day`, today and tomorrow |
| Display | `levels`: Oui ≥ 60 %, Possible ≥ 25 %, Non ≥ 0 %; note driver `max_wind_kmh_p50` (`{note}` of the verdicts) |
| Sentence | `verdicts`, 3 bands |
| Tiles | ranking `wind_slab` (`compact`); station page `station_wind_slab` (`solo`, `effect: spindrift`) |
| Home page | in the layout order (safety), visibility priority 0.85, floor 0.25, strong 0.6, alert 0.6 |
| Certified | no |

## The data journey

### 0. Configuration

`config/kpis.yaml` (`wind_slab_chance`), aggregator `wind_slab_chance`. Params:

| Param | Value |
|---|---|
| `band` | summit |
| `ski_start` | 09:00 |
| `ski_end` | 17:00 |
| `lookback_hours` | 48 |
| `fresh_snow_cm` | 10 |
| `wind_min_kmh` | 30 |

`config/tiles.yaml`: `wind_slab`, `station_wind_slab`; `config/layout.yaml`: the ranking tile in `default`, the solo tile in `station`.

### 1. Bronze and silver — the ensemble

No source of its own: the Open-Meteo ensemble (`open_meteo_ensemble`, `ecmwf_ifs025` 51 members + `icon_seamless` 40 members = 91 scenarios), read from silver `ensemble_hourly`, at the `summit` band (the summit elevation).

### 2. Gold — `gold/aggregator_wind_slab_chance.py`

The method, as the back of the tile says it (`method`, params filled in):

> For each of the 91 scenarios, near the summit: at least 10 cm of snow fell in the 48 hours before 09:00, and the wind reached 30 km/h from the start of that period until 17:00. The probability is the share of scenarios meeting both. Always read the Météo-France avalanche bulletin. The tile shows "Yes" from 60 %, "Possible" from 25 %, otherwise "No".

Results are built with `Aggregator.result()` (probability in [0, 1], confidence from the spread, metadata); only the periods not over at `generated_at` are computed (invariant 20). Drivers published with each station:

| Driver | Label | Unit |
|---|---|---|
| `fresh_snow_cm_p50` | Fresh snow (median) | cm |
| `max_wind_kmh_p50` | Maximum wind (median) | km/h |
| `members` | Scenarios analysed |  |

### 3. Diamond

`DisplayerMassifDaily` publishes one ranking per period in `diamond/<massif>/latest.json` (schema 3), each entry with its probability, `reliability` and drivers.

### 4. On the site

- **Ranking tile** `wind_slab` (`compact`): the podium of the massif swiped by period (Wind-blown snow); a tap opens the expanded ranking (every resort, a link to its station page; a ski area as one row, `groupSkiAreas`), "?" the explanation (`TileBack`).
- **Solo tile** `station_wind_slab` on the station page: the resort's value, the sentence of its band with the KPI's number in it (`{note}` = `max_wind_kmh_p50`, written by `driverNote`: rounded, with its unit, a real minus sign), the reliability dots; swiped through its periods; a tap opens the expanded tile (value, range or scenarios, reliability, rank).
- **Effect** `spindrift`: a summit with spindrift blown off the ridge, no cornice (`spindriftStage`, `tileSoloStageMountain.ts`). A painted scene (TILES.md §2 "Painted scenes"): dark in both modes, its texts take the ink that reads on the pixels under them (`tileSoloInk.ts`, TILES.md §9).

  | Band | Value | Sentence (fr) | Sentence (en) | Scene |
  |---|---|---|---|---|
  | 1 | 0–24 % | Peu de neige soufflée, vent à {note}. | Little blown snow, wind at {note}. | a little blown snow |
  | 2 | 25–59 % | Neige soufflée possible ({note}) : prudence. | Blown snow possible ({note}): take care. | spindrift off the ridge |
  | 3 | 60–100 % | Plaques à vent probables ({note}) : lisez le BRA. | Wind slabs likely ({note}): read the bulletin. | strong spindrift, snow streaming |

## Visuals

The solo tile (values forced band by band over the demo payload, Cauterets, 390 px):

| Band | Tile (same in both modes) |
|---|---|
| 1 | <img src="screenshots/solo-1.jpg" width="300" alt="Solo tile Wind-blown snow, band 1"> |
| 2 | <img src="screenshots/solo-2.jpg" width="300" alt="Solo tile Wind-blown snow, band 2"> |
| 3 | <img src="screenshots/solo-3.jpg" width="300" alt="Solo tile Wind-blown snow, band 3"> |

| Ranking tile (light, fr) | Expanded solo tile (dark, fr, top band) |
|---|---|
| <img src="screenshots/ranking-light-fr.jpg" width="300" alt="Ranking tile Wind-blown snow on the KPI view"> | <img src="screenshots/expanded-dark-fr.jpg" width="300" alt="Expanded solo tile Wind-blown snow: the scene in the header, then the date, the description and the facts"> |

## Limits

- A warning sign, never a substitute for the avalanche bulletin (BRA, `avalanche_risk`).
- Wind direction and the loaded aspects are not known.

## Run and test

```bash
cd pipeline
uv run bluebird run --layer gold --kpi wind_slab_chance   # after bronze and silver
uv run pytest tests/gold/test_live_conditions.py tests/test_end_to_end.py
uv run bluebird demo                       # demo payload for the site
```

## Code map

| File | Role |
|---|---|
| `pipeline/src/bluebird_pipeline/gold/aggregator_wind_slab_chance.py` | The probability and the drivers |
| `pipeline/src/bluebird_pipeline/gold/_ensemble.py` | `member_window`, `member_table`, `share`, `quantile` |
| `pipeline/src/bluebird_pipeline/gold/_whiteout.py` | Ski hours (`SkiHours`, `day_or_slot`), white or sunny hour rules, clear-sky radiation |
| `config/kpis.yaml`, `config/tiles.yaml`, `config/layout.yaml` | KPI, tiles, order |
| `web/src/lib/kpiView.ts` | `liveView` (display, `driverNote`), `groupSkiAreas` |
| `web/src/lib/stationPage.ts` | `soloPanels`, `verdictOf` (fills `{note}`), `bandOf`, `effectStrength` |
| `web/src/tiles/solo/tileSoloStage*.ts` | The painted scene and its registry (`STAGES`) |
| `web/src/tiles/solo/tileSoloInk.ts` | The ink of the texts over the scene |
| `web/src/tiles/solo/tileSoloScene.ts` | `sceneOf`: the sky and flakes band by band; `SoloCanvas` |
