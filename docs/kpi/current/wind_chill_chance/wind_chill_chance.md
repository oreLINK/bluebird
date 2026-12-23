# KPI `wind_chill_chance` — Wind chill

> ![Published](../../../features/badges/published.svg) &nbsp; Added **2026-10-07** · PR #7 · [All current KPIs](../../current.md)
>
> Froid ressenti · Wind chill · Sensación térmica

Coldest felt temperature at the summit during the time slot, because of the wind.

This page follows the data from the source to the screen. For the rules that apply to every KPI, see
[CONTEXT.md](../../../../CONTEXT.md); for the tile axes, [TILES.md](../../../../TILES.md).

## At a glance

| | |
|---|---|
| Kind | `live`, refreshed every 6 hours (00:00, 06:00, 12:00, 18:00 Paris), November to May |
| Category / filter | `comfort` (Comfort) → Cold |
| Periods | `day`, `morning`, `midday`, `afternoon`, today and tomorrow |
| Display | `value` of `wind_chill_c_p50` (°C), range `wind_chill_c_p10`–`wind_chill_c_p90`, tolerance 6; bands extreme risk (≤ -55), severe risk (≤ -48), very high risk (≤ -40), high risk (≤ -28), moderate risk (≤ -10), low risk |
| Sentence | `verdicts`, 4 bands |
| Ski area | `domain: min` (an area shows the value of its station with the lowest value) |
| Tiles | ranking `wind_chill` (`compact`); station page `station_wind_chill` (`solo`, `effect: cold`) |
| Home page | in the layout order (comfort), visibility priority 0.7, floor -15, strong -30, alert -28 |
| Certified | no |

## The data journey

### 0. Configuration

`config/kpis.yaml` (`wind_chill_chance`), aggregator `wind_chill_chance`. Params:

| Param | Value |
|---|---|
| `ski_start` | 09:00 |
| `ski_end` | 17:00 |
| `band` | summit |
| `chill_max_c` | -20 |

`config/tiles.yaml`: `wind_chill`, `station_wind_chill`; `config/layout.yaml`: the ranking tile in `default`, the solo tile in `station`.

### 1. Bronze and silver — the ensemble

No source of its own: the Open-Meteo ensemble (`open_meteo_ensemble`, `ecmwf_ifs025` 51 members + `icon_seamless` 40 members = 91 scenarios), read from silver `ensemble_hourly`, at the `summit` band (the summit elevation).

### 2. Gold — `gold/aggregator_wind_chill_chance.py`

The method, as the back of the tile says it (`method`, params filled in):

> For each of the 91 scenarios, near the summit, Bluebird computes the felt temperature hour by hour (wind chill index, combining temperature and wind) and keeps the coldest of the slot. The tile shows the median and the risk on Environment Canada's scale: low above −10 °C, moderate down to −27 °C, high down to −39 °C (frostbite in 10 to 30 minutes), very high down to −47 °C, severe down to −54 °C, extreme below. Reliability is high when 8 scenarios out of 10 fall within 6 °C of each other. For the whole day, the window runs from 09:00 to 17:00.

Results are built with `Aggregator.result()` (probability in [0, 1], confidence from the spread, metadata); only the periods not over at `generated_at` are computed (invariant 20). Drivers published with each station:

| Driver | Label | Unit |
|---|---|---|
| `wind_chill_c_p90` | Felt temperature – mild scenario | °C |
| `wind_chill_c_p50` | Coldest felt temperature (median) | °C |
| `wind_chill_c_p10` | Felt temperature – cold scenario | °C |
| `members` | Scenarios analysed |  |

### 3. Diamond

`DisplayerMassifDaily` publishes one ranking per period in `diamond/<massif>/latest.json` (schema 3), each entry with its probability, `reliability` and drivers.

### 4. On the site

