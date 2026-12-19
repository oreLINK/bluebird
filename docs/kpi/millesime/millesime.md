# KPI `millesime` — Millésime, the rating of the day

> Millésime · Vintage · Añada

A rating of the ski day of each resort **out of 10**, like a wine, for
today and tomorrow (whole day), so a visitor can pick a resort at a glance.
It is not a new forecast: it combines the results of other live KPIs (snow
on the ground, snow quality, sky, wind, comfort, avalanche danger) into one
number, then names it with a cru, from *piquette* to *grand cru*. It is
pinned first on the home page, before the bluebird day.

This page follows the data from the source to the screen. For the rules that
apply to every KPI, see [CONTEXT.md](../../../CONTEXT.md); for the tile axes,
[TILES.md](../../../TILES.md). Its inputs have their own pages where they
exist ([`snow_depth_base`](../snow_depth_base/snow_depth_base.md),
[`snow_depth_summit`](../snow_depth_summit/snow_depth_summit.md),
[`avalanche_risk`](../avalanche_risk/avalanche_risk.md)).

## At a glance

| | |
|---|---|
| Kind | `live`, refreshed every 6 hours (00:00, 06:00, 12:00, 18:00 Paris), November to May |
| Category / filter | none for now: shown on the home page only (pinned first) |
| Periods | `day` only (today, tomorrow) |
| Display | `value`: `rating` out of 10, one decimal (`value: {unit: /10, decimals: 1, max: 10}`), likely range `rating_low`–`rating_high`, `bands` = the five crus |
| Tiles | `millesime` (format `full`, `visual: photo`, icon `glass`) |
| Home page | pinned first (`home.pinned`), then the bluebird day; visibility priority 1.0, floor 5, strong 8.5 |
| Sources | those of its inputs: Open-Meteo ensemble (ECMWF IFS ENS, DWD ICON-EPS) and the Météo-France avalanche bulletin (snow depth, danger level) |
| Certified | no |

## The data journey

```mermaid
flowchart LR
  S1["silver<br>ensemble_hourly"] --> G
  S2["silver<br>snow_cover"] --> G
  S3["silver<br>avalanche_bulletin (optional)"] --> G
  subgraph G["gold · AggregatorMillesime"]
    I["input aggregators<br>(their own params)"] --> R["rate_day<br>pillars → caps"]
  end
  G --> D["diamond<br>kpis.millesime"] --> W["site<br>tile Millésime"]
```

### 0. Configuration (hand-written)

`config/kpis.yaml`, entry `millesime`: name, description, `method` (every
weight, threshold and cap is a `{param}`, so the explanation always matches
the maths), `params`, `display`, `verdicts` (one sentence per cru), drivers.
Param `inputs` maps each role to a KPI id; its defaults
(`MillesimeInputs`) are the ids below, so the YAML does not repeat them.

| Role | KPI | Read |
|---|---|---|
| `depth_base`, `depth_summit` | `snow_depth_base`, `snow_depth_summit` | `depth_cm_p10/p50/p90` |
| `powder`, `spring`, `hard`, `heavy` | `onpiste_powder_chance`, `spring_snow_chance`, `hard_snow_chance`, `heavy_snow_chance` | probability, confidence |
| `sun` | `sunny_slot_chance` | `sunny_pct_p50`, `sunny_hours_p10/p50/p90`, confidence |
| `whiteout` | `whiteout_chance` | probability |
| `lift_wind` | `lift_wind_chance` | probability |
| `wind_chill`, `mild` | `wind_chill_chance`, `mild_day_chance` | probability |
| `avalanche` (optional) | `avalanche_risk` | `level` |

`bluebird validate` checks that every input is an enabled live KPI computed
for `day` (`AggregatorMillesime.config_errors`, through the
`Aggregator.config_errors` hook of `checks.py`).

### 1. Gold — why it recomputes its inputs

The refresh runs one gold job per KPI, in parallel (`refresh.yml`): the
Millésime job cannot wait for the other KPIs' gold files. So, in
`aggregate`, it builds the aggregators of its inputs from their own
`kpis.yaml` entries and, for each station and period, calls their
`compute` on the same silver tables (every gold job downloads every silver
dataset). The values are therefore exactly those published by the input
KPIs in the same refresh (the demo end-to-end test checks it). Its
`required_datasets` are those of its inputs (`ensemble_hourly`,
`snow_cover`), `avalanche_bulletin` is optional: they set the sources on the
back of the tile.

### 2. The maths

Five pillars, each from 0 to 1 (`rate_day`):

| Pillar | Weight | Formula |
|---|---|---|
| Snow cover | `weight_snow_cover` 30 % | `base_share_pct` 40 % × f(base) + 60 % × f(summit); f: 0 cm → 0, `depth_mid_cm` 50 cm → `depth_mid_pct` 60 %, `depth_full_cm` 100 cm and more → 1, linear between |
| Snow quality | `weight_snow_quality` 25 % | 0.5 + 0.5 × (max(powder, spring) − max(hard, heavy)), clamped to 0..1 |
| Sky | `weight_sky` 20 % | `sun_share_pct` 70 % × sunny share + 30 % × (1 − white day) |
| Wind | `weight_wind` 15 % | 1 − lifts in the wind |
| Comfort | `weight_comfort` 10 % | mean of (1 − wind chill) and mild day |

