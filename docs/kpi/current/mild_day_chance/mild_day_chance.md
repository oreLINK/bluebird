# KPI `mild_day_chance` — Mild day

> ![Published](../../../features/badges/published.svg) &nbsp; Added **2026-10-07** · PR #7 · [All current KPIs](../../current.md)
>
> Journée douce · Mild day · Día templado

Probability of a mild, sunny and calm day at mid-mountain (picnic weather).

This page follows the data from the source to the screen. For the rules that apply to every KPI, see
[CONTEXT.md](../../../../CONTEXT.md); for the tile axes, [TILES.md](../../../../TILES.md).

## At a glance

| | |
|---|---|
| Kind | `live`, refreshed every 6 hours (00:00, 06:00, 12:00, 18:00 Paris), November to May |
| Category / filter | `comfort` (Comfort) → Mild weather |
| Periods | `day`, today and tomorrow |
| Display | `percent`; note driver `max_temp_c_p50` (`{note}` of the verdicts) |
| Sentence | `verdicts`, 4 bands |
| Tiles | ranking `mild_day` (`compact`); station page `station_mild_day` (`solo`, `effect: deckchair`) |
| Home page | in the layout order (comfort), visibility priority 0.55, floor 0.5, strong 0.9 |
| Certified | no |

## The data journey

### 0. Configuration

`config/kpis.yaml` (`mild_day_chance`), aggregator `mild_day_chance`. Params:

| Param | Value |
|---|---|
| `band` | mid |
| `ski_start` | 09:00 |
| `ski_end` | 17:00 |
| `temp_min_c` | 5 |
| `wind_max_kmh` | 20 |
| `cloud_max_pct` | 30 |
| `clear_sky_index_min` | 0.6 |
| `min_sunny_hours` | 5 |

`config/tiles.yaml`: `mild_day`, `station_mild_day`; `config/layout.yaml`: the ranking tile in `default`, the solo tile in `station`.

### 1. Bronze and silver — the ensemble

No source of its own: the Open-Meteo ensemble (`open_meteo_ensemble`, `ecmwf_ifs025` 51 members + `icon_seamless` 40 members = 91 scenarios), read from silver `ensemble_hourly`, at the `mid` band (mid-mountain, between base and summit).

### 2. Gold — `gold/aggregator_mild_day_chance.py`

The method, as the back of the tile says it (`method`, params filled in):

> For each of the 91 scenarios, at mid-mountain, from 09:00 to 17:00: the temperature reaches 5 °C, the wind stays below 20 km/h and at least 5 hours are sunny (clouds at most 30 %, sunlight at least 0.6 times a clear sky's). The probability is the share of scenarios giving it.

Results are built with `Aggregator.result()` (probability in [0, 1], confidence from the spread, metadata); only the periods not over at `generated_at` are computed (invariant 20). Drivers published with each station:

| Driver | Label | Unit |
|---|---|---|
| `max_temp_c_p50` | Maximum (median) | °C |
| `sunny_hours_p50` | Sunny hours (median) | h |
| `members` | Scenarios analysed |  |

### 3. Diamond

`DisplayerMassifDaily` publishes one ranking per period in `diamond/<massif>/latest.json` (schema 3), each entry with its probability, `reliability` and drivers.

### 4. On the site

- **Ranking tile** `mild_day` (`compact`): the podium of the massif swiped by period (Mild day); a tap opens the expanded ranking (every resort, a link to its station page; a ski area as one row, `groupSkiAreas`), "?" the explanation (`TileBack`).
- **Solo tile** `station_mild_day` on the station page: the resort's value, the sentence of its band with the KPI's number in it (`{note}` = `max_temp_c_p50`, written by `driverNote`: rounded, with its unit, a real minus sign), the reliability dots; swiped through its periods; a tap opens the expanded tile (value, range or scenarios, reliability, rank).
- **Effect** `deckchair`: a deckchair on a terrace facing the slopes (`deckchairStage`, `tileSoloStageMountain.ts`). A painted scene (TILES.md §2 "Painted scenes"): dark in both modes, its texts take the ink that reads on the pixels under them (`tileSoloInk.ts`, TILES.md §9).

  | Band | Value | Sentence (fr) | Sentence (en) | Scene |
  |---|---|---|---|---|
  | 1 | 0–24 % | Pas un temps de pique-nique ({note} au mieux). | No picnic weather ({note} at best). | grey and cold |
  | 2 | 25–49 % | Douceur possible, jusqu’à {note}. | Mild spells possible, up to {note}. | some sun |
  | 3 | 50–74 % | Journée douce en vue, {note} au soleil. | A mild day ahead, {note} in the sun. | a mild sunny terrace |
  | 4 | 75–100 % | Pique-nique au soleil : {note} sans vent ! | Picnic in the sun: {note} and no wind! | full sun, picnic weather |

## Visuals

The solo tile (values forced band by band over the demo payload, Cauterets, 390 px):

| Band | Tile (same in both modes) |
|---|---|
| 1 | <img src="screenshots/solo-1.jpg" width="300" alt="Solo tile Mild day, band 1"> |
| 2 | <img src="screenshots/solo-2.jpg" width="300" alt="Solo tile Mild day, band 2"> |
| 3 | <img src="screenshots/solo-3.jpg" width="300" alt="Solo tile Mild day, band 3"> |
| 4 | <img src="screenshots/solo-4.jpg" width="300" alt="Solo tile Mild day, band 4"> |

| Ranking tile (light, fr) | Expanded solo tile (dark, fr, top band) |
|---|---|
| <img src="screenshots/ranking-light-fr.jpg" width="300" alt="Ranking tile Mild day on the KPI view"> | <img src="screenshots/expanded-dark-fr.jpg" width="300" alt="Expanded solo tile Mild day: the scene in the header, then the date, the description and the facts"> |

## Limits

- A strict rule (warmth, light wind, sun all together): a warm grey day scores 0.

## Run and test

```bash
cd pipeline
uv run bluebird run --layer gold --kpi mild_day_chance   # after bronze and silver
uv run pytest tests/gold/test_live_conditions.py tests/test_end_to_end.py
uv run bluebird demo                       # demo payload for the site
```

## Code map

| File | Role |
|---|---|
| `pipeline/src/bluebird_pipeline/gold/aggregator_mild_day_chance.py` | The probability and the drivers |
| `pipeline/src/bluebird_pipeline/gold/_ensemble.py` | `member_window`, `member_table`, `share`, `quantile` |
| `pipeline/src/bluebird_pipeline/gold/_whiteout.py` | Ski hours (`SkiHours`, `day_or_slot`), white or sunny hour rules, clear-sky radiation |
| `config/kpis.yaml`, `config/tiles.yaml`, `config/layout.yaml` | KPI, tiles, order |
| `web/src/lib/kpiView.ts` | `liveView` (display, `driverNote`), `groupSkiAreas` |
| `web/src/lib/stationPage.ts` | `soloPanels`, `verdictOf` (fills `{note}`), `bandOf`, `effectStrength` |
| `web/src/tiles/solo/tileSoloStage*.ts` | The painted scene and its registry (`STAGES`) |
| `web/src/tiles/solo/tileSoloInk.ts` | The ink of the texts over the scene |
| `web/src/tiles/solo/tileSoloScene.ts` | `sceneOf`: the sky and flakes band by band; `SoloCanvas` |
