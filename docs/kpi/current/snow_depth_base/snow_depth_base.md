# KPI `snow_depth_base` — Snow at the bottom of the slopes

> ![Published](../../../features/badges/published.svg) &nbsp; Added **2026-12-17** · PR #21 · [All current KPIs](../../current.md)
>
> Neige en bas des pistes · Snow at the base · Nieve en la base

How deep the snow on the ground is in the morning at the lowest point of the
resort's slopes (`elevation.base` of the station, mean of north- and
south-facing slopes), today and tomorrow: can you ski back down to the car?
Bluebird **estimates** it from two sources: the snow depth observed for the
Météo-France avalanche bulletin (BRA) of the resort's massif, then the
snowfall and the melt that the ensemble forecast gives since that morning.
It mixes sources and adds a model, so it is **not certified** (no rosette).

Its twin [`snow_depth_summit`](../snow_depth_summit/snow_depth_summit.md)
gives the same at the top of the slopes, with the same aggregator. This page
describes both pipelines; the summit page lists only what differs.

This page follows the data from the source to the screen. For the rules that
apply to every KPI, see [CONTEXT.md](../../../../CONTEXT.md); for the tile axes,
[TILES.md](../../../../TILES.md). The avalanche bulletin source itself (key,
schedule, request) is described in
[`avalanche_risk`](../avalanche_risk/avalanche_risk.md).

## At a glance

| | |
|---|---|
| Kind | `live`, refreshed every 6 hours (00:00, 06:00, 12:00, 18:00 Paris), November to May |
| Category / filter | Snow (Neige) → group On the ground (Au sol) |
| Periods | `day` only, the seven days of the horizon (reliability capped far ahead: medium from J+2, low from J+4): the depth on the morning of the ski day (06:00 local) |
| Display | `value`: median depth in cm (`depth_cm_p50`), likely range p10–p90, tolerance 15 cm |
| Tiles | `snow_depth_base` (format `compact`, icon `mountain`, a podium swiped from today to tomorrow); `station_snow_depth_base` (station page, `solo`, `effect: stake`, `chart: columns`) |
| Home page | priority 0.6, shown from 30 cm, full strength at 100 cm, no alert |
| Sources | Météo-France API *DonneesPubliquesBRA* (snow depth, same answer as the avalanche danger) + Open-Meteo ensemble (ECMWF IFS ENS, DWD ICON-EPS: snowfall, temperature) |
| Certified | no |

## The data journey

```mermaid
flowchart LR
  subgraph CI["refresh.yml (every 6 h)"]
    B1["bronze<br>ExtractorMeteofranceBra<br>10 × GET /massif/BRA"] -->|raw XML| S1
    S1["silver<br>TransformerMeteofranceBra<br>avalanche_bulletin + snow_cover"] -->|massif × morning × elevation × side| G
    B2["bronze<br>Open-Meteo ensemble"] --> S2["silver<br>ensemble_hourly"]
    S2 -->|member × hour| G
    G["gold<br>AggregatorSnowDepth<br>level: base | summit"] --> D
    D["diamond<br>massif payload + status"] --> P[publish → gh-pages]
  end
  P --> W["site<br>kpiView (value) → TileCompact (TileRanking), TileRankingExpanded<br>TileSolo, TileSoloExpanded"]
```

### 0. Configuration (hand-written)

| File | What it holds for this KPI |
|---|---|
| `config/stations/pyrenees.yaml` | `avalanche_massif` (the bulletin used), `elevation.base` (the level of this KPI). |
| `config/kpis.yaml` | KPI `snow_depth_base`: name, description, `method` (`{snowfall_factor}`, `{snow_max_c}`, `{melt_cm_per_degree_day}`, `{melt_south_extra_cm}`, `{round_cm}` filled in), params (`level: base`, `band: mid`, `enough_cm: 40`), `display: value`, `verdicts` (≤ 20, 50, 100, 200 cm, above), `visibility`, drivers. |
| `config/tiles.yaml`, `config/layout.yaml`, `config/filters.yaml` | The ranking tile after *Snow cannons*, then the summit one; the solo tiles after *Snowfall* on the station page; group `on-the-ground` of the Snow filter. |

### 1. Bronze — nothing new

The avalanche bulletin extractor already fetches the whole BRA XML of every
massif (see [`avalanche_risk`](../avalanche_risk/avalanche_risk.md)); the
ensemble extractor already fetches snowfall and temperature at the mid and
summit bands. These KPIs add **no request**.

### 2. Silver — the snow cover of the bulletin

