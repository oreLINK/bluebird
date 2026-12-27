# KPI `millesime` — Millésime, the rating of the day

> ![Published](../../../features/badges/published.svg) &nbsp; Added **2026-12-20** · PR #31 · [All current KPIs](../../current.md)
>
> Millésime · Vintage · Añada

A rating of the ski day of each resort **out of 100**, like a wine in the
wine guides (from 50: a whole number, a grand cru from 93), for
today and tomorrow (whole day), so a visitor can pick a resort at a glance.
It is not a new forecast: it combines the results of other live KPIs (snow
on the ground, snow quality, sky, wind, comfort, avalanche danger) into one
number, then names it with a cru, from *piquette* to *grand cru*. It is
pinned first on the KPI page, before the bluebird day and the avalanche
danger, first on every station page, and it chooses "your spot of the
day" on the Spot page, the site's home.

This page follows the data from the source to the screen. For the rules that
apply to every KPI, see [CONTEXT.md](../../../../CONTEXT.md); for the tile axes,
[TILES.md](../../../../TILES.md). Its inputs have their own pages where they
exist ([`snow_depth_base`](../snow_depth_base/snow_depth_base.md),
[`snow_depth_summit`](../snow_depth_summit/snow_depth_summit.md),
[`avalanche_risk`](../avalanche_risk/avalanche_risk.md)).

## At a glance

| | |
|---|---|
| Kind | `live`, refreshed every 6 hours (00:00, 06:00, 12:00, 18:00 Paris), November to May |
| Category / filter | none for now: shown on the KPI page with no filter only (pinned first) |
| Periods | `day` only, the seven days of the horizon (from J+2 without the avalanche input, which is optional: no cap from the bulletin; its reliability capped far ahead like every KPI, medium from J+2, low from J+4) |
| Display | `value`: `rating` out of 100, a whole number from `rating_floor` 50 (`value: {unit: /100, decimals: 0, max: 100}`), likely range `rating_low`–`rating_high`, `bands` = the five crus |
| Tiles | `millesime` (format `full`, `visual: photo`, icon `glass`); `station_millesime` (format `solo`, first on the station page, option `breakdown`) |
| KPI page (no filter) | pinned first (`home.pinned`), then the bluebird day and the avalanche danger (`home.mode: layout`); visibility priority 1.0, floor 75, strong 93 (used by `scored` mode only) |
| Spot page (the site's home) | `spot.hero.kpi`: "Ton spot du jour" is the best rating within 3 h once the drive is counted (rating − max(0, minutes − 60) / 15, only to choose); the rows "Meilleures stations" (by rating) and "Les plus proches" (by driving time) show it on photo cards with the cru's metal and medal (README.md "Spot page") |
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

**Rating = `rating_floor` + (100 − `rating_floor`) × weighted sum / 100**,
rounded to a whole number: 50 + 50 × the share of a perfect day (weights in
%, validated to add up to 100). Like the wine guides' scale, it starts at
50, so a poor but skiable day reads 60-something, not 3/10. Then the lowest
cap that applies (every cap is at least the floor, validated):

| Condition | Cap | Params |
|---|---|---|
| Base under 20 cm **and** summit under 30 cm | 60 | `thin_base_cm`, `thin_summit_cm`, `thin_cap` |
| Avalanche danger 5 | 65 | `avalanche_5_cap` |
| Lifts in the wind ≥ 70 % | 70 | `lift_wind_min_pct`, `lift_wind_cap` |
| White day ≥ 70 % | 75 | `whiteout_min_pct`, `whiteout_cap` |
| Avalanche danger 4 | 80 (at most a bon cru) | `avalanche_4_cap` |

Road chains do not count: they are about getting there, not skiing.

**Worked example** (`test_the_worked_example_is_a_premier_cru`): 60 cm at
the base and 180 cm at the top (snow cover 0.4 × 0.68 + 0.6 × 1 = 0.872),
powder 70 % and hard snow 10 % (quality 0.8), sun all day and a white day
at 50 % (sky 0.85), lifts in the wind 10 % (wind 0.9), wind chill 80 % and
mild day 100 % (comfort 0.6): share (26.16 + 20 + 17 + 13.5 + 6) / 100 =
0.8266, rating 50 + 50 × 0.8266 = 91.3 → **91, premier cru**, no cap.

**Range.** `rating_low` / `rating_high` rate the same day with the p10 and
p90 snow depths and sunny hours (the sunny share scaled by the hours); the
probabilities have no scenarios and stay as they are.

**Reliability.** The lowest confidence of the two snow depths, of the snow
quality KPI that decides the pillar (the most likely of the four) and of
the sunny hours (passed to `result()`, not derived from the range).

**Probability.** `(rating − rating_floor) / (100 − rating_floor)` (invariant 6: every KPI has a probability in
0..1); the ranking follows `rating`.

### 3. Drivers

| Driver | Shown as |
|---|---|
| `rating` | Note du jour (display driver) |
| `rating_low`, `rating_high` | scénario bas / haut |
| `rating_before_cap`, `cap_value` | note avant plafond, note plafonnée à (only when a cap lowers the rating) |
| `snow_cover_score`, `snow_quality_score`, `sky_score`, `wind_score`, `comfort_score` | the pillars, out of 100 (whole numbers) |
| `cap` | id of the cap (`thin_snow`, `avalanche`, `lift_wind`, `whiteout`), not shown |
| `depth_base_cm`, `depth_summit_cm`, `sunny_pct`, `avalanche_level`, `members` | inputs echoed for checks; `members` shown |

### 4. On the site

A `value` display: the tile shows the rating ("91/100", the "/100" far
smaller, `TileValue`) and, on `full` and
`banner` tiles, the leader's cru under it (the band of `display.bands`,
`.tier` in `TileRanking.svelte`; left out on `compact`, whose height is
fixed). Each band has a medal `tone` (`DisplayBand.tone`, generic: any
`value` KPI may use it): on the image the leader's value is drawn in the
metal of its cru (`--band-metal`, a gradient text) and the cru's name sits
on a medal pill (`--band-medal*`); the second and third rows of the podium
stay white. In the expanded ranking each value pill takes the chip of its
cru (`--band-chip*`, `BadgeValue` `band`) and the cru's name is not
repeated (`TileRankingRow` drops the note when a tone is set); the
expanded header shows the value in its metal with the cru's medal beside
it (`BadgeMedal onImage`, the photo colours), as the expanded solo tile
does, then the cru's sentence (`verdicts`). The sentences never repeat
the cru's name, already on the medal (`bluebird validate` refuses a
verdict that contains the name of its toned band, in any language).
Tokens and recipe: TILES.md §9 "Medal tones".