**Rating = weighted sum / 10** (weights in %, validated to add up to 100),
then the lowest cap that applies:

| Condition | Cap | Params |
|---|---|---|
| Base under 20 cm **and** summit under 30 cm | 2 | `thin_base_cm`, `thin_summit_cm`, `thin_cap` |
| Avalanche danger 5 | 3 | `avalanche_5_cap` |
| Lifts in the wind ≥ 70 % | 4 | `lift_wind_min_pct`, `lift_wind_cap` |
| White day ≥ 70 % | 5 | `whiteout_min_pct`, `whiteout_cap` |
| Avalanche danger 4 | 7 | `avalanche_4_cap` |

Road chains do not count: they are about getting there, not skiing.

**Worked example** (`test_the_worked_example_is_a_premier_cru`): 60 cm at
the base and 180 cm at the top (snow cover 0.4 × 0.68 + 0.6 × 1 = 0.872),
powder 70 % and hard snow 10 % (quality 0.8), sun all day and a white day
at 50 % (sky 0.85), lifts in the wind 10 % (wind 0.9), wind chill 80 % and
mild day 100 % (comfort 0.6): (26.16 + 20 + 17 + 13.5 + 6) / 10 = **8.3,
premier cru**, no cap.

**Range.** `rating_low` / `rating_high` rate the same day with the p10 and
p90 snow depths and sunny hours (the sunny share scaled by the hours); the
probabilities have no scenarios and stay as they are.

**Reliability.** The lowest confidence of the two snow depths, of the snow
quality KPI that decides the pillar (the most likely of the four) and of
the sunny hours (passed to `result()`, not derived from the range).

**Probability.** `rating / 10` (invariant 6: every KPI has a probability in
0..1); the ranking follows `rating`.

### 3. Drivers

| Driver | Shown as |
|---|---|
| `rating` | Note du jour (display driver) |
| `rating_low`, `rating_high` | scénario bas / haut |
| `rating_before_cap`, `cap_value` | note avant plafond, note plafonnée à (only when a cap lowers the rating) |
| `snow_cover_score`, `snow_quality_score`, `sky_score`, `wind_score`, `comfort_score` | the pillars, out of 10 |
| `cap` | id of the cap (`thin_snow`, `avalanche`, `lift_wind`, `whiteout`), not shown |
| `depth_base_cm`, `depth_summit_cm`, `sunny_pct`, `avalanche_level`, `members` | inputs echoed for checks; `members` shown |

### 4. On the site

A `value` display: the tile shows the rating ("7,7 /10") and, on `full` and
`banner` tiles, the leader's cru under it (the band of `display.bands`,
`.tier` in `TileRanking.svelte`; left out on `compact`, whose height is
fixed). Each band has a medal `tone` (`DisplayBand.tone`, generic: any
`value` KPI may use it): on the image the leader's value is drawn in the
metal of its cru (`--band-metal`, a gradient text) and the cru's name sits
on a medal pill (`--band-medal*`); the second and third rows of the podium
stay white. In the expanded ranking each value pill takes the chip of its
cru (`--band-chip*`, `BadgeValue` `band`) and the cru's name is not
repeated (`TileRankingRow` drops the note when a tone is set); the
expanded header shows the value in its metal and the cru's sentence
(`verdicts`). Tokens and recipe: TILES.md §9 "Medal tones".

| Rating | Band (fr / en / es) | Tone | Sentence (fr) |
|---|---|---|---|
| ≤ 2.9 | piquette / plonk / peleón | `wine` (burgundy) | Piquette : mieux vaut attendre. |
| ≤ 4.9 | petit cru / table wine / joven | `neutral` (the usual pill) | Petit cru : skiable, sans plus. |
| ≤ 6.9 | bon cru / fine vintage / crianza | `bronze` | Bon cru : une bonne journée, avec un bémol. |
| ≤ 8.4 | premier cru / premier cru / reserva | `silver` | Premier cru : tout est réuni. |
| above | grand cru / grand cru / gran reserva | `gold` | Grand cru : une journée à ne pas manquer. |

## Visuals

Screenshots at 390 px, demo data (the 06:00 refresh of 15 January 2027).
The demo rates every resort a premier cru; for the `full` fronts and the
ranking below, the ratings of the preview were spread from 9.1 to 1.5 to
show every tone.

### Tiles that can show this KPI, by size

✅ used today · ☑️ possible: change `format` of the tile (checked with
temporary tiles).

| ✅ `full` (fr, light) | ☑️ `banner` (fr, light) |
|---|---|
| <img src="screenshots/format-full.jpg" width="260" alt="Full tile Millésime over a valley photo: 9,1 /10 in gold with a gold GRAND CRU medal under it, Porté and its dots, then Ax 3 Domaines 8,6/10 and Saint-Lary 8/10"> | <img src="screenshots/format-banner.jpg" width="260" alt="Banner tile: the title and the leader 7,7 /10 premier cru on the photo band, two rows below"> |

