# KPI `avalanche_risk` — Avalanche danger

> ![Published](../../../features/badges/published.svg) &nbsp; Added **2026-11-07** · PR #17 · [All current KPIs](../../current.md)
>
> Risque d'avalanche · Avalanche danger · Peligro de aludes

The avalanche danger level (1 to 5, European scale) of the official
Météo-France avalanche bulletin (BRA), for the avalanche massif of each
resort, at the elevation of its summit. Bluebird **relays** the level, it
never computes or changes it: the tile carries a blue "certified" rosette.

This page follows the data from the source to the screen. For the rules that
apply to every KPI, see [CONTEXT.md](../../../../CONTEXT.md); for the tile axes,
[TILES.md](../../../../TILES.md).

## At a glance

| | |
|---|---|
| Kind | `live`, refreshed every 6 hours (00:00, 06:00, 12:00, 18:00 Paris), November to May |
| Category / filter | Safety (Sécurité) → group Off-piste; Mood → Sur place → Freerider |
| Periods | `day` only (today, tomorrow), whole day; the bulletin covers no later day, so from J+2 its tiles show "Pas de données pour cette période" (an empty panel, same height) while the other KPIs run to J+6 |
| Display | `scale`: the level as a number on its European colour; `certified: true` |
| Tile | `avalanche_risk`, format `full`, visual `photo` (a photo of the leading resort; the `mountain` scene when it has none), icon `alert` before the plain title (styled titles are turned off); a podium swiped from today to tomorrow, a tap opens the expanded tile |
| Home page | priority 0.9, shown from level 3, full strength at 4, **alert from 4** |
| Source | Météo-France API *DonneesPubliquesBRA*, one request per avalanche massif (10 for the Pyrenees) |
| Secret | `METEOFRANCE_BRA_API_KEY` (GitHub secret, key of type *API Key*, valid one year) |
| Licence | Licence Ouverte Etalab 2.0, attribution "Météo-France" |

## The data journey

```mermaid
flowchart LR
  subgraph CI["refresh.yml (every 6 h)"]
    K[(Secret<br>METEOFRANCE_BRA_API_KEY)] --> B
    B["bronze<br>ExtractorMeteofranceBra<br>10 × GET /massif/BRA"] -->|raw XML| S
    S["silver<br>TransformerMeteofranceBra<br>avalanche_bulletin"] -->|1 row per massif × day| G
    G["gold<br>AggregatorAvalancheRisk<br>1 row per station × period"] --> D
    D["diamond<br>massif payload + status"] --> P[publish → gh-pages]
  end
  P --> W["site<br>kpiView (scale) → TileFull (TileRanking)<br>rosette, colours, expanded tile"]
```

### 0. Configuration (hand-written)