| Rating | Band (fr / en / es) | Tone | Sentence (fr) |
|---|---|---|---|
| ≤ 64 | piquette / plonk / peleón | `wine` (burgundy) | Mieux vaut attendre un meilleur jour. |
| ≤ 74 | petit cru / table wine / joven | `neutral` (the usual pill) | Skiable, mais sans grand plaisir. |
| ≤ 84 | bon cru / fine vintage / crianza | `bronze` | Une bonne journée, avec un bémol. |
| ≤ 92 | premier cru / premier cru / reserva | `silver` | Tout est réuni pour une belle journée. |
| above | grand cru / grand cru / gran reserva | `gold` | Une journée à ne pas manquer. |

## Visuals

Screenshots at 390 px, demo data (the 06:00 refresh of 15 January 2027).
The demo rates the resorts from 80 to 89 (premier and bon crus; the six
at avalanche danger 4 capped at 80); for the `full` fronts and the
ranking below, the ratings of the preview were spread from 97 to 54
(Cauterets capped at 70 by the lift wind) to show every tone.

### Tiles that can show this KPI, by size

✅ used today · ☑️ possible: change `format` of the tile (checked with
temporary tiles).

| ✅ `full` (fr, light) | ☑️ `banner` (fr, light) |
|---|---|
| <img src="screenshots/format-full.jpg" width="260" alt="Full tile Millésime over a valley photo: 97 in gold with a small /100, a gold GRAND CRU medal under it, Porté and its dots, then Ax 3 Domaines 93 and Saint-Lary 90"> | <img src="screenshots/format-banner.jpg" width="260" alt="Banner tile: the title and the leader 97/100 in gold with its GRAND CRU medal on the photo band, Ax 3 Domaines 93 and Saint-Lary 90 below"> |

