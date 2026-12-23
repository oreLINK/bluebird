# KPI `lift_wind_chance` — Lifts in the wind

> ![Published](../../../features/badges/published.svg) &nbsp; Added **2026-10-07** · PR #7 · [All current KPIs](../../current.md)
>
> Remontées au vent · Lifts in the wind · Remontes y viento

Strongest mean wind at the summit during the time slot: lifts slow down or stop in strong gusts.

This page follows the data from the source to the screen. For the rules that apply to every KPI, see
[CONTEXT.md](../../../../CONTEXT.md); for the tile axes, [TILES.md](../../../../TILES.md).

## At a glance

| | |
|---|---|
| Kind | `live`, refreshed every 6 hours (00:00, 06:00, 12:00, 18:00 Paris), November to May |
| Category / filter | `access` (Getting there) → Lifts |
| Periods | `day`, `morning`, `midday`, `afternoon`, today and tomorrow |
| Display | `value` of `max_wind_kmh_p50` (km/h), range `max_wind_kmh_p10`–`max_wind_kmh_p90`, tolerance 15; bands light (≤ 29), strong (≤ 44), closures likely |
| Sentence | `verdicts`, 4 bands |
| Ski area | `domain: min` (an area shows the value of its station with the lowest value) |
| Tiles | ranking `lift_wind` (`compact`); station page `station_lift_wind` (`solo`, `effect: wind`) |
| Home page | in the layout order (access), visibility priority 0.85, floor 45, strong 70, alert 60 |
| Certified | no |

## The data journey

### 0. Configuration

`config/kpis.yaml` (`lift_wind_chance`), aggregator `lift_wind_chance`. Params:

| Param | Value |
|---|---|
| `ski_start` | 09:00 |
| `ski_end` | 17:00 |
| `band` | summit |
| `wind_min_kmh` | 45 |
| `min_hours` | 1 |

`config/tiles.yaml`: `lift_wind`, `station_lift_wind`; `config/layout.yaml`: the ranking tile in `default`, the solo tile in `station`.

### 1. Bronze and silver — the ensemble

No source of its own: the Open-Meteo ensemble (`open_meteo_ensemble`, `ecmwf_ifs025` 51 members + `icon_seamless` 40 members = 91 scenarios), read from silver `ensemble_hourly`, at the `summit` band (the summit elevation).

### 2. Gold — `gold/aggregator_lift_wind_chance.py`

The method, as the back of the tile says it (`method`, params filled in):

> For each of the 91 scenarios, near the summit, Bluebird keeps the strongest mean wind of the slot. The tile shows the median: half of the scenarios give more, half give less. The scenarios have no gusts, often 1.5 to 2 times stronger in the mountains: from 45 km/h of mean wind, the top lifts may slow down or close. Reliability is high when 8 scenarios out of 10 fall within 15 km/h of each other. For the whole day, the window runs from 09:00 to 17:00.

Results are built with `Aggregator.result()` (probability in [0, 1], confidence from the spread, metadata); only the periods not over at `generated_at` are computed (invariant 20). Drivers published with each station:

| Driver | Label | Unit |
|---|---|---|
| `max_wind_kmh_p10` | Maximum wind – light scenario | km/h |
| `max_wind_kmh_p50` | Maximum wind (median) | km/h |
| `max_wind_kmh_p90` | Maximum wind – strong scenario | km/h |
| `members` | Scenarios analysed |  |

### 3. Diamond

`DisplayerMassifDaily` publishes one ranking per period in `diamond/<massif>/latest.json` (schema 3), each entry with its probability, `reliability` and drivers.

### 4. On the site