`TransformerMeteofranceBra` writes a second dataset from the same batch
(`extra_datasets` and `transform_extra()` of `silver/base.py`, written by
`run_silver`): `snow_cover` (`silver/_snow_cover.py`).

`parse_snow_cover` reads every `ENNEIGEMENT` element of the bulletin (the
current one and the seven-day history of `ENNEIGEMENTS`):

| Column | From | Note |
|---|---|---|
| `massif_number` | `ID` of the bulletin | |
| `day` | `DATE` | the snow cover **on the morning of that day** (checked against the 2025/26 archive: the weather of day D moves it to D+1) |
| `elevation_m`, `aspect` | `NIVEAU ALTI`, `N` / `S` | 1500, 2000, 2500 m × north, south |
| `depth_cm` | the value of `N` / `S` | empty values (often the oldest mornings) are skipped, never read as 0 |
| `limit_m` | `LimiteNord` / `LimiteSud` | the snow limit of that side; `0` = none given |
| `issued_at` | `DATEBULLETIN` (UTC) | when several bulletins give the same morning, the latest wins |

### 3. Gold — one value per resort and period

`gold/aggregator_snow_depth.py` (`AggregatorSnowDepth`, `empty_ok`), with
`level: base`:

1. **Anchor**: the latest morning ≤ the ski day of the resort's massif, at
   most `max_anchor_age_days` (7) old, so one morning bulletin carries the seven days of the horizon; none → no row (out of season, or a
   resort without `avalanche_massif`).
2. **Elevation**: `depth_at` brings each side's three values to the base of
   the resort: linear between 1500, 2000 and 2500 m, the 2500 m value
   above, and below 1500 m linear down to 0 at the snow limit (or the
   1500 m value when the limit is not lower).
3. **Since that morning**: for each ensemble member at `band` (`mid`: the
   ensemble has no base band), over (anchor morning 06:00, period morning
   06:00], the temperature is brought to the base with `lapse_c_per_km`
   (6.5 °C/km); snowfall `sf` counts only the hours at `snow_max_c` (1 °C)
   or colder there (rain at the base adds nothing), and the degree-days
   above 0 °C give the melt.
4. **Depth** per member and side:
   `max(0, anchor + snowfall_factor × sf − (melt + south extra) × degree-days)`,
   with `snowfall_factor` 1.4, `melt_cm_per_degree_day` 0.7,
   `melt_south_extra_cm` 0.4 (south only).
5. **Result**: drivers `depth_cm_p10` / `p50` / `p90` (mean of both sides,
   rounded to `round_cm` = 5 cm), `north_cm`, `south_cm` (medians),
   `bulletin_cm` and `bulletin_day` (the anchor), `elevation_m`, `members`.
   Probability = share of members with at least `enough_cm` (40 cm). On the
   bulletin's own morning nothing is added: no members, reliability
   **high**; otherwise the reliability is the spread of the members
   (`tolerance` 15 cm).

**Calibration** (season 2025/26, public BRA archive on data.gouv.fr, 9
massifs, archived short-range forecasts): starting from one morning's
bulletin and predicting the next ones, mean absolute error at the
bulletin's elevations:

| Case | Bulletin alone | Mix |
|---|---|---|
| Today, all days | 5.5 cm | 4.9 cm |
| Today, days where the depth changed | 10.3 cm | 7.4 cm |
| Today, big snowfalls | 18.8 cm | 12.8 cm |
| Tomorrow, all days | 9.7 cm | 7.5 cm |
| Tomorrow, days where the depth changed | 13.9 cm | 9.4 cm |
| Tomorrow, big snowfalls | 26.7 cm | 17.0 cm |

Settling of the snowpack came out near zero and the ICON snow depth added
nothing, so neither is used. Live forecasts are less accurate than the
archived short-range ones, and bases below 1500 m (Guzet 1100 m, Le
Mourtis 1380 m, Ax, Barèges 1400 m) are extrapolated: expect larger
errors there. Refit the coefficients after each season against the
archive.

### 4. Diamond and publication

As every live KPI: one entry per period in `diamond/<massif>/latest.json`,
ranked by `depth_cm_p50`. `kpi_source_ids` reads the aggregator's datasets
(`snow_cover`, `ensemble_hourly`) and finds both sources through
`Transformer.datasets()`, so the explanation ("?") cites Open-Meteo and Météo-France.

### 5. On the site

- **Ranking tile** (`compact`): the podium of the resorts with the most
  snow at the base (the leader "70 cm" large, then the second and the
  third), swiped from today to tomorrow; a tap opens the expanded tile:
  the leader with its sentence ("Bonne base pour skier."), then every
  resort of the chosen place.