| ☑️ `compact` (fr, light): no cru on the front | ✅ `full` (en, dark) | ✅ `full` (es, light) |
|---|---|---|
| <img src="screenshots/format-compact.jpg" width="240" alt="Compact tile: Millésime, 97/100 Porté, then Ax 3 Domaines 93 and Saint-Lary 90, no cru name"> | <img src="screenshots/front-dark-en.jpg" width="200" alt="Full tile in English, dark mode: Vintage, 97/100 in gold, GRAND CRU medal"> | <img src="screenshots/front-light-es.jpg" width="200" alt="Full tile in Spanish, light mode: Añada, 97/100 in gold, GRAN RESERVA medal"> |

### Expanded tile and explanation

| Expanded tile, a tap (fr, light) | Explanation "?" (fr, light) |
|---|---|
| <img src="screenshots/expanded-light-fr.jpg" width="240" alt="Expanded tile: the photo, Millésime, 89/100 Porté in silver with a PREMIER CRU medal beside it and the sentence Tout est réuni pour une belle journée., then the start of the full ranking"> | <img src="screenshots/back-light-fr.jpg" width="240" alt="Explanation: description, time window, studied period, then the method with the weights and caps"> |

| Full ranking, pills in the cru's tint (fr, light) | Full ranking (es, dark) |
|---|---|
| <img src="screenshots/ranking-light-fr.jpg" width="240" alt="Full ranking: 97 and 93 on gold chips, 90, 87 and 85 on silver, 83, 80 and 77 on bronze, then plain pills, each with a small /100 and no cru name"> | <img src="screenshots/ranking-dark-es.jpg" width="240" alt="Full ranking in Spanish, dark mode: gold, silver, bronze then the plain pills of the petit crus, a small /100 on each"> |

### Station page (`station_millesime`)

