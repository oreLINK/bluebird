# KPI `heavy_snow_chance` — Heavy snow

> ![Published](../../../features/badges/published.svg) &nbsp; Added **2026-10-07** · PR #7 · [All current KPIs](../../current.md)
>
> Neige lourde · Heavy snow · Nieve pesada

Probability of heavy, sticky snow during the time slot (warm spell or wet snowfall).

This page follows the data from the source to the screen. For the rules that apply to every KPI, see
[CONTEXT.md](../../../../CONTEXT.md); for the tile axes, [TILES.md](../../../../TILES.md).

## At a glance

| | |
|---|---|
| Kind | `live`, refreshed every 6 hours (00:00, 06:00, 12:00, 18:00 Paris), November to May |
| Category / filter | `snow-quality` (Snow quality) → Snow condition |
| Periods | `day`, `midday`, `afternoon`, today and tomorrow |
| Display | `percent`; note driver `max_temp_c_p50` (`{note}` of the verdicts) |
| Sentence | `verdicts`, 4 bands |
| Ski area | `domain: min` (an area shows the value of its station with the lowest value) |
| Tiles | ranking `heavy_snow` (`compact`); station page `station_heavy_snow` (`solo`, `effect: wet_snow`) |
| Home page | in the layout order (snow-quality), visibility priority 0.6, floor 0.4, strong 0.8 |
| Certified | no |

## The data journey

### 0. Configuration

`config/kpis.yaml` (`heavy_snow_chance`), aggregator `heavy_snow_chance`. Params:

| Param | Value |
|---|---|
| `ski_start` | 11:00 |
| `ski_end` | 17:00 |
| `band` | mid |
| `warm_min_c` | 4.0 |
| `wet_snow_min_c` | 0.5 |
| `wet_snow_min_cm` | 1.0 |

`config/tiles.yaml`: `heavy_snow`, `station_heavy_snow`; `config/layout.yaml`: the ranking tile in `default`, the solo tile in `station`.

### 1. Bronze and silver — the ensemble

No source of its own: the Open-Meteo ensemble (`open_meteo_ensemble`, `ecmwf_ifs025` 51 members + `icon_seamless` 40 members = 91 scenarios), read from silver `ensemble_hourly`, at the `mid` band (mid-mountain, between base and summit).

### 2. Gold — `gold/aggregator_heavy_snow_chance.py`

The method, as the back of the tile says it (`method`, params filled in):

> For each of the 91 scenarios, at mid-mountain, the slot is heavy when the temperature reaches 4.0 °C, or when at least 1.0 cm of snow falls at 0.5 °C or more. The probability is the share of scenarios giving it. For the whole day, the window runs from 11:00 to 17:00.

Results are built with `Aggregator.result()` (probability in [0, 1], confidence from the spread, metadata); only the periods not over at `generated_at` are computed (invariant 20). Drivers published with each station:

| Driver | Label | Unit |
|---|---|---|
| `max_temp_c_p50` | Slot maximum (median) | °C |
| `members` | Scenarios analysed |  |

### 3. Diamond

`DisplayerMassifDaily` publishes one ranking per period in `diamond/<massif>/latest.json` (schema 3), each entry with its probability, `reliability` and drivers.

### 4. On the site

- **Ranking tile** `heavy_snow` (`compact`): the podium of the massif swiped by period (Heavy snow); a tap opens the expanded ranking (every resort, a link to its station page; a ski area as one row, `groupSkiAreas`), "?" the explanation (`TileBack`).
- **Solo tile** `station_heavy_snow` on the station page: the resort's value, the sentence of its band with the KPI's number in it (`{note}` = `max_temp_c_p50`, written by `driverNote`: rounded, with its unit, a real minus sign), the reliability dots; swiped through its periods; a tap opens the expanded tile (value, range or scenarios, reliability, rank).
- **Effect** `wet_snow`: wet, heavy snow; drops on the lens drawn over the flakes (`wetSnowStage`, its `over`, `tileSoloStageGlide.ts`). A painted scene (TILES.md §2 "Painted scenes"): dark in both modes, its texts take the ink that reads on the pixels under them (`tileSoloInk.ts`, TILES.md §9).

  | Band | Value | Sentence (fr) | Sentence (en) | Scene |
  |---|---|---|---|---|
  | 1 | 0–24 % | Neige sèche, pas de soupe ({note} au plus). | Dry snow, no slush ({note} at most). | dry snow |
  | 2 | 25–49 % | La neige peut coller ({note} au plus chaud). | The snow may turn sticky ({note} at warmest). | a little wet snow |
  | 3 | 50–74 % | Neige lourde probable, jusqu’à {note}. | Heavy snow likely, up to {note}. | heavy wet snow, drops on the lens |
  | 4 | 75–100 % | Soupe assurée à {note}, gare aux genoux ! | Slush for sure at {note}, mind your knees! | slush, rain and snow, the lens streaming |

## Visuals

The solo tile (values forced band by band over the demo payload, Cauterets, 390 px):

| Band | Tile (same in both modes) |
|---|---|
| 1 | <img src="screenshots/solo-1.jpg" width="300" alt="Solo tile Heavy snow, band 1"> |
| 2 | <img src="screenshots/solo-2.jpg" width="300" alt="Solo tile Heavy snow, band 2"> |
| 3 | <img src="screenshots/solo-3.jpg" width="300" alt="Solo tile Heavy snow, band 3"> |
| 4 | <img src="screenshots/solo-4.jpg" width="300" alt="Solo tile Heavy snow, band 4"> |

| Ranking tile (light, fr) | Expanded solo tile (dark, fr, top band) |
|---|---|
| <img src="screenshots/ranking-light-fr.jpg" width="300" alt="Ranking tile Heavy snow on the KPI view"> | <img src="screenshots/expanded-dark-fr.jpg" width="300" alt="Expanded solo tile Heavy snow: the scene in the header, then the date, the description and the facts"> |

## Limits

- Air temperature and wet snow at mid-mountain: the base, often warmer, may be heavier.
- A ski area shows its lowest chance (`domain: min`).

## Run and test

```bash
cd pipeline
uv run bluebird run --layer gold --kpi heavy_snow_chance   # after bronze and silver
uv run pytest tests/gold/test_live_conditions.py tests/test_end_to_end.py
uv run bluebird demo                       # demo payload for the site
```

## Code map

| File | Role |
|---|---|
| `pipeline/src/bluebird_pipeline/gold/aggregator_heavy_snow_chance.py` | The probability and the drivers |
| `pipeline/src/bluebird_pipeline/gold/_ensemble.py` | `member_window`, `member_table`, `share`, `quantile` |
| `pipeline/src/bluebird_pipeline/gold/_whiteout.py` | Ski hours (`SkiHours`, `day_or_slot`), white or sunny hour rules, clear-sky radiation |
| `config/kpis.yaml`, `config/tiles.yaml`, `config/layout.yaml` | KPI, tiles, order |
| `web/src/lib/kpiView.ts` | `liveView` (display, `driverNote`), `groupSkiAreas` |
| `web/src/lib/stationPage.ts` | `soloPanels`, `verdictOf` (fills `{note}`), `bandOf`, `effectStrength` |
| `web/src/tiles/solo/tileSoloStage*.ts` | The painted scene and its registry (`STAGES`) |
| `web/src/tiles/solo/tileSoloInk.ts` | The ink of the texts over the scene |
| `web/src/tiles/solo/tileSoloScene.ts` | `sceneOf`: the sky and flakes band by band; `SoloCanvas` |