| File | What it holds for this KPI |
|---|---|
| `config/stations/pyrenees.yaml` | `avalanche_massif` of each resort: the Météo-France massif number (64 Pays-Basque … 74 Cerdagne Canigou, Cambre d'Aze alone there). Every resort checked on 2026-12-23 against the official massif outlines ("DONNEES_EXPERTISEES_Metadata_massifs.geojson" of the data.gouv.fr dataset "Archive des Bulletins Avalanches") with a point-in-polygon test; that list has no massif 71 (Andorre). |
| `config/sources.yaml` | Source `meteofrance_bra` (`schedule: daily`, `min_interval_s: 1.5`, `timeout_s: 30`, attribution). |
| `config/kpis.yaml` | KPI `avalanche_risk`: name, description, `method` (shown in the explanation "?", `{fresh_hours}` filled in), `params.fresh_hours: 24`, `display: scale` with the five `steps` (tone, label, advice), `certified: true`, `certified_source` (the official bulletins page, linked from the back and the official note; `issued_driver: issued_at`, the bulletin's issue time shown in the expanded tiles and the share image), `visibility`, drivers. |
| `config/tiles.yaml`, `config/layout.yaml`, `config/filters.yaml` | The tile, its place in the layout (after *Lifts in the wind*, before *Wind-blown snow*), its filter group and mood. |

### 1. The key and the schedule

- `refresh.yml` runs four times a day. The `plan` job lists the enabled
  daily sources; `meteofrance_bra` gets its own bronze job.
- That job, and only that one, receives the secret:
  `METEOFRANCE_BRA_API_KEY: ${{ matrix.source == 'meteofrance_bra' && secrets.… || '' }}`.
- Locally: `export METEOFRANCE_BRA_API_KEY=…` then
  `uv run bluebird run --layer bronze --source meteofrance_bra`.

### 2. Bronze — fetch the raw bulletins

`pipeline/src/bluebird_pipeline/bronze/extractor_meteofrance_bra.py`

- Lists the distinct `avalanche_massif` of the enabled stations, then sends
  for each: `GET https://public-api.meteofrance.fr/public/DPBRA/v1/massif/BRA?id-massif=66&format=xml`
  with the header `apikey: <key>`.
- Stores each answer **as is** (the XML text) in a `BronzeRecord`
  (`context.massif_number`), all of them in one batch:
  `bronze/meteofrance_bra/{date}/{run_id}.json.gz` (a 7-day workflow
  artifact in CI). The key is never written in a record.

| Answer | What happens |
|---|---|
| 200 with a bulletin | Record with the XML. |
| 404, 204 or empty body (no bulletin: out of season) | Record with a null payload: **not an error**. |
| 401 / 403 | The source fails at once: "Météo-France refused the API key … check METEOFRANCE_BRA_API_KEY". |
| 5xx, network error | Retried (base extractor), then that massif is skipped; the source fails only if every massif failed. |
| 429 | Waited out (`Retry-After` or 65 s). |

### 3. Silver — read the XML

`silver/transformer_meteofrance_bra.py` (`parse_bulletin`), contract in
`silver/_avalanche.py`. Field reference: Météo-France, *Descriptif technique
des informations du bulletin avalanche* (data.gouv.fr).

| XML | Meaning | Column |
|---|---|---|
| `ID`, `MASSIF` (root) | Massif number and name | `massif_number`, `massif_name` |
| `DATEBULLETIN` | When the bulletin was written, **in UTC** (16:00 Paris = 15:00 UTC in winter) | `issued_at` |
| `DATEVALIDITE` | End of validity, the day after at 18:00 UTC | `valid_date` (local day) |
| `RISQUE1` / `EVOLURISQUE1` | Level (lower band when split) / its level later in the day | `level_low` |
| `RISQUE2` / `EVOLURISQUE2` | Upper band (or the other side of the massif) | `level_high` |
| `ALTITUDE`, `LOC1`, `LOC2` | Limit of an elevation split (`<2100` / `>2100`), or a geographic split (`E`/`O`, `S`/`N`) | `altitude_limit_m` |
| `RISQUEMAXIJ2`, `DATE_RISQUE_J2` | Maximum level forecast for the day after | a second row, `trend = true` |

Rules applied, in order:

1. A band's level is the **higher** of `RISQUEn` and `EVOLURISQUEn`.
2. No `RISQUE2`: one level everywhere (`level_low = level_high`, no limit).
3. `RISQUE2` with an `ALTITUDE`: elevation split, `RISQUE1` below, `RISQUE2`
   above (swapped if `LOC1` ever starts with `>`).
4. `RISQUE2` without `ALTITUDE`: geographic split. The side of a resort is
   unknown, so both columns take the **higher** level (also vs `RISQUEMAXI`).
5. The day-after trend becomes a row of its own (`trend = true`, max level
   only, no limit).
6. Records without payload are skipped; invalid XML is logged and skipped.
   Out of season the table is empty, which is fine.

Example, the real bulletin of Haute-Bigorre issued on 2026-11-07
(`pipeline/tests/silver/fixtures/meteofrance_bra_66.xml`):

| massif | valid_date | low | high | limit | trend | issued_at (UTC) |
|---|---|---|---|---|---|---|
| 66 Haute-Bigorre | 2026-11-08 | 1 | 1 | — | false | 2026-11-07 15:00 |
| 66 Haute-Bigorre | 2026-11-09 | 1 | 1 | — | true | 2026-11-07 15:00 |

### 4. Gold — one value per resort and period

`gold/aggregator_avalanche_risk.py`, stored in
`gold/kpis/date={ski_day}/avalanche_risk.parquet`.

For each resort and each visible `day` period (today, tomorrow):

1. Rows of the resort's massif valid on that day.
2. A real bulletin **beats** a trend; then the latest `issued_at` wins
   (an amended bulletin replaces the first one).
3. Level at the summit: `level_high` if the summit is at or above
   `altitude_limit_m` (or there is no limit), else `level_low`.
4. `probability = (level − 1) / 4` (0 to 1): it only orders the ranking,
   highest danger first. `members = 0` (no scenarios).
5. Reliability: **high** up to `fresh_hours` (24 h) after `issued_at`,
   **medium** after that, and always medium for a trend.
6. Drivers published: `level`, `level_low`, `level_high`,
   `altitude_limit_m`, `summit_m`, `massif`, `issued_at`.

No row at all (out of season): the KPI is reported `ok`, not `down`
(`empty_ok` on the aggregator, read by `runner.run_gold_kpi` and
`diamond/_status.py`). A missing silver table (the source failed) still fails
it, and the values of the previous run are kept for periods still to come
and shown with the "data from HH:MM" badge.

### 5. Diamond and publication

- `DisplayerMassifDaily` puts the ranking of each period in
  `diamond/pyrenees/latest.json` like any other KPI (values, drivers,
  `reliability`, the gold `confidence`). `bluebird status` writes `diamond/status.json`.
- The `publish` job commits gold, diamond and status to `gh-pages/data/`.

### 6. On the site

| Step | Code |
|---|---|
| The tile template is expanded per period (today, tomorrow), then gathered into one tile swiped from today to tomorrow, opening on today's whole day (tomorrow once today is over), or on the day the filters chose | `lib/periods.ts` (`expandTiles`, `stackTiles`) |
| `liveView` reads the `scale` display: value = driver `level`, bar = level / 5, `step` = its tone | `lib/kpiView.ts` (`stepOf`, `scaleMax`) |
| The leader's level on a block of its colour, number and step name on one line ("4/5 FORT"), the second and the third with small squares; a `compact` tile filled with the leader's level; in the expanded tile, bars and value pills in the colour of each level (`data-scale`), level 5 a red and black checkerboard | `TileRanking.svelte`, `TileRankingExpanded.svelte`, `TileRankingRow.svelte`, `BadgeValue.svelte`, `styles/base.css`, tokens `--danger-*` |
| Background photo of the station ranked first (`visual: photo`), drawn at random among its photos at each page load, credited in the explanation; the `mountain` scene without photo | `lib/photos.ts`, `web/src/assets/photos/pyrenees/<station>/`, `credits.yaml` |
| Rosette right after the title (`certified`), on the tile and in the expanded tile | `BadgeCertified.svelte` in `TileRanking.svelte`, `TileRankingExpanded.svelte` |
| Styled title `danger_sign` (**turned off**: the tile no longer sets `title_style` and shows its icon and plain title): on `full`, the editorial title ("RISQUE D'" in small capitals after a small yellow danger sign, then "Avalanche" in Sora 800, `splitSignTitle`); on `banner`, the sign before the standard title and a 6px band of hazard stripes under the image; no animation, no extra font | `TileTitleStyled.svelte`, `lib/titleStyles.ts`, `.edge-line` in `TileRanking.svelte`, `--title-sign-*` tokens |
| Explanation ("?" of the expanded tile), "Sources": Météo-France alone (`source_ids` of the KPI in the payload, derived from the aggregator's `required_datasets`; `kpiSources` in `lib/kpiView.ts`) | `diamond/_payload.py` (`kpi_source_ids`), `TileBack.svelte` |
| Explanation: "Certifié" box with the link to the official bulletin (new tab), "Que faire selon le niveau ?" (the five steps and their advice), reliability text about the bulletin's freshness (no scenarios line) | `TileBack.svelte`, strings `back.certified*`, `back.scale`, `back.reliabilityHelpOfficial`, `back.newTab` |
| Doc "Lire une tuile", page "Les tuiles certifiées": the rosette and the five levels in their colours with their names, read from this KPI's `steps` (the first certified KPI with a `scale` display) | `web/src/docs/DocVisual.svelte` (visual `certified`), page `certified` of the doc `guide` in `config/pages.yaml` |
| Official note in both expanded tiles (ranking and solo), under the date: "Donnée officielle publiée le jeu. 14 janv. à 16:00. Seule la source officielle fait foi : lisez-la en entier avant de décider." and the button to the official bulletin (new tab); the date is the latest `issued_at` of the resorts shown (`officialIssue`), written in the massif's timezone (`issueParts`); without a date, "Donnée officielle." alone. The share image adds "publié le … à …" to its source line (`withIssue`), as the Licence Ouverte asks for the date of the reused data | `lib/official.ts`, `tiles/parts/TileOfficialNote.svelte`, `TileSoloShare.svelte`, strings `official.*`, `share.issued`; generic: any `certified` KPI with `certified_source.issued_driver` |
| Expanded tile (a tap on the tile): the photo, the place, the leader's level with its step name and the sentence of the step, the official note, then every resort of the place with its level in its colour, links to the station pages | `TileRankingExpanded.svelte`, `parts/TileExpanded.svelte`, `lib/stationPage.ts` (`verdictOf`) |
| Screen readers: "1. Gourette, niveau 4 sur 5, fort" | `tiles/summary.ts` (`a11y.scale`) |
| Home page: level of the top 3 of the place vs floor 3 / strong 4; level ≥ 4 is an alert, shown right after the bluebird day | `lib/homeFeed.ts`, `visibility` in `kpis.yaml` |
| Station page: solo tile `station_avalanche` (last of `station` in `layout.yaml`), one panel per day (today, tomorrow); a special solo tile with the codes of the scale: the whole tile takes the colour of the level (`data-scale`, no `effect`; level 5 stays red with the official checkerboard rising from the bottom right corner, `--scale-solo-fill`, also in the expanded box; as its only motion a sheen crosses it once when it comes into view or another day is swiped in, `--scale-sheen`, none with reduced motion), the title in normal case, the level number at the size of the other solo values with a small "/5", its step name beside it ("4/5 FORT"; no `verdicts`: each step of `display.steps` has its `verdict`, the official advice condensed to two lines, validated on every step), the sentence of the level below, on the plain colour of the level (no picture), the time badge in the top right corner; the expanded tile adds the five levels as a gauge (the current one raised, `--scale-swatch`), the step advice and the rank of the resort in the massif | `tiles/solo/TileSolo.svelte`, `TileSoloExpanded.svelte`, `lib/stationPage.ts` (`verdictOf`) |

## What the visitor sees during a day

| Refresh | Today | Tomorrow |
|---|---|---|
| 00:00, 06:00, 12:00 | Bulletin issued yesterday at 16:00 (high reliability until 16:00 today, then medium) | The trend of that bulletin (medium) |
| 18:00 | Same bulletin (medium, older than 24 h) | Bulletin issued today at 16:00 (high) |
| Out of season | No avalanche tile, status OK | No avalanche tile |

## Visuals

Screenshots at 390 px (demo data, level 4 on the Atlantic side). The
generated mockups of this display (levels 5, 4, 3, rosette) are in
[TILES.md §4](../../../../TILES.md#values-on-an-official-scale-and-certified-kpis).

### Tiles that can show this KPI, by size

✅ used today (`config/tiles.yaml`) · ☑️ possible: change `format` of the
tile · a format shown in grey and struck through cannot show this KPI.
**None is excluded today**: the `scale` display, its colours and the
certified rosette are generic, so every format renders them (checked with
temporary banner and compact tiles, titles not cut).

**Large — 362 px high** (`--tile-front-h`: two compact tiles and the gap;
two grid rows on wide screens)

| ✅ `full` — image fills the card | ☑️ `banner` — image band on top |
|---|---|
| <img src="screenshots/format-full.jpg" width="260" alt="Full tile: the warning icon, Risque d'avalanche and the rosette, Auj. in the top right corner, the leader 4/5 FORT Cauterets, then Gourette and Tourmalet on glass rows with red level squares"> | <img src="screenshots/format-banner.jpg" width="260" alt="Banner tile: the warning icon, Risque d'avalanche and the rosette over the image band with the leader 4/5 FORT Cauterets, then Gourette and Tourmalet below"> |
| `visual: photo` today: a photo of the leading resort drawn at random per page load, credited in the explanation; the `mountain` scene for a resort without photo (every resort has one since 2026-12-19). Icon and plain title (styled titles are turned off) | `scene` or `photo`, same size as `full`; icon and plain title |

**Half — 172 px high** (`--tile-compact-h`, the height of a solo tile: two
compact tiles stack beside one large tile)

| ☑️ `compact` — no image |
|---|
| <img src="screenshots/format-compact.jpg" width="260" alt="Compact tile filled with the red of level 4: title and rosette, Auj., 4/5 FORT Cauterets, then two short rows"> |
| No `visual`, no `webcam` rule and no styled title (refused by `bluebird validate`); the leader's level fills the tile, like the solo tile |

**Station page — `solo`** (one resort; `--tile-solo-h`, the height of
every solo tile)

| ✅ `solo` — the level colour fills the tile | ✅ expanded tile (tap) |
|---|---|
| <img src="screenshots/station-solo-dark-fr.jpg" width="260" alt="Solo tile of Cauterets at level 4: red tile, title with the rosette, Auj. badge in the top right corner, 4/5 FORT, the sentence of the level, reliability dots and the share button in the bottom right corner"> | <img src="screenshots/station-zoom-light-fr.jpg" width="200" alt="Expanded solo tile in light mode: the red header with Risque d'avalanche and the rosette, 4/5 FORT and the sentence; below the Auj. badge and the date, the official note with the bulletin date and the Lire le bulletin officiel button, the description, the Niveau box in red with the gauge of the five levels, Fiabilité Élevée, Classement 2 / 19, then the advice"> |
| Tile `station_avalanche` at level 4: the level colour fills the tile (at level 5 the tile stays red and the official checkerboard rises from the bottom right corner, away from the text: `--scale-solo-fill`); the share button sits in the bottom right corner | The KPI description, then the level out of 5 with its name, the gauge of the scale, reliability and rank among the massif's resorts, the sentence and advice of the level; the header swipes to tomorrow like the tile. The whole forecast chart (per day the resort's mountain split at the bulletin's elevation limit, tile option `chart: {kind: profile, …}`) is not shown for now; "?" for the explanation |


| ✅ Station page, top (fr, dark) |
|---|
| <img src="screenshots/station-page-dark-fr.jpg" width="260" alt="Top of the Cauterets station page in French, dark mode: the photo, the flag, the name, then the line Pyrénées, ↓ 1 850 m, ↑ 2 415 m, and the avalanche solo tile at level 4 below"> |
| The hero of the station page: the resort's massif first on the line of the elevations, then its base and summit; the tile is moved up under the hero for the picture |

| ✅ Share image (Publication 4:5, fr, dark) |
|---|
| <img src="screenshots/share-post-dark-fr.jpg" width="260" alt="Share image: the red of level 4 fading into the page behind the Bluebird logo, Cauterets and Pyrénées, then Risque d'avalanche with the rosette, 4/5 and a red Fort pill, the sentence, the date badge and high reliability, the site address and the line Données : Météo-France · publié le jeu. 14 janv. à 16:00"> |
| The share button of the solo tile makes this image (`tiles/solo/tileSoloShareRender.ts`): the level's colour instead of a scene, the step name in a pill of that colour, the rosette of a certified value, the bulletin as source with its issue date (`withIssue`) |

### Tile, expanded tile and explanation

| Tile (en, dark) | Expanded tile, a tap (fr, light) | Explanation "?", top (fr, light) |
|---|---|---|
| <img src="screenshots/front-dark-en.jpg" width="240" alt="Tile in English, dark mode"> | <img src="screenshots/expanded-light-fr.jpg" width="240" alt="Expanded tile: the photo, Pyrénées, Risque d'avalanche with the rosette, 4/5 FORT Grand Tourmalet and the sentence; below the Auj. badge and the date, the official note (Donnée officielle publiée le jeu. 14 janv. à 16:00, only the official source is authoritative, Lire le bulletin officiel), then the full ranking with levels in red"> | <img src="screenshots/back-light-fr.jpg" width="240" alt="Explanation: description and the Certifié box over the blurred tile"> |

| Official data box and link (fr, dark) | What to do at each level (fr, dark) | Reliability (es, light) |
|---|---|---|
| <img src="screenshots/official-dark-fr.jpg" width="240" alt="Donnée officielle box with the Lire le bulletin officiel button"> | <img src="screenshots/steps-dark-fr.jpg" width="240" alt="Levels 1 to 4 with their colours, names and advice"> | <img src="screenshots/end-light-es.jpg" width="240" alt="Reliability section with the official text, no scenarios line"> |

## Failures and edge cases

| Situation | Result |
|---|---|
| Key missing or expired | Bronze `down` with a clear message; previous values kept (stale badge) for periods still to come; other tiles unaffected. Renew the key on the portal, update the secret. |
| One massif fails (5xx) | Its resorts get no fresh value (kept from the last run if any); the other massifs are fine. |
| Bulletin amended later in the day | The latest `issued_at` wins at the next refresh. |
| Resort outside every French massif (Spain, Andorra) | No `avalanche_massif`: no value for it. |
| Resort near a massif edge | Uses the polygon it lies in; check new resorts with the outlines. |

## Run and test

```bash
cd pipeline
uv run pytest tests/bronze/test_extractor_meteofrance_bra.py \
  tests/silver/test_transformer_meteofrance_bra.py tests/gold/test_avalanche_risk.py
export METEOFRANCE_BRA_API_KEY=…          # real call, local only
uv run bluebird run --source meteofrance_bra --kpi avalanche_risk
uv run bluebird demo                      # synthetic bulletins (demo.py), no key needed
```

## Alerts

Family **Avalanche** of `alerts` in `config/layout.yaml` (README.md "Alerts"): warning (yellow) from level 3, danger (red) from level 4 or 5, on the whole-day period of the day chosen; low reliability lowers a danger to a warning. Shown in the alert capsule of the Spot page and the station page (`lib/alerts.ts`); "Aller à la tuile" leads to this KPI's solo tile.

## Limits

- The level does not tell everything: the full bulletin also gives the
  slopes and aspects concerned, how the danger changes during the day and
  the snowpack. The explanation links to it and says so.
- One level per resort, at its summit; a resort spanning the altitude limit
  has slopes at both levels.
- Bluebird is a planning aid, never a replacement for the bulletin.

## Code map

| Layer | File |
|---|---|
| Config models | `pipeline/src/bluebird_pipeline/config.py` (`Station.avalanche_massif`, `KpiDisplay` `scale`, `ScaleStep`, `Kpi.certified`, `CertifiedSource` with `issued_driver`, checked against the drivers) |
| Bronze | `bronze/extractor_meteofrance_bra.py` |
| Silver | `silver/transformer_meteofrance_bra.py`, `silver/_avalanche.py` |
| Gold | `gold/aggregator_avalanche_risk.py`, `gold/base.py` (`empty_ok`, `result(confidence=…)`) |
| Status | `runner.py` (`run_gold_kpi`), `diamond/_status.py` |
| Demo | `demo.py` (`demo_bulletins`) |
| Site | `web/src/lib/kpiView.ts`, `web/src/lib/photos.ts`, `web/src/lib/stationPage.ts`, `web/src/tiles/parts/TileBack.svelte`, `TileExpanded.svelte`, `TileRanking.svelte`, `TileRankingExpanded.svelte`, `TileFull.svelte`, `TileSolo.svelte`, `TileSoloShare.svelte` and `tileSoloShareRender.ts` (share image: level colour, step pill), `web/src/lib/shareImage.ts`, `TileSoloExpanded.svelte`, `TileOdds.svelte`, `TileRankingRow.svelte`, `web/src/tiles/parts/BadgeCertified.svelte`, `TileOfficialNote.svelte`, `web/src/lib/official.ts` (bulletin date), `web/src/docs/DocVisual.svelte`, `BadgeValue.svelte`, `web/src/styles/tokens.css`, `base.css` |
| Tests | `pipeline/tests/bronze/test_extractor_meteofrance_bra.py`, `tests/silver/test_transformer_meteofrance_bra.py` (+ `fixtures/meteofrance_bra_66.xml`), `tests/gold/test_avalanche_risk.py`, `pipeline/tests/test_config.py` (`issued_driver`), `web/src/lib/official.test.ts` |
| CI | `.github/workflows/refresh.yml` (secret on the bronze job of this source) |