A `solo` tile, first in `station` of `config/layout.yaml`, `effect: bubbles`:
champagne bubbles rising on the right in the colour of the cru
(`tiles/solo/tileSoloBubbles.ts`, `--solo-bubble-*` per `data-band`), more,
faster and brighter band by band (`sceneOf('bubbles', …)`: a few slow flat
bubbles for a piquette, a golden sparkling flood for a grand cru); the rating in the metal of its cru, as on the ranking tile (`--band-ink-metal`, darker in light mode), its "/100" far smaller (`tiles/parts/TileValue.svelte`, also on the ranking tiles and the pills of the full ranking), the cru's name on a medal beside it (`tiles/parts/BadgeMedal.svelte`, also in the expanded header; the neutral medal of a petit cru takes `--band-ink-medal*` on a light card), on a wash of the cru's tint (`data-band`,
TILES.md §9 "Medal tones") and the cru's sentence (`verdicts`). The
expanded tile adds, under the facts, **"Le détail de la note"** (tile
option `breakdown`, `breakdownOf` in `lib/stationPage.ts`): the five
pillars (`*_score` drivers) as bars out of 100 with their weight (the
`weight_*` params); under a line, **"Total pondéré"** (`breakdown.total`
= driver `rating_before_cap`) with "Moyenne pondérée des piliers : 78/100,
ramenée sur une échelle de 50 à 100" (the mean computed from the parts,
`breakdown.floor` = param `rating_floor`); then, only when the total is
higher than the rating, **"Plafond appliqué"** at its level
(`breakdown.cap.value` = driver `cap_value`) with its reason (driver
`cap`, words in `breakdown.cap.reasons`, one per cap of `caps_of`,
checked by `test_the_millesime_breakdown_explains_every_cap`); last,
under a line, **"Note médiane retenue"**, the rating shown (the median
scenario's), larger and in the metal of its cru.

### The meaning of each cru ("?")

The explanation of every Millésime tile lists the five crus, best first,
each with its bounds on its chip and its sentence, which never names the
cru (`bandRanges` in `lib/kpiView.ts`, section "Que veut dire la note ?" of
`TileBack`, shown for any `value` KPI whose bands carry a `tone`):

| Bounds | Cru (fr) | Meaning (fr) |
|---|---|---|
| 93 – 100 | Grand cru | Une journée à ne pas manquer. |
| 85 – 92 | Premier cru | Tout est réuni pour une belle journée. |
| 75 – 84 | Bon cru | Une bonne journée, avec un bémol. |
| 65 – 74 | Petit cru | Skiable, mais sans grand plaisir. |
| ≤ 64 | Piquette | Mieux vaut attendre un meilleur jour. |

The champagne bubbles cru by cru (fr; dark left, light right; grand cru, bon cru, petit cru, piquette):

<img src="screenshots/solo-bubbles-crus.jpg" width="600" alt="Four Millésime solo tiles in dark and light mode, the rating in the metal of its cru with a small /100 and the cru on a medal beside it: 96 grand cru with a golden sparkling stream of bubbles, 81 bon cru with a steady bronze stream, 71 petit cru with a thin fizz, 62 piquette with a few flat wine-coloured bubbles">

Each cru alone (fr light: a premier cru; en dark: a bon cru capped by the avalanche danger):

| Solo tile, premier cru (fr, light) | Solo tile, capped bon cru (en, dark) |
|---|---|
| <img src="screenshots/solo-light-fr.jpg" width="300" alt="Solo tile Millésime at Porté: 89/100 in silver with a PREMIER CRU medal beside it, on a pale wash with champagne bubbles, Tout est réuni pour une belle journée."> | <img src="screenshots/solo-dark-en.jpg" width="300" alt="Solo tile Vintage at Cauterets, dark mode: 80/100 in bronze with a FINE VINTAGE medal beside it, A good day, with a catch."> |

| Expanded solo tile (es, dark) | Pillars, total, cap, rating (en, dark) | Pillars, total, rating (fr, light) | "?": the crus (fr, light) |
|---|---|---|---|
| <img src="screenshots/solo-expanded-dark-es.jpg" width="200" alt="Expanded tile Añada at Cauterets: 80/100 in bronze with a CRIANZA medal beside it, Un buen día, con algún pero., then the facts, rank 15/19"> | <img src="screenshots/solo-breakdown-dark-en.jpg" width="200" alt="How the rating breaks down at Cauterets: snow cover 90/100 (30%), snow quality 55, sky 87, wind 100, comfort 50, then weighted total 89 (weighted mean 78/100 set on a scale from 50 to 100), cap applied 80 for a high avalanche danger, median rating 80 in bronze"> | <img src="screenshots/solo-breakdown-light-fr.jpg" width="200" alt="Le détail de la note at Porté: enneigement 67/100, qualité de neige 75, ciel 92, vent 100, confort 52, total pondéré 89, no cap, note médiane retenue 89 in silver"> | <img src="screenshots/back-bands-light-fr.jpg" width="200" alt="Que veut dire la note ?: 93 – 100 gold Grand cru, 85 – 92 silver Premier cru, 75 – 84 bronze Bon cru, 65 – 74 Petit cru, ≤ 64 burgundy Piquette, each with its meaning"> |

The caps as the demo gives them, unchanged (fr): the method of "?" with
every cap, and Cauterets at avalanche danger 4, rated 89 before its cap and
shown 80, a bon cru:

| The method and its caps (fr, light) | Capped by the avalanche danger (fr, dark) |
|---|---|
| <img src="screenshots/back-method-light-fr.jpg" width="240" alt="Comment c'est calculé: the five pillars and their weights, the rating from 50 to 100, then the caps: 60 with too little snow, 65 at avalanche danger 5 and 80 at danger 4, 70 with lifts slowed by the wind, 75 with a white day"> | <img src="screenshots/solo-breakdown-avalanche-dark-fr.jpg" width="240" alt="Expanded Millésime tile at Cauterets: 80/100 bon cru, reliability medium, rank 15/19, Le détail de la note: enneigement 90, qualité de neige 55, ciel 87, vent 100, confort 50, total pondéré 89, plafond appliqué 80 for Risque d'avalanche élevé, note médiane retenue 80 in bronze"> |

The bubbles strip above uses the demo with ratings changed in the preview
copy (Cauterets 96, Porté 81, Saint-Lary 71, Font-Romeu 62) to show every
cru; the other station screenshots use the demo as it is (Porté 89,
Cauterets 89 capped at 80).

### Share image

The share button of the solo tile (`TileSoloShare`, `renderShare` in
`tiles/solo/tileSoloShareRender.ts`) draws the tile as on screen: the
rating in the metal of its cru (`--band-ink-metal` read on the tile, its
CSS gradient turned into a canvas gradient by `cssGradient` /
`gradientLine` of `lib/shareImage.ts`, its drop shadow by `cssShadow`),
the "/100" at 0.3 em, the cru's name on its medal beside it
(`--band-ink-medal*` then `--band-medal*`), the wash of the cru's chip
from the top right corner, and the sentence.

| Publication 4:5 (fr, light) | Story 9:16 (en, dark) |
|---|---|
| <img src="screenshots/share-post-light-fr.jpg" width="240" alt="Share image 4:5 of Porté: Millésime, 89/100 in silver with a PREMIER CRU medal, Tout est réuni pour une belle journée., the champagne bubbles, the date, the source and the site address"> | <img src="screenshots/share-story-dark-en.jpg" width="180" alt="Share image 9:16 of Cauterets in dark mode: Vintage, 80/100 in bronze with a FINE VINTAGE medal on a bronze wash, A good day, with a catch."> |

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
  station-days) and the remembered great days score 93 or more.