- **Ranking tile** `wind_chill` (`compact`): the podium of the massif swiped by period (Wind chill); a tap opens the expanded ranking (every resort, a link to its station page; a ski area as one row, `groupSkiAreas`), "?" the explanation (`TileBack`).
- **Solo tile** `station_wind_chill` on the station page: the resort's value, the sentence of its band, the reliability dots; swiped through its periods; a tap opens the expanded tile (value, range or scenarios, reliability, rank).
- **Effect** `cold`: `cold`: a frameless window pane frosting over (`drawPane`, `growFern`, `tileSoloScene.ts`).

  | Band | Value | Sentence (fr) | Sentence (en) | Scene |
  |---|---|---|---|---|
  | 1 | ≤ −28 °C | Froid intense : couvrez chaque centimètre de peau. | Intense cold: cover every inch of skin. | a pane fully frozen, sparkling (the strongest: the coldest felt temperature) |
  | 2 | −28 to −15 °C | Ça pique : cagoule et masque conseillés. | Biting cold: balaclava and goggles advised. | ferns from every edge |
  | 3 | −15 to −5 °C | Frais : prévoyez une couche de plus. | Chilly: bring an extra layer. | fog and the first ferns in the corners |
  | 4 | > −5 °C | Ressenti doux pour skier. | Mild for skiing. | clear glass |

## Visuals

The solo tile (values forced band by band over the demo payload, Cauterets, 390 px):

| Band | Light | Dark |
|---|---|---|
| 1 | <img src="screenshots/solo-light-1.jpg" width="300" alt="Solo tile Wind chill, band 1, light mode"> | <img src="screenshots/solo-dark-1.jpg" width="300" alt="Same tile in dark mode"> |
| 2 | <img src="screenshots/solo-light-2.jpg" width="300" alt="Solo tile Wind chill, band 2, light mode"> | <img src="screenshots/solo-dark-2.jpg" width="300" alt="Same tile in dark mode"> |
| 3 | <img src="screenshots/solo-light-3.jpg" width="300" alt="Solo tile Wind chill, band 3, light mode"> | <img src="screenshots/solo-dark-3.jpg" width="300" alt="Same tile in dark mode"> |
| 4 | <img src="screenshots/solo-light-4.jpg" width="300" alt="Solo tile Wind chill, band 4, light mode"> | <img src="screenshots/solo-dark-4.jpg" width="300" alt="Same tile in dark mode"> |

| Ranking tile (light, fr) | Expanded solo tile (dark, fr, top band) |
|---|---|
| <img src="screenshots/ranking-light-fr.jpg" width="300" alt="Ranking tile Wind chill on the KPI view"> | <img src="screenshots/expanded-dark-fr.jpg" width="300" alt="Expanded solo tile Wind chill: the scene in the header, then the date, the description and the facts"> |

## Alerts

Family **Cold** of `alerts` in `config/layout.yaml` (README.md "Alerts"): warning (yellow) from −15 °C, danger (red) from −28 °C, on the whole-day period of the day chosen; low reliability lowers a danger to a warning. Shown in the alert capsule of the Spot page and the station page (`lib/alerts.ts`); "Aller à la tuile" leads to this KPI's solo tile.

## Limits

- The scale is Environment Canada's; the felt temperature uses the mean wind, without gusts.

## Run and test

```bash
cd pipeline
uv run bluebird run --layer gold --kpi wind_chill_chance   # after bronze and silver
uv run pytest tests/gold/test_live_conditions.py tests/test_end_to_end.py
uv run bluebird demo                       # demo payload for the site
```

## Code map

| File | Role |
|---|---|
| `pipeline/src/bluebird_pipeline/gold/aggregator_wind_chill_chance.py` | The probability and the drivers |
| `pipeline/src/bluebird_pipeline/gold/_ensemble.py` | `member_window`, `member_table`, `share`, `quantile` |
| `pipeline/src/bluebird_pipeline/gold/_whiteout.py` | Ski hours (`SkiHours`, `day_or_slot`), white or sunny hour rules, clear-sky radiation |
| `pipeline/src/bluebird_pipeline/gold/_conditions.py` | Wet bulb, wind chill, base temperature helpers |
| `config/kpis.yaml`, `config/tiles.yaml`, `config/layout.yaml` | KPI, tiles, order |
| `web/src/lib/kpiView.ts` | `liveView` (display, `driverNote`), `groupSkiAreas` |
| `web/src/lib/stationPage.ts` | `soloPanels`, `verdictOf` (fills `{note}`), `bandOf`, `effectStrength` |
| `web/src/tiles/solo/tileSoloScene.ts` | `sceneOf`: the sky and flakes band by band; `SoloCanvas` |
