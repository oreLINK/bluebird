# KPI `starry_night_chance` — Starry night

> ![Published](../../../features/badges/published.svg) &nbsp; Added **2026-10-07** · PR #7 · [All current KPIs](../../current.md)
>
> Nuit étoilée · Starry night · Noche estrellada

Probability of a clear, starry sky in the evening.

This page follows the data from the source to the screen. For the rules that apply to every KPI, see
[CONTEXT.md](../../../../CONTEXT.md); for the tile axes, [TILES.md](../../../../TILES.md).

## At a glance

| | |
|---|---|
| Kind | `live`, refreshed every 6 hours (00:00, 06:00, 12:00, 18:00 Paris), November to May |
| Category / filter | `sky` (Sky) → Sky show |
| Periods | `sunset`, `evening`, today and tomorrow |
| Display | `percent`; note driver `clear_hours_p50` (`{note}` of the verdicts) |
| Sentence | `verdicts`, 4 bands |
| Tiles | ranking `starry_night` (`compact`); station page `station_starry_night` (`solo`, `effect: milky_way`) |
| Home page | in the layout order (sky), visibility priority 0.4, floor 0.5, strong 0.9 |
| Certified | no |

## The data journey

### 0. Configuration

`config/kpis.yaml` (`starry_night_chance`), aggregator `starry_night_chance`. Params:

| Param | Value |
|---|---|
| `evening_start` | 18:00 |
| `evening_end` | 00:00 |
| `band` | summit |
| `cloud_max_pct` | 20 |
| `min_clear_hours` | 4 |

`config/tiles.yaml`: `starry_night`, `station_starry_night`; `config/layout.yaml`: the ranking tile in `default`, the solo tile in `station`.

### 1. Bronze and silver — the ensemble

No source of its own: the Open-Meteo ensemble (`open_meteo_ensemble`, `ecmwf_ifs025` 51 members + `icon_seamless` 40 members = 91 scenarios), read from silver `ensemble_hourly`, at the `summit` band (the summit elevation).

### 2. Gold — `gold/aggregator_starry_night_chance.py`

The method, as the back of the tile says it (`method`, params filled in):

> For each of the 91 scenarios, near the summit, Bluebird counts the evening hours with clouds covering at most 20 % of the sky. The night is starry from 4 clear hours; the probability is the share of scenarios giving it. For "tonight", the evening runs from 18:00 to 00:00.

Results are built with `Aggregator.result()` (probability in [0, 1], confidence from the spread, metadata); only the periods not over at `generated_at` are computed (invariant 20). Drivers published with each station:

| Driver | Label | Unit |
|---|---|---|
| `clear_hours_p50` | Clear hours (median) | h |
| `members` | Scenarios analysed |  |

### 3. Diamond

`DisplayerMassifDaily` publishes one ranking per period in `diamond/<massif>/latest.json` (schema 3), each entry with its probability, `reliability` and drivers.

### 4. On the site

- **Ranking tile** `starry_night` (`compact`): the podium of the massif swiped by period (Starry night); a tap opens the expanded ranking (every resort, a link to its station page; a ski area as one row, `groupSkiAreas`), "?" the explanation (`TileBack`).
- **Solo tile** `station_starry_night` on the station page: the resort's value, the sentence of its band with the KPI's number in it (`{note}` = `clear_hours_p50`, written by `driverNote`: rounded, with its unit, a real minus sign), the reliability dots; swiped through its periods; a tap opens the expanded tile (value, range or scenarios, reliability, rank).
- **Effect** `milky_way`: a night sky over the ridges (`milkyWayStage`, `tileSoloStageSky.ts`). A painted scene (TILES.md §2 "Painted scenes"): dark in both modes, its texts take the ink that reads on the pixels under them (`tileSoloInk.ts`, TILES.md §9).

  | Band | Value | Sentence (fr) | Sentence (en) | Scene |
  |---|---|---|---|---|
  | 1 | 0–24 % | Ciel couvert : à peine {note} de ciel clair. | Overcast: barely {note} of clear sky. | overcast, a few stars between the clouds |
  | 2 | 25–49 % | Quelques étoiles, {note} de ciel clair. | A few stars, {note} of clear sky. | clearings, more stars |
  | 3 | 50–74 % | Belle nuit étoilée, {note} de ciel clair. | A fine starry night, {note} of clear sky. | a starry sky |
  | 4 | 75–100 % | Ciel pur : {note} d’étoiles sur les sommets ! | Pure sky: {note} of stars over the peaks! | a pure sky with the Milky Way |

## Visuals

The solo tile (values forced band by band over the demo payload, Cauterets, 390 px):

| Band | Tile (same in both modes) |
|---|---|
| 1 | <img src="screenshots/solo-1.jpg" width="300" alt="Solo tile Starry night, band 1"> |
| 2 | <img src="screenshots/solo-2.jpg" width="300" alt="Solo tile Starry night, band 2"> |
| 3 | <img src="screenshots/solo-3.jpg" width="300" alt="Solo tile Starry night, band 3"> |
| 4 | <img src="screenshots/solo-4.jpg" width="300" alt="Solo tile Starry night, band 4"> |

| Ranking tile (light, fr) | Expanded solo tile (dark, fr, top band) |
|---|---|
| <img src="screenshots/ranking-light-fr.jpg" width="300" alt="Ranking tile Starry night on the KPI view"> | <img src="screenshots/expanded-dark-fr.jpg" width="300" alt="Expanded solo tile Starry night: the scene in the header, then the date, the description and the facts"> |

## Limits

- Total cloud cover: high thin clouds count like a low deck. The moon is not taken into account (a v2 idea: its phase, computed).

## Run and test

```bash
cd pipeline
uv run bluebird run --layer gold --kpi starry_night_chance   # after bronze and silver
uv run pytest tests/gold/test_live_conditions.py tests/test_end_to_end.py
uv run bluebird demo                       # demo payload for the site
```

## Code map

| File | Role |
|---|---|
| `pipeline/src/bluebird_pipeline/gold/aggregator_starry_night_chance.py` | The probability and the drivers |
| `pipeline/src/bluebird_pipeline/gold/_ensemble.py` | `member_window`, `member_table`, `share`, `quantile` |
| `config/kpis.yaml`, `config/tiles.yaml`, `config/layout.yaml` | KPI, tiles, order |
| `web/src/lib/kpiView.ts` | `liveView` (display, `driverNote`), `groupSkiAreas` |
| `web/src/lib/stationPage.ts` | `soloPanels`, `verdictOf` (fills `{note}`), `bandOf`, `effectStrength` |
| `web/src/tiles/solo/tileSoloStage*.ts` | The painted scene and its registry (`STAGES`) |
| `web/src/tiles/solo/tileSoloInk.ts` | The ink of the texts over the scene |
| `web/src/tiles/solo/tileSoloScene.ts` | `sceneOf`: the sky and flakes band by band; `SoloCanvas` |
