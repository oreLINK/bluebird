# KPI `whiteout_chance` — White day

> ![Published](../../../features/badges/published.svg) &nbsp; Added **2026-10-04** · PR #2 · [All current KPIs](../../current.md)
>
> Jour blanc · White day · Día blanco

Probability of a white day (no visible relief) during the ski day, at mid-mountain.

This page follows the data from the source to the screen. For the rules that apply to every KPI, see
[CONTEXT.md](../../../../CONTEXT.md); for the tile axes, [TILES.md](../../../../TILES.md).

## At a glance

| | |
|---|---|
| Kind | `live`, refreshed every 6 hours (00:00, 06:00, 12:00, 18:00 Paris), November to May |
| Category / filter | `sky` (Sky) → Visibility |
| Periods | `day`, today and tomorrow |
| Display | `percent`; note driver `white_hours_p50` (`{note}` of the verdicts) |
| Sentence | `verdicts`, 4 bands |
| Ski area | `domain: min` (an area shows the value of its station with the lowest value) |
| Tiles | ranking `whiteout` (`compact`); station page `station_whiteout` (`solo`, `effect: whiteout`) |
| Home page | in the layout order (sky), visibility priority 0.75, floor 0.4, strong 0.8 |
| Certified | no |

## The data journey

### 0. Configuration

`config/kpis.yaml` (`whiteout_chance`), aggregator `whiteout_chance`. Params:

| Param | Value |
|---|---|
| `band` | mid |
| `ski_start` | 09:00 |
| `ski_end` | 17:00 |
| `rh_min_pct` | 98 |
| `low_cloud_min_pct` | 90 |
| `snowfall_min_cm_h` | 0.5 |
| `clear_sky_index_max` | 0.3 |
| `min_white_hours` | 6 |

`config/tiles.yaml`: `whiteout`, `station_whiteout`; `config/layout.yaml`: the ranking tile in `default`, the solo tile in `station`.

### 1. Bronze and silver — the ensemble

No source of its own: the Open-Meteo ensemble (`open_meteo_ensemble`, `ecmwf_ifs025` 51 members + `icon_seamless` 40 members = 91 scenarios), read from silver `ensemble_hourly`, at the `mid` band (mid-mountain, between base and summit).

### 2. Gold — `gold/aggregator_whiteout_chance.py`

The method, as the back of the tile says it (`method`, params filled in):

