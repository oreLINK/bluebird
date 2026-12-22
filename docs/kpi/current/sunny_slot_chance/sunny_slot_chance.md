# KPI `sunny_slot_chance` — Full sun

> ![Published](../../../features/badges/published.svg) &nbsp; Added **2026-10-07** · PR #7 · [All current KPIs](../../current.md)
>
> Grand soleil · Full sun · Pleno sol

Hours of sunshine during the time slot, at mid-mountain.

This page follows the data from the source to the screen. For the rules that apply to every KPI, see
[CONTEXT.md](../../../../CONTEXT.md); for the tile axes, [TILES.md](../../../../TILES.md).

## At a glance

| | |
|---|---|
| Kind | `live`, refreshed every 6 hours (00:00, 06:00, 12:00, 18:00 Paris), November to May |
| Category / filter | `sky` (Sky) → Sun |
| Periods | `day`, `morning`, `midday`, `afternoon`, today and tomorrow |
| Display | `value` of `sunny_hours_p50` (h), range `sunny_hours_p10`–`sunny_hours_p90`, tolerance 2 |
| Sentence | `verdicts`, 4 bands, picked by `sunny_pct_p50` |
| Tiles | ranking `sunny_slot` (`compact`); station page `station_sun` (`solo`, `effect: sun`) |
| Home page | in the layout order (sky), visibility priority 0.75, floor 0.5, strong 0.9 |
| Certified | no |

## The data journey

### 0. Configuration

`config/kpis.yaml` (`sunny_slot_chance`), aggregator `sunny_slot_chance`. Params:

| Param | Value |
|---|---|
| `ski_start` | 09:00 |
| `ski_end` | 17:00 |
| `band` | mid |
| `cloud_max_pct` | 30 |
| `clear_sky_index_min` | 0.6 |
| `sunny_share_min_pct` | 75 |

`config/tiles.yaml`: `sunny_slot`, `station_sun`; `config/layout.yaml`: the ranking tile in `default`, the solo tile in `station`.

### 1. Bronze and silver — the ensemble

No source of its own: the Open-Meteo ensemble (`open_meteo_ensemble`, `ecmwf_ifs025` 51 members + `icon_seamless` 40 members = 91 scenarios), read from silver `ensemble_hourly`, at the `mid` band (mid-mountain, between base and summit).

### 2. Gold — `gold/aggregator_sunny_slot_chance.py`

The method, as the back of the tile says it (`method`, params filled in):

> For each of the 91 scenarios, at mid-mountain, an hour is sunny when clouds cover at most 30 % of the sky and sunlight reaches 0.6 times a clear sky's; hours before sunrise or after sunset do not count. The tile shows the median number of sunny hours in the slot. Reliability is high when 8 scenarios out of 10 fall within 2 hours of each other. For the whole day, the window runs from 09:00 to 17:00.

Results are built with `Aggregator.result()` (probability in [0, 1], confidence from the spread, metadata); only the periods not over at `generated_at` are computed (invariant 20). Drivers published with each station:

| Driver | Label | Unit |
|---|---|---|
| `sunny_hours_p10` | Sunny hours – low scenario | h |
| `sunny_hours_p50` | Sunny hours (median) | h |
| `sunny_hours_p90` | Sunny hours – high scenario | h |
| `sunny_pct_p50` | Sunny share (median) | % |
| `members` | Scenarios analysed |  |

### 3. Diamond

`DisplayerMassifDaily` publishes one ranking per period in `diamond/<massif>/latest.json` (schema 3), each entry with its probability, `reliability` and drivers.

### 4. On the site