- **Ranking tile** `lift_wind` (`compact`): the podium of the massif swiped by period (Lifts in the wind); a tap opens the expanded ranking (every resort, a link to its station page; a ski area as one row, `groupSkiAreas`), "?" the explanation (`TileBack`).
- **Solo tile** `station_lift_wind` on the station page: the resort's value, the sentence of its band, the reliability dots; swiped through its periods; a tap opens the expanded tile (value, range or scenarios, reliability, rank).
- **Effect** `wind`: `wind`: a windsock on a summit under racing clouds (`sockStep`, `tileSoloScene.ts`); it follows the speed shown itself (`Band.at`).

  | Band | Value | Sentence (fr) | Sentence (en) | Scene |
  |---|---|---|---|---|
  | 1 | ≤ 29 km/h | Vent faible, remontées tranquilles. | Light wind, lifts running smoothly. | the sock hanging |
  | 2 | 29–44 km/h | Vent soutenu en altitude. | Strong wind up high. | filling stripe by stripe |
  | 3 | 44–69 km/h | Fermetures de remontées possibles. | Some lifts may close. | straight out |
  | 4 | > 69 km/h | Tempête : remontées d'altitude sans doute fermées. | Storm: summit lifts likely closed. | straight out and whipping, snow blown off the crest |

## Visuals

The solo tile (values forced band by band over the demo payload, Cauterets, 390 px):

| Band | Light | Dark |
|---|---|---|
| 1 | <img src="screenshots/solo-light-1.jpg" width="300" alt="Solo tile Lifts in the wind, band 1, light mode"> | <img src="screenshots/solo-dark-1.jpg" width="300" alt="Same tile in dark mode"> |
| 2 | <img src="screenshots/solo-light-2.jpg" width="300" alt="Solo tile Lifts in the wind, band 2, light mode"> | <img src="screenshots/solo-dark-2.jpg" width="300" alt="Same tile in dark mode"> |
| 3 | <img src="screenshots/solo-light-3.jpg" width="300" alt="Solo tile Lifts in the wind, band 3, light mode"> | <img src="screenshots/solo-dark-3.jpg" width="300" alt="Same tile in dark mode"> |
| 4 | <img src="screenshots/solo-light-4.jpg" width="300" alt="Solo tile Lifts in the wind, band 4, light mode"> | <img src="screenshots/solo-dark-4.jpg" width="300" alt="Same tile in dark mode"> |

| Ranking tile (light, fr) | Expanded solo tile (dark, fr, top band) |
|---|---|
| <img src="screenshots/ranking-light-fr.jpg" width="300" alt="Ranking tile Lifts in the wind on the KPI view"> | <img src="screenshots/expanded-dark-fr.jpg" width="300" alt="Expanded solo tile Lifts in the wind: the scene in the header, then the date, the description and the facts"> |

## Alerts

Family **Wind** of `alerts` in `config/layout.yaml` (README.md "Alerts"): warning (yellow) from 45 km/h, danger (red) from 70 km/h, on the whole-day period of the day chosen; low reliability lowers a danger to a warning. Shown in the alert capsule of the Spot page and the station page (`lib/alerts.ts`); "Aller à la tuile" leads to this KPI's solo tile.

## Limits

- Mean wind only: the ensemble has no gusts, often 1.5 to 2 times stronger in the mountains.
- Which lifts close depends on each lift and its operator.

## Run and test

```bash
cd pipeline
uv run bluebird run --layer gold --kpi lift_wind_chance   # after bronze and silver
uv run pytest tests/gold/test_live_conditions.py tests/test_end_to_end.py
uv run bluebird demo                       # demo payload for the site
```

## Code map

| File | Role |
|---|---|
| `pipeline/src/bluebird_pipeline/gold/aggregator_lift_wind_chance.py` | The probability and the drivers |
| `pipeline/src/bluebird_pipeline/gold/_ensemble.py` | `member_window`, `member_table`, `share`, `quantile` |
| `pipeline/src/bluebird_pipeline/gold/_whiteout.py` | Ski hours (`SkiHours`, `day_or_slot`), white or sunny hour rules, clear-sky radiation |
| `config/kpis.yaml`, `config/tiles.yaml`, `config/layout.yaml` | KPI, tiles, order |
| `web/src/lib/kpiView.ts` | `liveView` (display, `driverNote`), `groupSkiAreas` |
| `web/src/lib/stationPage.ts` | `soloPanels`, `verdictOf` (fills `{note}`), `bandOf`, `effectStrength` |
| `web/src/tiles/solo/tileSoloScene.ts` | `sceneOf`: the sky and flakes band by band; `SoloCanvas` |