| ☑️ `compact` (fr, light): no cru on the front | ✅ `full` (en, dark) | ✅ `full` (es, light) |
|---|---|---|
| <img src="screenshots/format-compact.jpg" width="240" alt="Compact tile: Millésime, 7,7 /10 Porté, then two rows"> | <img src="screenshots/front-dark-en.jpg" width="200" alt="Full tile in English, dark mode: Vintage, 9.1 /10 in gold, GRAND CRU medal"> | <img src="screenshots/front-light-es.jpg" width="200" alt="Full tile in Spanish, light mode: Añada, 9,1 /10 in gold, GRAN RESERVA medal"> |

### Expanded tile and explanation

| Expanded tile, a tap (fr, light) | Explanation "?" (fr, light) |
|---|---|
| <img src="screenshots/expanded-light-fr.jpg" width="240" alt="Expanded tile: the photo, Millésime, 7,7 /10 Porté and the sentence Premier cru : tout est réuni., then the start of the full ranking"> | <img src="screenshots/back-light-fr.jpg" width="240" alt="Explanation: description, time window, studied period, then the method with the weights and caps"> |

| Full ranking, pills in the cru's tint (fr, light) | Full ranking (es, dark) |
|---|---|
| <img src="screenshots/ranking-light-fr.jpg" width="240" alt="Full ranking: 9,1/10 and 8,6/10 on gold chips, 8/10 and 7,2/10 on silver, 6,5/10 and 5,1/10 on bronze, no cru name"> | <img src="screenshots/ranking-dark-es.jpg" width="240" alt="Full ranking in Spanish, dark mode: gold, silver, bronze then the plain pill of a petit cru"> |

## Failures and edge cases

| Situation | Result |
|---|---|
| A snow depth missing for a station (no recent bulletin, foreign resort) | No rating for it. |
| No bulletin at all (out of season) | No rows, status `ok` (`empty_ok`). |
| No avalanche table | Rated without the avalanche caps (`avalanche_level` null). |
| Ensemble or snow cover table missing | The KPI fails; earlier rows kept as stale for periods still to come. |
| An input KPI disabled or removed | `bluebird validate` fails (`config_errors`), the gold job too. |
| An input changes its params | The rating follows on the next refresh (same params as the input's tile). |

## Run and test

```bash
cd pipeline
uv run pytest tests/gold/test_millesime.py tests/test_end_to_end.py -k "millesime or demo"
uv run bluebird demo     # web/public/data/diamond with the ratings
```

## Limits

- **Starting values.** Weights, depth curve and caps are a first version; fit
  them on season 2025/26 so that a grand cru stays rare (about 10 % of
  station-days) and the remembered great days score above 8.5.
- **Comfort rarely tops 5/10**: the mild day probability is often 0 in
  midwinter, which halves the pillar.
- **No opening status yet**: a closed resort or few open pistes are not
  seen (planned: multiply by the share of open pistes, "Fermée" when closed;
  needs a source and the owner's approval).
- **Probabilities as values.** Pillars mix probabilities and medians; a
  rating per ensemble member (median and range) would be more coherent.
- **One profile.** Weights per mood (freerider, Dolce vita…) are planned.

## Code map

| File | Role |
|---|---|
| `config/kpis.yaml` (`millesime`) | name, method, params, display, verdicts, drivers |
| `config/tiles.yaml` (`millesime`), `config/layout.yaml` (`default`, `home.pinned`) | the tile, its place under the layout, pinned first |
| `pipeline/src/bluebird_pipeline/gold/aggregator_millesime.py` | `MillesimeInputs`, `MillesimeParams`, `depth_score`, `caps_of`, `rate_day`, `AggregatorMillesime` |
| `pipeline/src/bluebird_pipeline/gold/base.py`, `checks.py` | `Aggregator.config_errors` hook, called by `bluebird validate` |
| `pipeline/tests/gold/test_millesime.py`, `tests/test_end_to_end.py` | maths, caps, inputs, compute with stub inputs; published rating vs published inputs |
| `pipeline/src/bluebird_pipeline/config.py` (`DisplayBand.tone`, `BandTone`) | the medal tone of a band |
| `web/src/lib/kpiView.ts` (`bandAt`, `RankItem.tone`) | the band of each value and its tone |
| `web/src/tiles/ranking/TileRanking.svelte`, `TileRankingExpanded.svelte` | the value in its metal and the band's medal under the leader's value (`.score[data-band]`, `.tier`) |
| `web/src/tiles/ranking/TileRankingRow.svelte`, `web/src/tiles/parts/BadgeValue.svelte` | value pills in the chip of their band, no band name |
| `web/src/styles/tokens.css`, `base.css` | `--band-<tone>-*` tokens, `[data-band]` role variables |
| `web/src/components/Icon.svelte` | icon `glass` |