- **Ranking tile** `sunny_slot` (`compact`): the podium of the massif swiped by period (Full sun); a tap opens the expanded ranking (every resort, a link to its station page; a ski area as one row, `groupSkiAreas`), "?" the explanation (`TileBack`).
- **Solo tile** `station_sun` on the station page: the resort's value, the sentence of its band, the reliability dots; swiped through its periods; a tap opens the expanded tile (value, range or scenarios, reliability, rank).
- **Effect** `sun`: `sun`: a painted sky, grey to deep blue, sun, beams and lens flare (`tileSoloScene.ts`; light in light mode, deep in dark mode).

  | Band | Value | Sentence (fr) | Sentence (en) | Scene |
  |---|---|---|---|---|
  | 1 | ≤ 0 % (`sunny_pct_p50`) | Pas de soleil attendu. | No sunshine expected. | a gloomy grey deck |
  | 2 | 0–35 % (`sunny_pct_p50`) | Quelques éclaircies. | A few sunny spells. | the sun piercing big cumulus |
  | 3 | 35–70 % (`sunny_pct_p50`) | Du soleil une bonne partie du temps. | Sunshine for a good part of the time. | sunny spells between white clouds |
  | 4 | > 70 % (`sunny_pct_p50`) | Grand soleil presque tout du long. | Bright sunshine almost throughout. | full sun, corona and spikes |

## Visuals

The solo tile (values forced band by band over the demo payload, Cauterets, 390 px):

| Band | Light | Dark |
|---|---|---|
| 1 | <img src="screenshots/solo-light-1.jpg" width="300" alt="Solo tile Full sun, band 1, light mode"> | <img src="screenshots/solo-dark-1.jpg" width="300" alt="Same tile in dark mode"> |
| 2 | <img src="screenshots/solo-light-2.jpg" width="300" alt="Solo tile Full sun, band 2, light mode"> | <img src="screenshots/solo-dark-2.jpg" width="300" alt="Same tile in dark mode"> |
| 3 | <img src="screenshots/solo-light-3.jpg" width="300" alt="Solo tile Full sun, band 3, light mode"> | <img src="screenshots/solo-dark-3.jpg" width="300" alt="Same tile in dark mode"> |
| 4 | <img src="screenshots/solo-light-4.jpg" width="300" alt="Solo tile Full sun, band 4, light mode"> | <img src="screenshots/solo-dark-4.jpg" width="300" alt="Same tile in dark mode"> |

| Ranking tile (light, fr) | Expanded solo tile (dark, fr, top band) |
|---|---|
| <img src="screenshots/ranking-light-fr.jpg" width="300" alt="Ranking tile Full sun on the KPI view"> | <img src="screenshots/expanded-dark-fr.jpg" width="300" alt="Expanded solo tile Full sun: the scene in the header, then the date, the description and the facts"> |

## Limits

- Hours before sunrise and after sunset do not count; the value is hours, the sentence and the sky follow the sunny share of the slot (`verdict_driver: sunny_pct_p50`).

## Run and test

```bash
cd pipeline
uv run bluebird run --layer gold --kpi sunny_slot_chance   # after bronze and silver
uv run pytest tests/gold/test_live_conditions.py tests/test_end_to_end.py
uv run bluebird demo                       # demo payload for the site
```

## Code map

| File | Role |
|---|---|
| `pipeline/src/bluebird_pipeline/gold/aggregator_sunny_slot_chance.py` | The probability and the drivers |
| `pipeline/src/bluebird_pipeline/gold/_ensemble.py` | `member_window`, `member_table`, `share`, `quantile` |
| `pipeline/src/bluebird_pipeline/gold/_whiteout.py` | Ski hours (`SkiHours`, `day_or_slot`), white or sunny hour rules, clear-sky radiation |
| `config/kpis.yaml`, `config/tiles.yaml`, `config/layout.yaml` | KPI, tiles, order |
| `web/src/lib/kpiView.ts` | `liveView` (display, `driverNote`), `groupSkiAreas` |
| `web/src/lib/stationPage.ts` | `soloPanels`, `verdictOf` (fills `{note}`), `bandOf`, `effectStrength` |
| `web/src/tiles/solo/tileSoloScene.ts` | `sceneOf`: the sky and flakes band by band; `SoloCanvas` |