- **Station page** (`solo`): the value, its sentence (≤ 20 cm "Neige rare :
  les cailloux affleurent.", ≤ 50 "Sous-couche fine : restez sur les
  pistes.", ≤ 100 "Bonne base pour skier.", ≤ 200 "Bel enneigement
  partout.", above "Enneigement exceptionnel."), over the `stake` effect: a
  red and white snow stake without graduation on the right of the tile
  (left of the share button),
  buried by the depth shown (the value's place between the verdict bounds,
  `Band.at`: whole at 0 cm, only its tip from 200 cm). The snow has a lit
  crust, grain, wind ripples, a scour at the foot of the stake and its
  shadow; spindrift slides over it, glints twinkle, a few flakes fall;
  rocks and dry grass show through a thin cover (`tiles/solo/tileSoloStake.ts`,
  `--solo-stake-*`, `--solo-drift-*` tokens; paused off screen, a still
  frame with reduced motion).
- **Expanded tile**: the stake in large under the value and its sentence
  (swiped day by day like the tile), the date, the description, then the
  median, the likely range ("Fourchette", p10–p90), reliability and rank.
  Its chart (`columns`, one per day) is not shown for now.
- **Explanation** ("?" of the expanded tiles): description, method with the
  fitted coefficients, reliability, sources (Open-Meteo and Météo-France).

## What the visitor sees during a day

| Refresh | Today | Tomorrow |
|---|---|---|
| 00:00, 06:00, 12:00 | Yesterday's morning depth (bulletin issued yesterday at 16:00) + one day of forecast snow and melt | the same anchor + two days |
| 18:00 | Today's morning depth from the bulletin issued at 16:00, as is (reliability high) | that anchor + one day |
| Any refresh, J+2 to J+6 | — | the same anchor + the forecast snow and melt up to that morning (at most medium reliability from J+2, low from J+4) |
| Out of season | No tile, status OK | No tile |

## Visuals

Screenshots at 390 px (demo data: deeper on the Atlantic side and on north
slopes).

### Tiles that can show this KPI, by size

✅ used today (`config/tiles.yaml`) · ☑️ possible: change `format` of the
tile. **None is excluded**: a `value` display renders in every format
(checked with temporary `full` and `banner` tiles).

**Large — 362 px high**

| ☑️ `full` — image fills the card | ☑️ `banner` — image band on top |
|---|---|
| <img src="screenshots/format-full.jpg" width="260" alt="Full tile: Neige en bas des pistes over a snowy photo, the leader 70 cm Cauterets, then two glass rows"> | <img src="screenshots/format-banner.jpg" width="260" alt="Banner tile: the title and the leader 70 cm Cauterets on the photo band, two rows below"> |
| `visual: photo` or `scene` | same size as `full` |

**Half — 172 px high** (the height of a solo tile)

| ✅ `compact` — no image (fr, light) | ✅ `compact` (en, dark) |
|---|---|
| <img src="screenshots/format-compact.jpg" width="260" alt="Compact tile: title, Auj. badge, the leader 70 cm Cauterets, then Luz Ardiden and Saint-Lary"> | <img src="screenshots/front-dark-en.jpg" width="260" alt="Compact tile in English, dark mode"> |

**Station page — `solo`**

| ✅ `solo` (fr, dark) | ✅ `solo` (es, light) | ✅ expanded tile (es, light) |
|---|---|---|
| <img src="screenshots/station-solo-dark-fr.jpg" width="220" alt="Solo tile of Cauterets: Neige en bas des pistes, 70 cm, the snow stake half buried, the share button in the bottom right corner"> | <img src="screenshots/station-solo-light-es.jpg" width="220" alt="Solo tile in Spanish, light mode, with its snow stake"> | <img src="screenshots/station-zoom-light-es.jpg" width="200" alt="Expanded tile in Spanish, light mode: the stake in large under Nieve en la base, 70 cm and its sentence; below the Hoy badge and the date, the description, Valor mediano, Horquilla, Fiabilidad and Puesto"> |

| ✅ Station page, top (es, light) |
|---|
| <img src="screenshots/station-page-light-es.jpg" width="260" alt="Top of the Cauterets station page in Spanish, light mode: the photo, the flag, the name, then the line Pirineos, ↓ 1850 m, ↑ 2415 m, and the solo tile Nieve en la base, 70 cm, below"> |
| The hero of the station page: the resort's massif first on the line of the elevations, then its base and summit; the tile is moved up under the hero for the picture |

| ✅ Share image (Publication 4:5, fr, dark) |
|---|
| <img src="screenshots/share-post-dark-fr.jpg" width="260" alt="Share image: the snow stake scene fading into the page behind the Bluebird logo, Cauterets and Pyrénées, then Neige en bas des pistes, 70 cm, Bonne base pour skier., the date badge and high reliability, the site address and the sources"> |
| Made by the share button of the solo tile (`tiles/solo/tileSoloShareRender.ts`): the stake scene drawn still at the tile's proportions, then the value, its sentence, the exact date and the reliability |

### Expanded tile and explanation

| Expanded tile, a tap (fr, dark) | Explanation "?" (fr, dark) |
|---|---|
| <img src="screenshots/expanded-dark-fr.jpg" width="240" alt="Expanded tile: the photo, Pyrénées, Neige en bas des pistes, Auj., 70 cm Cauterets and its sentence, then the date and the full ranking with bars and value pills"> | <img src="screenshots/back-dark-fr.jpg" width="240" alt="Explanation: description, time window, studied period, method with the coefficients, reliability"> |

## Failures and edge cases

| Situation | Result |
|---|---|
| BRA key missing or expired | No `snow_cover` table: the KPI fails and keeps its last rows for periods still to come (stale badge). |
| Bulletins stop (no new morning for more than 3 days) | No value: an old anchor is never stretched. |
| Ensemble missing | The gold step fails for this KPI (required dataset); previous values kept as stale. |
| Out of season (no bulletin) | No rows, status `ok` (`empty_ok`). |
| Resort without `avalanche_massif` (Spain, Andorra) | No value for it. |
| A member misses an hour | Dropped from the reduction (`member_table`). |
| Rain at the base | Hours warmer than `snow_max_c` add no snow; they still melt it. |
| Bulletin anchor of today (18:00 refresh) | The bulletin value as is, no scenarios, reliability high. |

## Run and test

```bash
cd pipeline
uv run pytest tests/silver/test_transformer_meteofrance_bra.py \
  tests/bronze/test_extractor_meteofrance_bra.py tests/gold/test_snow_depth.py
export METEOFRANCE_BRA_API_KEY=…          # real call, local only
uv run bluebird run --source meteofrance_bra --source open_meteo_ensemble \
  --kpi snow_depth_base --kpi snow_depth_summit
uv run bluebird demo                      # synthetic snow cover (demo.py), no key needed
```

## Limits

- An estimate for the slopes of the massif at the resort's base, not the
  resort's own snow report (groomed pistes, snowmaking and wind-blown areas
  differ).