- **Comfort rarely tops 50/100**: the mild day probability is often 0 in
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
| `config/tiles.yaml` (`millesime`, `station_millesime`), `config/layout.yaml` (`default`, `home.pinned`, `station`) | the tiles, their place in the layout, pinned first, first on the station page |
| `pipeline/src/bluebird_pipeline/config.py` (`SoloBreakdown`, `_breakdown_errors`) | the option `breakdown` and its checks |
| `web/src/lib/stationPage.ts` (`breakdownOf`), `web/src/tiles/solo/TileSolo.svelte`, `TileSoloExpanded.svelte` | the solo tile in its cru's tint, the five pillars and the cap |
| `web/src/lib/kpiView.ts` (`bandRanges`), `web/src/tiles/parts/TileBack.svelte` | "Que veut dire la note ?" |
| `pipeline/src/bluebird_pipeline/gold/aggregator_millesime.py` | `MillesimeInputs`, `MillesimeParams`, `depth_score`, `caps_of`, `rate_day`, `AggregatorMillesime` |
| `pipeline/src/bluebird_pipeline/gold/base.py`, `checks.py` | `Aggregator.config_errors` hook, called by `bluebird validate` |
| `pipeline/tests/gold/test_millesime.py`, `tests/test_end_to_end.py` | maths, caps, inputs, compute with stub inputs; published rating vs published inputs |
| `pipeline/src/bluebird_pipeline/config.py` (`DisplayBand.tone`, `BandTone`) | the medal tone of a band |
| `web/src/lib/kpiView.ts` (`bandAt`, `RankItem.tone`) | the band of each value and its tone |
| `web/src/tiles/ranking/TileRanking.svelte`, `TileRankingExpanded.svelte` | the value in its metal and the band's medal under the leader's value (`.score[data-band]`, `.tier`) |
| `web/src/tiles/ranking/TileRankingRow.svelte`, `web/src/tiles/parts/BadgeValue.svelte` | value pills in the chip of their band, no band name |
| `web/src/styles/tokens.css`, `base.css` | `--band-<tone>-*` tokens, `[data-band]` role variables |
| `web/src/components/Icon.svelte` | icon `glass` |