> For each of the 91 scenarios, Bluebird checks every ski hour (09:00–17:00) at mid-mountain. An hour is white when the resort is in the cloud (humidity ≥ 98 % and low cloud ≥ 90 %), when at least 0.5 cm/h of snow falls, or in flat light (sunlight below 0.3 times a clear sky's). The day is white from 6 white hours; the probability is the share of scenarios giving a white day.

Results are built with `Aggregator.result()` (probability in [0, 1], confidence from the spread, metadata); only the periods not over at `generated_at` are computed (invariant 20). Drivers published with each station:

| Driver | Label | Unit |
|---|---|---|
| `white_hours_p50` | White hours (median) | h |
| `members` | Scenarios analysed |  |

### 3. Diamond

`DisplayerMassifDaily` publishes one ranking per period in `diamond/<massif>/latest.json` (schema 3), each entry with its probability, `reliability` and drivers.

### 4. On the site

- **Ranking tile** `whiteout` (`compact`): the podium of the massif swiped by period (White day); a tap opens the expanded ranking (every resort, a link to its station page; a ski area as one row, `groupSkiAreas`), "?" the explanation (`TileBack`).
- **Solo tile** `station_whiteout` on the station page: the resort's value, the sentence of its band with the KPI's number in it (`{note}` = `white_hours_p50`, written by `driverNote`: rounded, with its unit, a real minus sign), the reliability dots; swiped through its periods; a tap opens the expanded tile (value, range or scenarios, reliability, rank).
- **Effect** `whiteout`: marker poles, mountains fading behind (`whiteoutStage`, `tileSoloStageSky.ts`). A painted scene (TILES.md §2 "Painted scenes"): dark in both modes, its texts take the ink that reads on the pixels under them (`tileSoloInk.ts`, TILES.md §9).

  | Band | Value | Sentence (fr) | Sentence (en) | Scene |
  |---|---|---|---|---|
  | 1 | 0–24 % | Relief bien visible : à peine {note} de blanc. | Terrain clearly visible: barely {note} of white. | clear relief |
  | 2 | 25–49 % | Quelques passages blancs, environ {note}. | A few white spells, about {note}. | a few white spells, the far range fading |
  | 3 | 50–74 % | Jour blanc probable : {note} sans relief. | Likely white day: {note} with flat light. | flat light, the poles the only marks |
  | 4 | 75–100 % | Jour blanc : {note} sans relief, suivez les jalons. | White day: {note} of flat light, follow the poles. | white-out: the poles lost in the white |

## Visuals

The solo tile (values forced band by band over the demo payload, Cauterets, 390 px):

| Band | Tile (same in both modes) |
|---|---|
| 1 | <img src="screenshots/solo-1.jpg" width="300" alt="Solo tile White day, band 1"> |
| 2 | <img src="screenshots/solo-2.jpg" width="300" alt="Solo tile White day, band 2"> |
| 3 | <img src="screenshots/solo-3.jpg" width="300" alt="Solo tile White day, band 3"> |
| 4 | <img src="screenshots/solo-4.jpg" width="300" alt="Solo tile White day, band 4"> |

| Ranking tile (light, fr) | Expanded solo tile (dark, fr, top band) |
|---|---|
| <img src="screenshots/ranking-light-fr.jpg" width="300" alt="Ranking tile White day on the KPI view"> | <img src="screenshots/expanded-dark-fr.jpg" width="300" alt="Expanded solo tile White day: the scene in the header, then the date, the description and the facts"> |

## Alerts

Family **Visibility** of `alerts` in `config/layout.yaml` (README.md "Alerts"): warning (yellow) from 50 %, danger (red) from 75 %, on the whole-day period of the day chosen; low reliability lowers a danger to a warning. Shown in the alert capsule of the Spot page and the station page (`lib/alerts.ts`); "Aller à la tuile" leads to this KPI's solo tile.

## Limits

- Ensemble cloud and humidity at a ~10–25 km grid: a local cloud sitting on the resort can be missed, a cloud in the valley counted.
- A ski area shows its lowest chance (`domain: min`).

## Run and test

```bash
cd pipeline
uv run bluebird run --layer gold --kpi whiteout_chance   # after bronze and silver
uv run pytest tests/gold/test_whiteout.py tests/test_end_to_end.py
uv run bluebird demo                       # demo payload for the site
```

## Code map

| File | Role |
|---|---|
| `pipeline/src/bluebird_pipeline/gold/aggregator_whiteout_chance.py` | The probability and the drivers |
| `pipeline/src/bluebird_pipeline/gold/_ensemble.py` | `member_window`, `member_table`, `share`, `quantile` |
| `pipeline/src/bluebird_pipeline/gold/_whiteout.py` | Ski hours (`SkiHours`, `day_or_slot`), white or sunny hour rules, clear-sky radiation |
| `config/kpis.yaml`, `config/tiles.yaml`, `config/layout.yaml` | KPI, tiles, order |
| `web/src/lib/kpiView.ts` | `liveView` (display, `driverNote`), `groupSkiAreas` |
| `web/src/lib/stationPage.ts` | `soloPanels`, `verdictOf` (fills `{note}`), `bandOf`, `effectStrength` |
| `web/src/tiles/solo/tileSoloStage*.ts` | The painted scene and its registry (`STAGES`) |
| `web/src/tiles/solo/tileSoloInk.ts` | The ink of the texts over the scene |
| `web/src/tiles/solo/tileSoloScene.ts` | `sceneOf`: the sky and flakes band by band; `SoloCanvas` |