- The bulletin gives two sides only (north, south) and three elevations.
- The coefficients come from one season; snow density varies a lot
  (cold powder, wet snow), so big snowfalls carry the largest errors.

## Code map

| Layer | File |
|---|---|
| Config models | `pipeline/src/bluebird_pipeline/config.py` (`Station.avalanche_massif`, `Elevation`) |
| Silver | `silver/base.py` (`extra_datasets`, `transform_extra`, `datasets`), `silver/transformer_meteofrance_bra.py` (`parse_snow_cover`), `silver/_snow_cover.py`, `runner.py` (`run_silver`) |
| Gold | `gold/aggregator_snow_depth.py` (`SnowDepthParams.level`, `depth_at`), `gold/_ensemble.py` (`member_table`) |
| Sources in the explanation | `diamond/_payload.py` (`kpi_source_ids`), `checks.py` |
| Demo | `demo.py` (`demo_snow_cover`) |
| Site | `web/src/lib/kpiView.ts`, `web/src/lib/stationPage.ts`, `web/src/lib/zoomChart.ts`, `web/src/tiles/ranking/TileCompact.svelte`, `TileRanking.svelte`, `TileRankingExpanded.svelte`, `TileSolo.svelte`, `TileSoloEffect.svelte`, `tileSoloScene.ts` (`sceneOf`: `stake`), `tileSoloStake.ts` (the stake and the snow), `TileSoloExpanded.svelte`, `charts/ChartValue.svelte` (not shown for now), `TileSoloShare.svelte` and `tileSoloShareRender.ts` (share image), `web/src/lib/shareImage.ts` |
| Tests | `pipeline/tests/silver/test_transformer_meteofrance_bra.py`, `tests/bronze/test_extractor_meteofrance_bra.py` (silver step writes both datasets), `tests/gold/test_snow_depth.py`, `tests/diamond/test_kpi_sources.py` |
