# CONTEXT.md — briefing for AI coding assistants

Read this file before changing anything in the repository. It states what
Bluebird is, how the code is organised, the invariants you must keep, and the
exact commands that prove a change works. Human-oriented docs:
[README.md](README.md) (developers), [PROJECT.md](PROJECT.md) (product) and
[TILES.md](TILES.md) (tile axes and inventory).

The mandatory rules for every prompt (documentation updates, languages, Git,
quality bar, end-of-task checklist) are in [AGENTS.md](AGENTS.md). Claude Code
loads both files through `CLAUDE.md`; Codex reads `AGENTS.md` natively.

## 1. What the project is

- A **static website** (Svelte 5 + Vite, mobile first) showing, refreshed
  every 6 hours (00:00, 06:00, 12:00, 18:00 Paris, Nov–May), the probability
  of good ski conditions in French ski resorts, per **period** of today and
  tomorrow (morning, lunchtime, afternoon, evening, night, whole day), then
  per whole day of the five days after (seven days).
- A **Python data pipeline** that fetches weather forecasts, computes the
  probabilities, and writes small JSON files the website reads.
- First massif: Pyrenees, 28 stations (every French alpine resort open in
  2026/27; 9 added on 2026-12-23), among them the **ski area**
  (*domaine*) Grand Tourmalet = La Mongie + Barèges (`ski_areas` of the
  stations file; the old `grand-tourmalet` station was split in two on
  2026-12-21, the Rewind 25/26 archive still has it). A ski area is deduced
  on the site, never in the pipeline: in rankings one row per area
  (`groupSkiAreas` of `lib/kpiView.ts`, the value of the station picked by
  the KPI's `domain`, `max` default or `min` for a nuisance, "par La
  Mongie", its stations folded under it); its page
  `/stations/<massif>/<area>/` (`areaPlace`, `PageStation` with a row of
  `TileStation` cards, solo tiles with the deduced values); its stations at
  `/stations/<massif>/<area>/<station>/` (`placeRoute`, the canonical
  address, App redirects others). 22 **live** KPIs (probabilities per
  period), one category filter each (the indicator categories of
  PROJECT.md): `snow` (Neige: `snowfall_chance`, `powder_alert_chance`,
  `snowmaking_chance`, `snow_depth_base`, `snow_depth_summit`), `snow-quality` (Glisse: `onpiste_powder_chance`,
  `offpiste_powder_chance`, `spring_snow_chance`, `hard_snow_chance`,
  `heavy_snow_chance`, `easy_conditions_chance`), `sky` (Ciel:
  `whiteout_chance`, `bluebird_day_chance`, `sunset_chance`,
  `starry_night_chance`, `sunny_slot_chance`), `comfort` (Confort:
  `mild_day_chance`, `wind_chill_chance`), `access` (Accès: `chains_chance`,
  `lift_wind_chance`), `safety` (Sécurité: `avalanche_risk`,
  `wind_slab_chance`). All but two use only the ensemble (mid/summit);
  `snow_depth_base` / `snow_depth_summit` (Neige en bas / en haut des
  pistes, not certified) start from the bulletin's snow depth
  (`ENNEIGEMENT`) at the base or summit elevation and add the ensemble's
  snowfall (cold hours only) and melt since, with coefficients fitted on
  season 2025/26; `avalanche_risk` relays the Météo-France avalanche bulletin (BRA, API key
  in the secret `METEOFRANCE_BRA_API_KEY`), `certified` (blue rosette in the corner badges, "Donnée officielle" box on the back with its `certified_source` to the bulletin; both expanded tiles show the official note `TileOfficialNote`: the bulletin's issue time from `certified_source.issued_driver`, "seule la source officielle fait foi", the link; the share image adds the date to its source line). Each is shown after its
  `display` (`kpis.yaml`): `value` (median of a driver: snow, snow alert,
  snowmaking, snow at the base and the top, on-piste powder, full sun, wind chill, lift wind), `levels`
  (Oui / Possible / Non: chains, hard snow, wind slab), `scale` (a level of
  an official scale in its colour: avalanche danger 1–5) or `percent` (the
  others; sunset with its time as `note`).
- **Millésime** (`millesime`, 23rd live KPI, no filter: pinned first on the
  home page, then the bluebird day): a rating of the ski day out of 100
  from 50, like the wine guides (`value` display, unit `/100`, whole
  numbers, param `rating_floor`, `bands` = the crus: piquette ≤ 64,
  petit cru ≤ 74, bon cru ≤ 84, premier cru ≤ 92, grand cru; piquette,
  petit cru, bon cru, premier cru, grand cru; on `full`/`banner` tiles the
  leader's band is written under its value; each band has a medal `tone`
  (`DisplayBand.tone`: wine, neutral, bronze, silver, gold): the leader's
  value in its metal and the band on a medal (also in the headers of both
  expanded tiles and on the share image), the expanded ranking's value
  pills in the band's chip without its name; the cru sentences
  (`verdicts`) never repeat the cru's name, refused by `bluebird validate`; `data-band`, `--band-<tone>-*`,
  TILES.md §9 "Medal tones"). `AggregatorMillesime` runs the
  aggregators of its input KPIs (param `inputs`) on the same silver tables
  (no order between gold jobs): five weighted pillars (snow cover, snow
  quality, sky, wind, comfort), then caps (thin snow, avalanche 4/5, lift
  wind, white day). README.md "Millésime", `docs/kpi/current/millesime/`.
- **Spot** (route `home`, the site's home since 2026-12-20; the KPI view
  moved to `/kpi/`): the best resorts within reach of a starting point, a
  city of `spot.origins` (`layout.yaml`) or "Autour de moi" (browser
  position, asked on demand, kept in memory only; pref `spot` stores the
  city id or `here`). `lib/spot.ts` (pure, tested): estimated drives
  (`driveMinutes`, crow flies × `road_factor` at `speed_kmh` + `fixed_min`),
  `nearestMassif` (the payload App loads on the Spot view), `reachOf`
  (within the longest drive, else the whole massif, `far`), `readSpotRadius`
  (pref `drive`: one of `radius_options` 60–480, else `radius_min` 180),
  `spotDays`
  (today until the hero KPI's `day` ends, tomorrow), `spotHero` (best
  `hero.kpi` value − max(0, minutes − `free_min`) / `minutes_per_point`,
  chips of `hero.reasons`),
  `spotRows` (`spot.sections`: `sort: value` = the KPI's `liveView` order
  among the candidates, `sort: drive` = every resort by time). Drawn by
  `PageSpot.svelte` (controls: `PickerReach.svelte`, one pill "Toulouse ·
  ≤ 3 h" on `AppMenu.svelte` whose menu holds the starting point ("Autour
  de moi" first), a grid of drives and "Voir N stations", a divider, then
  the date menu `PickerDay.svelte`, the row aligned left on one line; the alert capsule (`AlertCapsule`, no
  heading, the raised alerts in front in turn), `TileSpotHero`, rows of
  `TileSpot` photo cards with danger icons, the top 10 of each row
  (`per_section`), each card with its big rank number over its top left
  corner (`TileSpotRank.svelte`, Barlow Semi Condensed ExtraBold Italic,
  filled with the page, outlined); "Tout voir" turned off (`see_all: false`,
  `rowCards`, code kept).
- **Alerts** (`alerts` of `layout.yaml`, `lib/alerts.ts`, README.md
  "Alerts"): five families (avalanche, wind, access, visibility, cold),
  each one live KPI with a warning and a danger threshold on the quantity
  its tile shows; low reliability lowers a danger to a warning; on the
  Spot page (resorts within reach) and the station page (a ski area = its
  worst station), the same capsule of icons, no heading, the raised ones
  showing their name in turn, the number of resorts concerned as a corner
  badge over several resorts (Spot, a ski area)
  (`AlertCapsule`, a tap = that family alone in `AlertsExpanded`); never
  on the KPI view.
- **Favourite resorts** (`lib/favorites.svelte.ts`, pref `favorites`,
  keys `<massif>/<id>`, README.md "Favourite resorts"): a star toggle
  right of the name of each station or ski area page (`FavoriteToggle`);
  a filled star (`BadgeFavorite`) after the name in the ranking tiles,
  the expanded ranking, the Spot cards and the list of all resorts; a
  Spot row "Tes stations favorites" (`spotFavorites`: the Millésime,
  every massif and drive, App loads the other massifs' payloads; none: no
  row); the page `/favorites/` (`PageFavorites`, a sub-view of Menu, its
  rows fixed at opening so a removed one stays until the next visit).
- **Docs** (`docs` of `config/pages.yaml`, `web/src/docs/`, README.md
  "Docs"): short guides swiped page by page, each page a visual drawn with
  the real tiles and today's data, a title and a text or numbered steps.
  "Premiers pas sur l'app" (`first-steps`, `first_visit`: offered once by
  a card above the bottom bar, `DocPrompt`, pref `intro`) and "Lire une
  tuile" (`guide`, the former guide page) and "Installer l'app"
  (`install`: `platforms` → `browsers` → pages, numbered steps, a drawn
  phone screen per step, the visitor's phone and browser chosen by
  default, toggles to change them); listed in Menu › Docs
  (`menu.docs`, between Favoris and the settings) and in the search.
- **Seven-day horizon** (branch `feat/weekend-periods`, in development):
  `horizon_days: 7`, time slots on the first `slot_days: 2` only, the later
  days by whole day (`later_label` with `{day}`, badge `badge_later`: the
  short date, tone `weekend` bronze or `later` slate); the ensemble asks
  `forecast_days: 8`; `reliability_caps` (medium from J+2, low from J+4)
  applied in `Aggregator.result` (`capped_confidence`); a period a KPI
  lacks while others have it (the avalanche bulletin after tomorrow) is a
  tile panel "Pas de données pour cette période" (`.panel.void`, solo
  `noData`). docs/features/current/weekend-periods/.
- **Date menu** (`PickerDay.svelte` in `AppMenu`, design M4: a pill
  filled with the day colour (`AppMenu` `tint`, `dayTint`: the exact
  `--when-*` token, white text) and the badge's short label, a calendar of
  two weeks holding the 7 days, a foot band of the same colour (the day
  written once, "Aujourd'hui" only on another day; colours eased 0.45 s,
  the menu folds `CLOSE_AFTER_MS` after a choice),
  `lib/dayCalendar.ts`; `lib/dayChoice.svelte.ts`: an offset 0 … 6, one
  choice per visit, never stored): Spot page, station page (moves the solo
  tiles; beside it, after a divider, the filter chips of the KPI view
  narrowing the solo tiles, `lib/stationFilter.ts`) and the KPI view's floating row, where it replaces the former
  `day` and `slot` filter levels (time is never a filter level: the date
  menu chooses the day, the tiles swipe through the time slots).
  Bottom bar: three tabs (Spot, KPI, Menu) + search; the list of all
  resorts (`/stations/`) is a sub-view of Menu, opened from its first
  section "Toutes les stations". Start page (Menu, pref `start`: `spot`
  default, `kpi`, `last`; `startView` of `lib/lastView.ts`).
- **Rewinds** review a closed season with **season** KPIs (values, not
  probabilities), built once by `bluebird rewind`. First instance: *Rewind
  25/26* (2025-12-01 → 2026-05-01, Pyrenees): `season_total_snowfall`,
  `season_longest_snowfall`, `season_domain_snowfall`, `season_offpiste_snowfall`,
  `season_deep_snow_days` (% of days with > 70 cm on average over the slopes,
  ICON snow depth), `season_white_days` (fewest first, `order: asc`). The info
  line above the tiles reads "Saison 2025/2026". Shown only under its
  Christmas-red filter, the first level-1 chip (no levels, never on the home page; **hidden for now**: `enabled: false` in `filters.yaml`, like the Mood filter, since 2026-12-19). Rewind tiles are not split by period.
- The UI mimics a sports-betting page: one tile per configured tile, which
  swipes through the periods of its KPI like a solo tile (`tiles.yaml`
  templates are expanded per period, the filters choose among these
  instances, then `stackTiles` gathers them back into one tile per
  configured tile opening by the clock on today's whole day, then tonight,
  then tomorrow's whole day (the chosen day when the date menu names a later
  one); the title stays "Chutes de neige"
  and a **time badge** names the period shown: a small rectangular ticket with
  short labels per language, "Dem. | Matin": day cell in the dark colour of
  the day (`--when-*`: today, tonight, tomorrow), moment cell soft in the
  colour of the period `tone` (morning, midday, afternoon, evening, night:
  `--tone-*`); a whole day shows the day alone ("Auj."), today's night "Cette
  nuit" alone; the expanded tile repeats it with the exact date), stations ranked by descending
  probability: each panel is a podium (the leader's value large, then the
  second and the third); a tap opens the expanded ranking tile with the
  whole ranking of the chosen place and "?" (the explanation). A panel
  disappears when its period ends. Tiles are classified on three axes in `tiles.yaml`: `scope`
  (`ranking`; `station`, one resort on its station page), `format` (`full`,
  `banner`, `compact`; `solo` for `station`) and `visual` (`scene`, `photo`; `webcam` as a
  background planned); live or Rewind comes from the KPI `kind`. A tile
  `webcam` rule (first scope: bluebird day + summit webcam, Cauterets) shows a
  red LIVE badge (under the time badge) linking the leading station's webcam
  page (Skaping) while today's period is in progress; the image is never shown (rights). A full-window page (`/status/`, listed in the Menu view) shows the service status of the last refresh. Style: design "Nuit étoilée" (TILES.md §9, the
  reference for any tile design): betting-app layout in midnight blue and
  electric blue, glass cards, podium rows and chips (Liquid Glass, opaque
  fallback), radius 24px, no stripes, sober plain background, no background
  animation; font Sora (`@fontsource-variable/sora`: titles and values 700,
  text 400–600) and Barlow Semi Condensed ExtraBold Italic for the logo
  wordmark only (`--font-logo`), self-hosted and imported in `main.ts`;
  every ranking tile title is its icon and its plain name, whatever the
  format (styled titles, `title_style`, are turned off: no tile sets one).
  `full` tiles show their image behind the whole card.
  Header (variant E of the header study): the logo alone, centred and large, fixed at the top (ski goggle mark, lens gradient by phase of the day,
  then the "Bluebird" wordmark, a link home; no buttons: search, appearance
  and language are in the navigation bar and the Menu view), no bar and no line: the page fades into the
  background under it once scrolled; while the page scrolls down it shrinks into a Liquid Glass island
  (`compact` of `lib/compactHeader.ts`, shared with the bottom bar), back on scroll up;
  below it, on the KPI view, one floating row of Liquid Glass pills, always shown: the place pill (`PickerPlace.svelte`: the massif shown) opening the place menu under it (a Liquid Glass native popover like the share menu: the massifs of `placeGroups` of `lib/geoLevels.ts`, under a continent heading from two continents, each with the flags of its resorts' countries after its name (`massifCountries`, the most resorts first, the French flag included) and its resort count, the one shown checked; one tap chooses and closes; "D'autres massifs arriveront bientôt"); the place stops at the massif (since 2026-12-21: no ski area or zone level; ski areas stay in the rankings and on their pages); resorts abroad (station `country`) get a flag in their short name) then
  the filter chips (`ChipBar.svelte` `floating`, glass pills with an icon; Spotify-style **filter levels**: level 1 =
  topics of `filters.yaml`; a chosen chip fills with a × and hides its siblings,
  tapped again = home), then the next level as chips in the same row: `subcategory`
  (sub-categories, skipped when single), at most 3 levels with the topic
  (`MAX_FILTER_LEVELS`); the day comes from the date menu (`PickerDay`,
  after the place pill), only day-grain instances are chosen and the time
  slots are a swipe away on each tile;
  the **Mood** filter (hidden for now; between Rewind and Neige, chip text and border in
  moving colours, `theme: mood`) has its own two levels, sub-mood (Sur
  place, En route = tomorrow only) then mood (Freerider, Carveur, Dolce
  vita, Chasse-neige, Piou-Piou; Je monte demain, Je redescends demain),
  whose page shows ALL its KPIs ordered by the visibility score
  (`moodFeed`); the whole filter path is remembered (up to level 3);
  no "All": with nothing
  chosen the KPI view (`/kpi/`) shows the **home feed** (`lib/homeFeed.ts`): the
  pinned Millésime, bluebird day and avalanche danger first, then (`home.mode:
  layout`, since 2026-12-20) every other live tile in the order of `default`
  (`layout.yaml`, grouped by category: Snow, Snow quality, Sky, Comfort,
  Access, Safety), each on its first day-grain period not over, at most 50;
  `home.mode: scored` would rank them by an invisible **visibility score**
  = priority × impact × relevance × reliability (KPI `visibility` in
  `kpis.yaml`, README.md "Home page visibility score"), still used by the
  mood pages). No date line above the live tiles (a Rewind shows its
  season, `AppSeason`); the edge arrows flash 0.9 s every 5 s with a glint. Each row of the expanded ranking is a
  link to the resort's **station page**
  (`/stations/<massif>/<station>/`, also reached from the list of all resorts (Menu) and
  the search): hero (photo fading into the page, short name, flags, then one
  line: massif, base and summit elevations), then the `solo` tiles (`scope: station`, order
  `station` of `layout.yaml`): one KPI each, swiped through its periods
  (thin edge arrows, no dots), a sentence per value band written in
  `kpis.yaml` (`verdicts`, two lines at most, or the scale step's `verdict`), an
  animated `effect` whose level follows the value's band (snow, sun,
  cold, the Millésime's champagne bubbles in the colour of the cru, the
  sunset's "Embrasement", the sun setting in a col from a grey deck to a sky
  on fire; the wind's windsock follows the speed shown itself, the snow stake
  of the snow on the ground the depth shown) or, for the avalanche scale, a special tile with the codes of the
  scale; all solo tiles the same height; a tap opens the expanded tile
  (`TileSoloExpanded`, the tile growing into it and back: a header with the
  effect in large, the place, title, value and sentence, swiped through the
  periods like the tile; below, the exact date, the KPI description and a
  grid of facts: value, likely range or favourable scenarios, reliability,
  rank in the massif; the whole forecast chart, tile option `chart`, is not
  shown for now; "?" for the KPI explanation); a share button in the
  bottom right corner of each opens a Liquid Glass menu (Publication 4:5,
  Story 9:16) and makes an image of the panel shown on the device, sent to
  the system share sheet (downloaded where files cannot be shared). v1:
  in the order of the home page (Millésime, bluebird, avalanche, then
  Snow, Sky, Comfort, Access): Millésime (the value in the tint of its cru, `data-band`; the
  expanded tile adds "Le détail de la note", the five pillars as bars out of
  100 with their weights, the weighted total (`total`, the mean set on the
  `floor`–100 scale), the cap applied if any (level and reason), then the
  median rating in its metal, tile option `breakdown`, `breakdownOf`), snow at the base and the top (snowfall, `station_snow`, is left out of `station` of `layout.yaml`: the snow alert takes its place), snow alert, snow cannons, the six Snow quality KPIs (easy conditions as a piste colour: a `levels` display Verte / Bleue / Rouge / Noire), white day, starry night, mild day, chains, wind-blown snow (thirteen painted scenes, `tileSoloStage*.ts`, a number of the KPI in each sentence), bluebird, sunshine, sunset (the
  sunset time in the sentence: `{note}` of the `verdicts`, filled by
  `verdictOf` with the KPI's `note` driver, validated in `config.py`:
  no other placeholder, length counted as its driver writes it: a time
  "00:00", a number with its unit "−00 °C", `_verdict_note_sample`;
  `driverNote` of `lib/kpiView.ts` writes it: rounded, real minus sign, "+"
  on a warm temperature), wind chill, summit wind, avalanche. Every text
  of a painted tile takes the ink that reads on the pixels under it
  (`tileSoloInk.ts`, TILES.md §9 "Text over a painted scene").
- UI languages: French (default), English and Spanish (`LOCALES` in
  `web/src/lib/i18n/core.ts`). **All code, comments, docs and commit
  messages are in English.** User-facing strings exist in all three.
- Audience measurement: **GoatCounter** (`index.html` loads a
  self-hosted copy of `count.js`, `web/public/vendor/goatcounter/`, with
  `no_onload`; `lib/analytics.ts` counts each address once settled;
  no cookie; explained in the `audience` section of the privacy page,
  whose toggle `audience_choice` refuses it on the device: pref `count` =
  `off`, read at every view), the only third-party call of the site,
  approved by the owner on 2026-12-22. README.md "Audience measurement".
  The privacy page is written for GDPR art. 13 (controller = the
  anonymous publisher and its email, GoatCounter's servers, legal basis,
  GitHub's IP logs and transfers, rights); keep it true when a service,
  a preference or what is sent changes.
- Hosting and storage: **GitHub only** (Pages + the `gh-pages` branch). No
  server, no database, no cloud bucket.

## 2. Repository map

Site component names follow prefixes (README.md "Naming"): `Tile<Format>` and
`Tile<Part>` in `web/src/tiles/ranking/`, `solo/` (with `solo/charts/`,
`Chart<Kind>`) and `parts/` (`Badge<Kind>`, `TileExpanded`, `TileArrows`, `TileBack`…);
`App<Name>`, `Page<Name>`, `Picker<Name>` in `web/src/components/`. A new
component takes the prefix of its family. Site code and the diamond payload say
`reliability` (schema 3); the pipeline's gold results keep `confidence`,
mapped by `DisplayerMassifDaily`; filters have
`subcategories`, stations a `ski_area`, Rewind KPIs `kind: season`.

| Path | Role |
|---|---|
| `AGENTS.md` | Mandatory rules for AI agents, applied on every prompt. |
| `web/public/licenses/`, `web/src/lib/fontLicenses.test.ts` | The OFL `LICENSE` of each font package (`sora-OFL.txt`, `barlow-semi-condensed-OFL.txt`), served by the built site under `licenses/` as the OFL requires; the test keeps them byte for byte with `node_modules` and fails when `main.ts` imports a font without one (a font update that changes its licence: copy it again). |
| `LICENSE` | **All rights reserved**, © 2026 oreLINK (the GitHub account, never the owner's civil name; owner's choice, 2026-12-23): reading, forking on GitHub, running locally to evaluate or report a security issue, short quotes; nothing else without written permission; §4 lists the third-party parts that keep their own licences (photos, fonts OFL, `count.js` ISC, data, `config/reference/` ODbL, `config/rewind/` CC BY 4.0, packages), §5 contributions. Never replace it by an open-source licence without the owner. A new kind of third-party content goes in §4; the legal notice's `property` section links it (`test_licence_is_all_rights_reserved_and_linked`). `web/package.json` `UNLICENSED`, `pipeline/pyproject.toml` `LicenseRef-Proprietary`. |
| `SECURITY.md` | Security policy for outside reporters: private vulnerability reporting (on in the repository settings), aimed delays, scope, testing rules, supported versions, the measures in place (dependency audit, SHA-pinned actions, CSP, self-hosted GoatCounter script). Kept true when those change (AGENTS.md §1). |
| `TILES.md`, `docs/tiles/render.mjs`, `docs/tiles/*.svg` | The tile axes (scope, format, visual, kind), corner badges, fields and the inventory of every tile, with one mockup per value. Kept up to date with every tile change (AGENTS.md §1); the inventory and totals are checked by `web/src/lib/tilesDoc.test.ts`. The SVGs are **generated** by `node docs/tiles/render.mjs` (same mockup and example data for all; edit the script, never the SVGs). |
| `docs/kpi/README.md`, `current.md`, `future.md`, `current/<kpi_id>/<kpi_id>.md` (+ `screenshots/`), `future/<kpi_id>/<kpi_id>.md` | Laid out like `docs/features/` (its state pills in `docs/features/badges/`). `current/`: one folder per KPI of `kpis.yaml`, its page with the data from source to screen (config, request, parsing, maths, display, back, home page, failures, code map) and its screenshots; under the title a quote with the state pill (published; in test while its tiles are hidden: the Rewind KPIs), the date added and the pull request. `future/`: one folder per indicator of PROJECT.md "Future indicators" (73), a proposed snake-case id, its pill (specification, framing, idea), feasibility, question, data, and for framing ones why, approach, open questions, next step; it moves to `current/` when built. `current.md` / `future.md` are the indexes (four columns: name, pill, summary with the category emoji, date added; by state, then newest first). Templates in `docs/kpi/README.md`. Every KPI has a page (the sunset's with its v2 ideas); `pipeline/tests/test_kpi_docs.py` checks each KPI of `kpis.yaml` has its page and row in `current/` and nothing else is there, its pill follows the config (published when enabled in a shown filter or pinned), future pages have their row and an unused id, the pills match the rows, and the pictures a page shows exist. Season KPIs have no screenshot while the Rewind filter is hidden. Kept up to date with the KPI (AGENTS.md §1). |
| `docs/features/README.md`, `current.md`, `future.md`, `current/<id>/<id>.md`, `future/<id>/<id>.md`, `badges/` | The reference for the state and the working of every feature (KPIs excluded: `docs/kpi/`), one folder per feature like the KPIs. `current/<id>/<id>.md` (in the code: published, in test (on `main` but hidden or turned off: Rewind, Moods, the scored home mode, the forecast chart, styled titles), in development): pill, date added and pull request, At a glance, What the visitor sees (screenshots in `screenshots/`, 390 px, or KPI screenshots linked from `docs/kpi/`), How it works (mermaid and steps), Rules to keep, Run and test, History, Limits and next (links to `future/`), Code map. `future/<id>/<id>.md` (specification, framing, idea): pill, date added, feasibility (🟢 🟡 🔴), At a glance, Why, How it would work, Open questions, Next step (ideas the short form; a long plan in a folded `<details>`). The templates are in `docs/features/README.md`. `current.md` and `future.md` are the indexes: a legend, the counts, one table (four columns: name linking to the page, state pill, summary, date added; by state, then newest first; a non-breaking hyphen in the dates keeps them on one line on a phone). The pills are hand-drawn SVGs in `badges/` (one per state, no external service). A feature that changes state moves in the same task (AGENTS.md §1), its folder from `future/` to `current/` when its branch starts. `pipeline/tests/test_feature_docs.py` checks every folder has its page titled `# Feature \`<id>\``, each index lists every folder once sorted by state, the page's pill matches its row, and the pictures exist. PROJECT.md "Available now" / "Coming next" and README.md "Roadmap" summarise and link them. |
| `CLAUDE.md` | Imports `AGENTS.md` and `CONTEXT.md` for Claude Code. |
| `config/filters.yaml` | Level-1 chips of the filter bar, their `levels` (`subcategory`; time is not a level) and their `subcategories` (every KPI of a filter in exactly one); KPIs opt in with `filters: [id]` in `kpis.yaml`; `enabled: false` hides a filter on the site (`filters` of `lib/config.ts` keeps the enabled ones, `allFilters` all of them: tile themes still resolve from a hidden filter). The Mood filter instead has `levels: [mood_group, mood]` and a `moods` tree (sub-moods with `tomorrow_only`, moods with `kpis`; a KPI in several moods, no tag needed). Chip labels of the sub-categories: their `name`. |
| `config/periods.yaml` | `day_start` (06:00), `horizon_days` (7), `slot_days` (2: days with time slots), `days` (names of the named days), `badge_later` (day cell after `badge_days`: tone `weekday` / `weekend`), `reliability_caps` (`from_day`, `max`), `later_label` of day-grain periods (`{day}`), `badge_days` / `badge_tonight` (day cell of the time badge: short label + day tone), periods (time slots covering the ski day + `day` with `native_window`) with their labels per day (the period written out), `name` (the time slot in a word, the guide's legend of moments; the former `chip`, since there is no slot filter level), `badge` (short moment cell of the time badge; none for the whole day) and `tone` (its colour). Day-grain periods (`native_window`): `day`, `sunset` (06:00–22:00), `overnight` (06:00 → 06:00). |
| `config/rewinds.yaml` | Rewinds: season `start`/`end` (local days, included), massifs, season KPIs, its level-1 filter (no levels). |
| `config/rewind/<id>/<massif>.hourly.parquet`, `.json` | **Generated** by `bluebird rewind`, committed via PR: the season hour by hour (silver `season_hourly`) and the ranked payload the site bundles. Never edit by hand. |
| `config/pages.yaml` | `menu` (pages listed in the Menu view, GitHub repository link) and full-window pages (about, legal notice, privacy) with `{fr, en, es}` sections, links (`PageLinkUrl`: `https://` or one `mailto:` address) and built-in blocks. The legal notice is anonymous (owner's choice, 2026-12-23: article 1-1, II LCEN, contact `bluebird.deferral125@passmail.com`); never put the owner's name, address or phone on the site. |
| `config/*.yaml`, `config/stations/*.yaml` | Single source of truth for massifs, stations, KPIs, tiles, layout, sources. Human-edited. |
| `config/reference/<dataset>/<massif>.geojson` | **Fetched** reference data (pistes, lifts) written by `bluebird reference`, committed via PR. Never edit by hand. |
| `config/schemas/*.schema.json` | **Generated** by `uv run bluebird schemas`. Never edit by hand. |
| `pipeline/src/bluebird_pipeline/config.py` | Strict pydantic models for every YAML file + cross-file checks. |
| `pipeline/src/bluebird_pipeline/registry.py` | `Registry` class + `load_plugins()` autodiscovery of the 4 layer packages. |
| `pipeline/src/bluebird_pipeline/context.py` | `RunContext`: config, storage, `run_date` (= ski day), `run_id` (can be pinned), `period_instances()`, silver access, local-time helpers; `PeriodInstance`. |
| `pipeline/src/bluebird_pipeline/runner.py` | Runs layers in order; isolates failures per source / KPI / massif; `RunReport` with step reports; `run_gold_kpi` (gold fallback); `finalize`. |
| `pipeline/src/bluebird_pipeline/report.py` | `StepReport`, `ReportFile`, states `ok/partial/stale/down`, `worst()`. |
| `pipeline/src/bluebird_pipeline/bronze/` | `base.py` (`Extractor`, `BronzeRecord`, `BronzeBatch`, HTTP retry/throttle) + `extractor_*.py`. |
| `pipeline/src/bluebird_pipeline/silver/` | `base.py` (`Transformer`, `conform(frame, schema)`, `extra_datasets` + `transform_extra()`: more datasets written by the same silver step, `datasets()` lists them all) + `transformer_*.py` + `_open_meteo.py` parser. |
| `pipeline/src/bluebird_pipeline/gold/` | `base.py` (`Aggregator` with `compute(ctx, ref, period)`, `required_datasets` / `optional_datasets` and `uses_source` (season: `required_columns` and points), `KpiResult`, gold I/O, `read_gold`) + `aggregator_*.py` + `_ensemble.py` helpers. |
| `pipeline/src/bluebird_pipeline/diamond/` | `base.py` (`Displayer`), `models.py` (**frontend contract**: massif payload v3 (rankings carry `reliability`), manifest, status; each KPI carries its `source_ids`), `displayer_*.py`, `_payload.py` (`kpi_source_ids`: the sources feeding a KPI, from its aggregator), `_status.py` (status.json, manifest, job summary). |
| `pipeline/src/bluebird_pipeline/storage/` | `Storage` ABC, `LocalStorage`, key conventions in `keys.py`. |
| `pipeline/src/bluebird_pipeline/reference.py` | Reference data: `refresh_references()`, `load_reference()`, `missing_references()`. |
| `pipeline/src/bluebird_pipeline/rewind.py` | Rewinds: `run_rewind()` (bronze → committed hourly file → gold → committed payload), `load_season()`, `is_over()`. |
| `pipeline/src/bluebird_pipeline/geo.py` | `distance_m`, `path_length_m`, `offset` on `[lon, lat]` points (shared by layers). |
| `pipeline/src/bluebird_pipeline/bronze/_season_points.py`, `extractor_open_meteo_historical.py` | Deterministic Rewind sampling points (station, domain along pistes, off-piste ring) and the season archive extractor (2 requests per station). |
| `pipeline/src/bluebird_pipeline/gold/_whiteout.py`, `aggregator_whiteout_chance.py`, `aggregator_season_white_days.py` | White days: `SkiHours` (ski hours params; also the day-grain window of the KPIs with time slots, `day_or_slot`), `WhiteoutRule` (params shared by both KPIs), clear-sky radiation (`clear_sky_expr`), white hour rule; live probability (period `day`: today and tomorrow) and season count. |
| `pipeline/src/bluebird_pipeline/gold/_conditions.py`, `aggregator_{powder_alert,snowmaking,spring_snow,hard_snow,heavy_snow,easy_conditions,sunset,starry_night,sunny_slot,wind_chill,mild_day,chains,lift_wind,wind_slab}_chance.py` | Condition KPIs from the fetched ensemble: `member_table` + `share` (`_ensemble.py`); helpers wet bulb (snowmaking), wind chill, lapse-rate temperature (chains: road at the base elevation), `sunset_utc` (period `sunset`, native window 06:00–22:00). Tested in `tests/gold/test_live_conditions.py`. |
| `pipeline/src/bluebird_pipeline/bronze/extractor_meteofrance_bra.py`, `silver/transformer_meteofrance_bra.py`, `silver/_avalanche.py`, `gold/aggregator_avalanche_risk.py` | Avalanche danger: one `GET /massif/BRA?id-massif=N&format=xml` per `avalanche_massif` of the stations, key in the `apikey` header (env `METEOFRANCE_BRA_API_KEY`, never stored; 404 = no bulletin, 401/403 fails the source); `parse_bulletin` (dates in UTC, `RISQUE1` lower band, `EVOLURISQUE` and geographic split keep the higher level, `RISQUEMAXIJ2` → a `trend` row for the day after); the aggregator takes the level at the summit, a bulletin beats a trend (`medium`), `empty_ok` (no bulletin out of season = `ok`, also in `diamond/_status.py`). Real answer in `tests/silver/fixtures/meteofrance_bra_66.xml`. |
| `silver/_snow_cover.py`, `gold/aggregator_snow_depth.py` | Snow on the ground at the base and the top (`snow_depth_base`, `snow_depth_summit`, one aggregator, param `level`): the BRA transformer also writes `snow_cover` (`parse_snow_cover`: `ENNEIGEMENT` = the state on the morning of `DATE`, 1500/2000/2500 m × N/S, snow limits, seven mornings per bulletin; the latest bulletin wins per key); the aggregator takes the latest morning ≤ the ski day (≤ `max_anchor_age_days`), `depth_at` brings it to the level's elevation, then per ensemble member at `band` (mid for the base, summit for the top) adds `snowfall_factor` × the snowfall of hours at `snow_max_c` or colder at that elevation and removes degree-day melt (south more) up to the period's morning; median of both sides, rounded; no members (bulletin of that morning) = confidence high; `empty_ok`. Tested in `tests/gold/test_snow_depth.py`; demo rows from `demo_snow_cover` (`demo.py`). |
| `pipeline/src/bluebird_pipeline/gold/aggregator_millesime.py` | Millésime: rating of the day out of 100 (from `rating_floor` 50, whole numbers; caps 60–80; aggregator version 2) from other live KPIs. `MillesimeInputs` (role → KPI id), `MillesimeParams` (weights in %, adding up to 100; depth curve; caps), pure `depth_score`, `caps_of`, `rate_day` (tested in `tests/gold/test_millesime.py`; the demo end-to-end test checks the published rating against its published inputs); the aggregator builds its inputs' aggregators in `aggregate` and calls their `compute` per station and period; `config_errors` (inputs exist, enabled, live, with its periods), called by `checks.py` through the `Aggregator.config_errors` hook. |
| `pipeline/src/bluebird_pipeline/gold/aggregator_bluebird_day_chance.py` | Bluebird day: fresh snow over `lookback_hours` before `ski_start`, then ≥ `min_sunny_hours` sunny ski hours (`sunny_hour_expr`: total cloud and radiation vs clear sky). Period `day` only. |
| `pipeline/src/bluebird_pipeline/gold/aggregator_season_snow_depth_days.py` | Share of days whose daily mean snow depth over `points` exceeds `threshold_cm` (needs `snow_depth_m` from the ICON season source). |
| `pipeline/src/bluebird_pipeline/gold/_season.py`, `aggregator_season_*.py` | `SeasonAggregator`s (base in `gold/base.py`): season window, point totals, `longest_episode`. |
| `pipeline/src/bluebird_pipeline/diamond/displayer_rewind.py` | `DisplayerRewind` (`schedule = "season"`): `DiamondRewind` payload per massif. |
| `pipeline/src/bluebird_pipeline/demo.py` | Synthetic weather + `build_demo()` used by `bluebird demo`. |
| `pipeline/tests/` | pytest; `_factories.py` builds Open-Meteo payloads with the real key naming. |
| `web/src/lib/config.ts` | Imports the YAML at build time; `resolveLayout()`. |
| `web/src/lib/data.ts` | Fetches `./data/diamond/<massif>/latest.json` (schema 3) and `./data/diamond/status.json` (schema 1). |
| `web/src/lib/periods.ts` | Pure: ski day, slots of the payload, labels (`periodLabel`: `labels`, then `later_label` with `formatWeekday`), `dayBadge` (named days, then the short date `formatBadgeDay`, `weekend` / `later`), `reliabilityCap`, `expandTiles` (one instance per tile and period, `tileId` = configured tile), `stackTiles` (one `TileDeck` per configured tile: its periods as panels, day by day, whole day first, `start` = the chosen period; a Rewind tile one panel), `massifView`, `nextBoundary` (tested). |
| `web/src/lib/status.ts` | Pure: service status view (`statusView`, `worstState`, period labels), hides ended periods (tested). |
| `web/src/components/PageStatus.svelte`, `web/src/tiles/parts/BadgeStale.svelte` | `service_*` blocks of the "Service status" page (`config/pages.yaml`, rendered by `PageInfo`); values of an earlier refresh: an orange clock left of the time badge on the tile fronts (`iconOnly`, `--stale-mark`, named for screen readers), the "data from HH:MM" badge in the expanded tiles. |
| `web/src/lib/i18n/` | `core.ts` (pure: `LOCALES`, `LOCALE_NAMES`, `LOCALE_FLAGS`, `localizedFrom`, `sameInAll`), `i18n.svelte.ts` (reactive store), `fr.json`, `en.json`, `es.json`. |
| `web/src/lib/generated/` | **Generated** TS types (`npm run gen:types`). Never edit by hand. |
| `web/src/tiles/registry.ts` | Tile `format` → Svelte component (`xyz` → `ranking/TileXyz.svelte`, tested), `skeletonVariant`, `tileRows`, `TileProps` (`tile`, `kpis`, `panels`: `RankingPanel` = a `DeckPanel` with its `view` and `webcam`, `start`, `onopen`); `STATION_FORMATS` (`solo`, drawn by the station page, not by the registry). |
| `web/src/lib/stationPage.ts` | Pure, tested: the station page. `breakdownOf(tile, kpi, item)` (tile option `breakdown`, validated by `SoloBreakdown` / `_breakdown_errors` in `config.py`: the parts of a value as bars out of `max` with their weights from the KPI params, the `total` driver with the parts' weighted `mean` and the `floor` param, the cap (level from its `value` driver, reason) when the total is above the value, the `value` shown; the Millésime's pillars), `soloPanels(tile, kpi, payload, stationId, now)` (periods of the KPI not over, day by day, whole day first; per panel `TileTime`, massif `LiveView`, the resort's `RankItem`, rank, count, `verdictOf`, `bandOf` (a percentage rounded to the whole percent shown)), `effectStrength` (band → effect level 0..1, `cold` reversed; `wind`, `stake` and `summit_stake` follow `Band.at`, the shown value's position between the verdict bounds, from 0), `verdict_driver` (a driver, rounded, picks the band instead of the value), `soloTiles`, `splitsDays` / `dayStep` (on any `DayPanel`, solo or ranking; day jumps of the top half: next day's whole day, back to the start of the day then the day before), `searchKey` (accents, case, hyphens ignored; used by `lib/search.ts`). `stationTiles()` and `stationFlags()` are in `lib/config.ts` (`SiteStation` carries `name`, `elevation`, `countries`). |
| `web/src/components/PageStation.svelte`, `FlagCountry.svelte` | Station page (hero: `tilePhoto('leader', …)` with credit, `--hero-*` tokens, running up to the top of the screen under the logo (App passes `overPhoto` to `AppHeader`: no spacer, logo white with `--hero-logo-*` until `scrolled`, veil `--hero-top`; once the name has gone under the logo, `onheading(false)` → App `stationHeading` → `AppHeader` `station` / `stationShown`: an `.identity` glass island under the logo, massif (or its ski area) › short name › flags, lifted with the island when `compact`, decorative), flags, one line with the massif (a link to its ski area's page instead, prop `area`) then the elevation arrows; one row (`ChipBar` with `lead`): the date menu, a divider, the filter chips of the KPI view applied to the solo tiles (`stationFilterState` of `lib/stationFilter.ts`, pure and tested: filters with a solo tile, then their sub-categories; no Mood, no Rewind; props `chips`, `onfilter`; App's `stationPath`, kept for the visit, never stored, `stationView.solos` = the tiles shown and the index of the expanded tile; a spotlight on a filtered-out tile clears the path), then the alert capsule (`AlertCapsule`, no heading); grid of `TileSolo`; a ski area's page: `station` = `areaPlace(area)`, `members` its stations as a sideways row of `tiles/station/TileStation.svelte` cards between the hero and the tiles (photo under `--spot-shade-side`, short name, flag, a link; `--tile-station-w` × `--tile-station-h`)); a country flag (SVG FR/ES/GB/AD via `Flag.svelte`, emoji otherwise, named for screen readers). |
| `web/src/tiles/solo/TileSolo.svelte`, `TileSoloEffect.svelte`, `tileSoloScene.ts`, `tileSoloStake.ts`, `tileSoloBubbles.ts`, `tileSoloSunset.ts`, `tileSoloColour.ts`, `TileSoloExpanded.svelte` | Format `solo`, one height for all (`--tile-solo-h`): head (title left, time badge of the period shown right, the orange stale clock on its left), scroll-snap track of panels (one `<button>` each: value, verdict clamped to two lines, dots; opens the zoom), edge arrows centred on the tile (`inert` when hidden); when a day has several panels the tile is split in two halves of its height (`.split`): the top half jumps days (`.days`, a pointer layer over the panels, `touch-action: pan-y`, listeners added in an `$effect` so it has no role; a tap opens the zoom of the panel shown; `jumpDay` scrolls there instantly and animates the landed panel's children, so no skipped slot scrolls past), the bottom half scrolls the track natively; double-arrow buttons `solo.prevDay` / `solo.nextDay` centred on the top half (25 %), single ones on the bottom half (75 %), the special scale tile (`data-scale` fill, number with a small "/5" and the step name beside it, the step's sentence below; level 5 red with the chequer rising from the bottom right corner, `--scale-solo-fill`, also in the expanded box; a sheen (`--scale-sheen`) crossing it once under the text when it comes into view (`IntersectionObserver`) or another day is swiped in, none with reduced motion; the gauge `--scale-swatch` is in the expanded tile); the effect layer (`kind`, `strength` props; scenes per level from `sceneOf` (pure, tested), canvas particles drawn by `SoloCanvas`, seeded, eased between panels (snow: irregular flake sprites that turn and tumble, blurred flakes close to the eye, gusty `windAt`; sun and bluebird (`sun`: a sky less and less cloudy, photographic sun with `glare` streaks; `bluebird`: the same sky over snowy ridges with glints): `drawSky` paints the whole sky, grey to blue (`mix`), bloom and disc of the sun, snowy ridges (`ridgeLine`, drawn once per size), grey deck and cumulus sprites (`cloudSprites`, cached per palette, drawn at half size), beams, rays and spikes, lens-flare ghosts, haze, glints on the near ridge right of the dots; levels from per-band tables (`across`); `paintsSky` gives the text a shadow and white dots); colours read with `rgbaOf` (also 8-digit hex), all `--solo-*` tokens mapped by `sceneColours` (shared with the share image); `SoloCanvas.resize(w, h, ratio)` (screen ratio capped at 2 by default); cold: `drawPane` paints a frameless window pane (glass from `--solo-pane-1` to `-2`, reflections, a sweep of light) and the frost grown so far (`growFern` ferns, edge fog and ice grain, drawn once per `growth` step by `frostCanvas`; `growth` eases in about two seconds, a still frame shows it grown), sparkles at fern tips; wind: the bluebird sky (`drawSky`, clouds racing left at `breeze`) and `drawSock`, a windsock (`SOCK`: pole on the near ridge at `x` 0.85, left of the share button, hoop, five stripes lit as tubes along a Catmull-Rom line) whose cloth is simulated by `sockStep` (Verlet chain of `SOCK_POINTS` in 3D, fixed 1/120 s steps drawn interpolated (`sockPose`), symmetric bending of the filled part, weight, wind filling it from the hoop by `sock`, smooth `noise` gusts travelling down it, a slow swing towards the eye, tail flutter, straight filled part; `settleSock` for a still frame), streaks and snow blown off the crest moving left; snow on the ground (`stake`, `summit_stake`; scene fields `stake`, `depth`, `rime`): `StakeScene` of `tileSoloStake.ts` paints a red and white stake (`STAKE`: right of the text, clear of the swipe arrows and left of the share button (`right` 70px), leaning about its foot) buried by `stakeDepth`, the snow surface `stakeSurface` (pure, tested: shallower on the left under the text, dunes, a scour at the stake, never above its tip; `surfaceAt`), crust, grain pattern, ripples, shadows as gradients (no canvas `filter`: Safari), spindrift, glints, rocks and grass through a thin cover; at the summit a crest, rime feathers, an ice cap, icicles and a sliding shine scaled by `rime`; colours from `stakeColours` (`--solo-stake-*`, `--solo-drift-*`, `--solo-crest-*`, `--solo-rock-*`, `--solo-grass`, `--solo-ice-*`); sunset (`sunset`; scene fields `dusk`, `afterglow`, `overcast`, `broken`, `cirrus`, `shafts`, `venus`): `DuskScene` of `tileSoloSunset.ts` on a 358 × 172 design (`DUSK`), the landscape squeezed under the sentence (`HORIZON`, `onTile`): four ranges from seeded midpoint displacement (`ridgeLine`, `duskLandscape`, pure, tested), the main one cut into facets (spur from each peak, gully from each col, the face right of a peak lit), couloirs, the shade of the Earth climbing (32 s); clouds from `cloudTexture` (periodic fractal value noise, pure, tested; drawn once per size, tinted per colours, scrolled); rays as layered soft wedges (`screen`), the disc flattened and wavering, Venus, glints, a veil under the text; colours `duskColours` (`--solo-dusk-*`, pastel in light mode); `rgbaOf`, `fade`, `mix` live in `tileSoloColour.ts` (re-exported by `tileSoloScene.ts`, no import cycle); CSS sky, clouds and haze of the snow; `IntersectionObserver` pause, a still frame with reduced motion, `--solo-*` tokens, colours re-read on a theme change); the expanded tile (`TileSoloExpanded`, in the window `parts/TileExpanded.svelte`; header `--tile-expanded-hero-h` with the effect, place pill and tools on `--expanded-glass`, title, value, sentence, swiped like the tile; below: time badge and `slotWhen` date, description, facts grid (value or scale gauge, `panelRange` / `favourableScenarios`, reliability, rank), a scale's advice; "?" = `TileBack` over a blur; drawn by `App.svelte` outside the inert page). The track and arrows are `parts/tileTrack.svelte.ts` and `parts/TileArrows.svelte`, shared with the ranking tiles. |
| `web/src/tiles/solo/tileSoloStage.ts`, `tileSoloStageKit.ts`, `tileSoloStageSnow.ts`, `tileSoloStageGlide.ts`, `tileSoloStageSky.ts`, `tileSoloStageMountain.ts` | The thirteen painted scenes of the station page (TILES.md §2): `STAGES` (kind → factory and band count), `isStageKind`, `stageNumber` (the `stageKind` number of a `Scene`), `bandAt`, `coverBox` (the 358 × 172 design covering the tile, anchored bottom right; pure, tested), `StageScene` (built per kind, level and resolution, warmed up 80 steps, the former band fading out over 0.5 s through an offscreen layer, `drawOver` for the lens drops). `SoloCanvas` draws it between the streaks and the flakes (`setStage`), skips the windsock; `sceneOf` gives each kind its sky and flakes (`stageSceneOf`), `easeScene` snaps `stageKind` and `level`. The kit (`setResolution`, seeded `rnd`, gradients, ridges via `ridgeLine` of `tileSoloSunset.ts`, `alpine`, `spruce`, `fir`, grains…) imports only `tileSoloColour.ts` and `tileSoloSunset.ts` (no cycle). Paintings use fixed colours: the tile takes `data-appearance="dark"` (`[data-appearance='dark']` joins the dark token block of `tokens.css`). |
| `web/src/tiles/solo/tileSoloInk.ts` | The ink of the texts over a painted scene: `backdropOf` (WCAG luminance of the pixels over the card: mean, darkest and brightest tenths), `inkScore`, `pickInk` (`INK_CONTRAST` 4.5, `INK_SWITCH` 1.3, `strong` halo), `inkTile(root, shown, measure, parts)` sets `data-ink` / `data-halo` on the title, value, sentence, dots, arrows and share button (`TILE_INK_PARTS`; the expanded header passes its own); `clearInks`. Measured by `TileSoloEffect.backdrop(el)` (`SoloCanvas.backdrop`) when the effect calls `onsettle` (0.9 s after a scene, size or colour change); rules in `styles/base.css` (`body .painted [data-ink]`, tokens `--solo-ink-*`, `--solo-halo-*`, `--solo-icon-halo-*`); the share image picks the ink of the resort's name the same way. Pure parts tested. |
| `web/src/tiles/solo/TileSoloShare.svelte`, `web/src/tiles/solo/tileSoloShareRender.ts`, `web/src/lib/shareImage.ts` | Share button of a solo tile: the share icon alone (no glass) in a 32px `<button>` (`right: 26px; bottom: 6px`, just left of the arrows, text colour at 75 %) with `popovertarget` → a native `popover="auto"` menu (top layer, light dismiss, Escape, focus back), placed by `menuPosition` from `offsetWidth`/`offsetHeight` (never the animated box), growing out of the button's centre (`--origin`) on a `linear()` spring and folding back into it (`@starting-style`, `display`/`overlay` `allow-discrete`; a fade with reduced motion), Liquid Glass `--menu-glass` / `--menu-row` / `--menu-shadow`, two formats (`share.post` 4:5, `share.story` 9:16), status line (`role="status"`), a "Partager" button when the share was refused (`NotAllowedError`). `renderShare(host, content)` draws the image on a canvas: tokens read on the tile (`host`: appearance, `data-scale`), fonts awaited with `document.fonts.load`, the scene from `SoloCanvas` at `SCENE_SCALE` 3 (snow's CSS sky redrawn by `drawOvercast`; scale = level colour; light mode over a painted sky = a veil of `--bg`), icons, rosette and logo mark mounted off screen (`mount` + `flushSync`) and drawn as SVG images with computed colours (`svgImage`), wordmark drawn as text. A toned band (`band` of the content, `itemNote`): the value and unit (0.3 of its size) in `--band-ink-metal`, its medal and the `--band-chip` wash, as on the tile. Pure, tested: `SHARE_LAYOUTS`, `sceneBox`, `splitValue`, `cssGradient` / `gradientLine` (a CSS `linear-gradient` as a canvas one, same angle and line), `cssShadow` (`drop-shadow()` or box shadow → canvas shadow), `sourceLines`, `siteAddress`, `shareFileName`, `wrapLines` (balanced, no break before French punctuation), `fitSize`, `luminance`, `menuPosition`; `formatShortDate` in `lib/format.ts`. Then `navigator.share({ files, title, text, url })` if `canShare` accepts the file, else a download. |
| `web/src/lib/zoomChart.ts`, `web/src/tiles/solo/charts/` | **Not shown for now** (the useful data per KPI are being reviewed; `ChartForecast` is no longer mounted, the option stays validated). "Toute la prévision" of the expanded solo tile, after the tile option `chart` (validated against the KPI display and drivers by `_chart_errors` in `config.py`). Pure, tested: `chartOf`, `chartPoints` (time slots, else days; p10–p90 range, `verdict_driver` share, local hours), `chartDays`, `chartRefs` (thresholds of `display.bands`, named after the notable side from `visibility`), `chartScale` (nice ticks, reaching the next threshold beyond the data), `profileDays` / `profileScale`, `chartFacts`, `layoutX`, `columnPath`. Components: `ChartForecast` (heading + dispatcher, list fallback), `ChartValue` (`columns`, `range`; tooltip, legend), `ChartTimeline`, `ChartRings`, `ChartProfile` (elevations of `siteStations`); tokens `--chart-mark`, `--chart-sun`, `--chart-chosen`; marks and day captions are buttons that choose the period shown on top. |
| `web/src/tiles/parts/BadgeTime.svelte` | Time badge of live tiles (1.375rem): day cell (`--when-<tone>`, white) + soft moment cell (`--tone-<tone>-*`, icon `TONE_ICONS`; tinted glass on an image), or the day alone (whole day, "Cette nuit"); `aria-hidden` (the title carries the period in a visually hidden span). First in the corner stack of `full`/`banner`, on the badge row of `compact`, and in the "Quand ?" section of `TileBack` (with the exact date from `slotDates`). |
| `web/src/tiles/ranking/TileRanking.svelte`, `TileFull.svelte`, `TileBanner.svelte`, `TileCompact.svelte` | The ranking tile, one component for the three formats (the format files only render it with their `format`): head (title or styled title, rosette; badges stacked on the right: time badge of the panel shown, fading, with the orange stale clock on its left, then LIVE / Rewind), one panel per period of its `TileDeck` (`panels`, `start`), a scroll-snap track with `TileTrack` and `TileArrows` (split by day like the solo tiles); each panel is one `<button>` (podium: the leader's value large via `splitValue`, short name, dots; ranks 2–3 below; a scale level on its colour block on its own line, the name and dots under it (`.lead.stacked`, also in the expanded tile), rows with small squares), a tap calls `onopen(panel, box)`. `full`: image (`TileMedia`) behind everything with `--image-shade`, rows on `--podium-glass-*`; `banner`: image band `--tile-banner-h` (the card less `--tile-banner-rows-h` 7rem) with head and leader, two 3rem rows below; `compact`: no image, `--tile-compact-h` (= solo height), a scale KPI fills it (`data-scale` of the leader). Image and theme from the opening panel. |
| `web/src/tiles/ranking/TileRankingExpanded.svelte`, `web/src/tiles/parts/TileExpanded.svelte` | Expanded ranking tile, opened by a tap on a ranking tile (App `rankZoom`, drawn outside the inert page): header with the tile's image and shade, place pill (chosen place levels), per period the title (no time badge: the only one is beside the date below), leader's value (a toned band: in its metal with its medal beside it, `BadgeMedal onImage`), name, dots and the KPI's sentence (`verdictOf`), swiped with `TileTrack` / `TileArrows`; below the time badge, `slotWhen` date, stale / Rewind badge, "Classement complet" + count, every `TileRankingRow`; "?" = `TileBack`. `TileExpanded` is the window shared with `TileSoloExpanded` (no `explanation` = no "?"; `close()` exported to shrink it back from the content): backdrop, solid `--surface` frame, FLIP morph (Web Animations API, `clip-path` from the tile's box plus a translation; `[data-fade]` and `.edge` fade in after; played back by `close()` before `onclose`; a fade with reduced motion), scroll lock, focus back to the opener (`$effect.pre`), Escape, "?" (`explanation` snippet over a blur, back button) and ×. |
| `web/src/tiles/ranking/TileTitleStyled.svelte`, `web/src/lib/titleStyles.ts` | Styled title of a `full` or `banner` tile (`title_style`, TILES.md §3), in Sora, no animation. **Turned off**: no tile sets `title_style` (every tile shows its icon and plain title); kept for a later design proper to each KPI. `full`: editorial title, `danger_sign` = small capital line after a small yellow danger sign, then the strong word in Sora 800 2.125rem (`splitSignTitle`, pure, tested); `sunrise` = the word large, white warming to gold. `banner`: the standard title led by the emblem (danger sign, rising sun); `TileRanking` draws the 6 px edge under the image band (`.edge-line`: hazard stripes, dawn gradient). Tokens `--title-sunrise-*`, `--title-sun-glow`, `--title-sign-bg` / `-ink`. |
| `web/src/lib/webcams.ts`, `web/src/tiles/parts/BadgeLive.svelte` | Pure, tested: `liveWebcam(tile, view, now, stationWebcams)` (tile `webcam` rule: period in progress, leading station's webcam at one of `positions`, probability ≥ `min_probability`); the LIVE badge, a real `<a>` (new tab) in the top left corner of `full`/`banner` tiles, `--live-bg`/`--on-live` tokens. `stationWebcams` comes from `lib/config.ts` (`webcams` of the stations files). |
| `web/src/lib/kpiView.ts` | **One view of a KPI for every tile**: `liveView` (after the KPI `display`: percent, median value with band note and medal `tone` (`bandAt`), or levels; `reliability`, drivers) / `seasonView` (Rewind values, bars vs best), `viewFor()` (App), `itemLabel`, `rewindOfKpi`, `bandRanges` (the toned bands of a `value` display, best first, with bounds and sentence, for "?"), `groupSkiAreas(view)` (a live view with each ski area of 2+ ranked stations as one `RankItem` at the place of the station picked by the KPI `domain` (`max` / `min`), `stationId` = area id, `area {via, members}`, the area's name injected into `stations`; used by App's decks and by `soloPanels` for an area id), `stationCount` (an area counts its stations). Tiles never read payloads directly. |
| `web/src/tiles/tileModel.ts`, `summary.ts` | Shared by every ranking format and both kinds: `tileModel` (podium `top` of `PODIUM` = 3, photo (`visual: photo`), scene, skyline, theme (`TILE_THEMES`, from the Rewind's filter), Rewind badge, stale time, empty message); `itemSummary` (spoken summary of a station). |
| `web/src/tiles/parts/TileMarquee.svelte`, `tileMarquee.ts` | A resort's full name on one line, scrolling in a continuous loop when wider than its box (TILES.md §9 "Long names"): measured with `offsetWidth` / `clientWidth` (`overflows`, pure), cycle `marqueeDuration` (35 % still, one eased slide by width + `MARQUEE_GAP_EM`, ~60 px/s), a copy out of the flow (`aria-hidden`), a right fade on the box and a left fade on the leaving name only (a mask on `.leaving` moved by `shift` in step with `slide`, both by `--marquee-distance`; the arriving copy is never faded; `--marquee-fade-start` registered in `base.css`), one shared `ResizeObserver` and `IntersectionObserver` (module script), restarts when it comes into view, still with reduced motion. Used by `TileRanking`, `TileRankingExpanded`, `TileSpot`, `TileStation`, `AppHeader`'s island. Tested in `tileMarquee.test.ts`. |
| `web/src/tiles/parts/TileValue.svelte`, `BadgeMedal.svelte` | `TileValue`: a value label in three sizes: whole part, decimals at half size, unit far smaller (`--value-unit-size`, 0.3em; 0.45em in the value pills of `BadgeValue`, which uses it for a band with a `tone`) (`splitDecimals` + `splitValue` of `lib/shareImage.ts`); the values of a band with a `tone` (Millésime: solo tile and its hero, leader of the ranking tile and of the expanded ranking), coloured by the parent (`--band-metal` on images, `--band-ink-metal` on plain cards). `BadgeMedal`: the band's name on a medal beside the value of the solo tile and its expanded header (`--band-ink-medal*` first, then `--band-medal*`) and, with `onImage` (photo colours only), of the header of the expanded ranking. |
| `web/src/tiles/parts/BadgeRewind.svelte`, `web/src/tiles/parts/BadgeValue.svelte` | Corner badge ("REWIND 25/26") and the value pill of ranking rows ("82 %", "4,43 m"). |
| `web/src/lib/official.ts`, `web/src/tiles/parts/TileOfficialNote.svelte` | The official note of a `certified` KPI in both expanded tiles (under the date, outside the panel buttons) and the issue stamp of the share image: `officialIssue(kpi, entries)` (latest valid ISO of the driver `certified_source.issued_driver`, `null` when not certified or no driver), `issueParts` (`formatShortDateInline` + `formatTime` in the massif's timezone, local day), `withIssue(lines, stamp)` (every source line stamped, so the drawn or shrunk one keeps the date). Strings `official.issued`, `official.undated`, `official.prevails`, `share.issued`. Generic: no KPI-specific code (invariant 18). Tested in `official.test.ts`. |
| `web/src/tiles/parts/BadgeCertified.svelte` | Blue rosette of a tile whose KPI is `certified` (value relayed as is from an official source); `--verified-*` tokens; right after the title of a ranking tile and of the expanded tiles; `TileBack` adds the "Certifié" box (with the KPI `certified_source`, new tab), the scale `steps` with advice, and the official reliability text (no scenarios line when `members` is 0). Scale levels colour level squares, bars and pills through `data-scale` (`--danger-*` tokens, `base.css`). |
| `web/src/tiles/parts/ReliabilityDots.svelte` | Three reliability dots for a `reliability` level (`low`, `medium`, `high`); colours via `--dot-on` / `--dot-off`. Used by the podiums, the ranking rows, the solo tiles, the explanation. |
| `web/src/tiles/parts/TileBack.svelte` (bands of the medal tones: "Que veut dire la note ?"), `tileTrack.svelte.ts`, `TileArrows.svelte` | `TileBack`: the explanation of a tile, shown by "?" of the expanded tiles: one section each for description, time window, method, reliability, update, sources (only its KPI's: `kpiSources` of `lib/kpiView.ts`), photo credit. `TileTrack` (generic over `DayPanel` of `lib/stationPage.ts`: index, `measure`, `show`, `step`, `jumpDay`, `daySwipe`, `split`, `prevDay` / `nextDay`) and `TileArrows` (day layer, double and single arrows, `ontap`; the arrows flash 0.9 s every 5 s with a glint, `edge-hint` / `edge-glint`, kept on hover/focus, still with reduced motion): the swiped periods of the solo and ranking tiles and of their expanded headers. |
| `web/src/lib/transitions.ts` | `arrive` / `leave` tile transitions, `rise` for sheets, and `motion()` (reduced-motion aware). |
| `web/src/lib/photos.ts`, `web/src/assets/photos/` | Banner photos `<massif>/<station_id>/<station_id>_<n>.*` (tile `visual: photo` draws one of the leading station at random per page load; `scene` = none; a ski area falls back to its stations' photos, `pickPhoto(…, fallbackIds)`) and `credits.yaml`. |
| `web/src/components/AppNav.svelte` | Navigation (README.md "Navigation bar and views"). Phone: a Liquid Glass capsule of three tab links (Spot, KPI, Menu; `TAB_ROUTES`) (312 px at most) and a round search link 8 px after it, the pair centred on the screen; a glass `.lens` under the current tab (`--lens-at`, a third of the capsule each) moved by `bubble` (Web Animations API: lift, stretch along the way, overshoot, settle, `.glint`; the new icon pops; grows in place back from the search, `pop` of the search button), squeezed by `press` on the current tab; a tap leads back to the tab's own view, `tabTap` of `lib/routes.ts` (Spot or KPI page from a station page, Menu from its pages and the list of all resorts), or scrolls smoothly to the top when already there; App draws it outside the inert page (`.nav-layer`), above a Menu page sheet on a phone (`over-sheet`), inert under the expanded tiles; `compact` (from App, like the header's island) shrinks it to the current tab and a smaller search; hidden while typing in the search on a touch screen (`typing`). From 1024 px: a glass rail on the left (search with ⌘K / Ctrl K, the three tabs, a fold button; `narrow` bindable = icons only, `--rail-w` / `--rail-w-narrow`). Tokens `--nav-glass`, `--nav-active`, `--nav-lens-rim`, `--nav-shadow`; still with reduced motion, opaque with reduced transparency. |
| `web/src/components/PageStations.svelte`, `PageSearch.svelte`, `PageMenu.svelte` | The views of the bar (routes `search/`, `menu/`, and `stations/` and `favorites/`, sub-views of Menu: `tabOf` gives `menu`, header back button to Menu; shared `.view*` classes of `base.css`). Stations ("Toutes les stations"): one foldable section per massif, folded by default (unfolded ids in pref `stations`, `open:a,b`; a value without the prefix, the former folded list, is ignored), resorts and ski areas in alphabetical order of the name shown (`stationSections` of `lib/stationList.ts`, pure and tested, `Intl.Collator` of the site's language; a ski area a link to its page, its stations nested under it, sorted too), rows = links (`placeRoute`) with `stationFlags` (no search). Search: a large field (autocomplete, autocorrect, autocapitalize off, `spellcheck=false`, `enterkeyhint=search`: smallest phone keyboard), focused on mount; the ten recent choices (pref `recent`) when empty, else grouped results with `<mark>`; Enter picks the first; `onchoose(target)` → App `choose`. Menu: first "Toutes les stations" (one row "Stations par massif" with the resort count, a link to `stations/`; the massif names are on that list), "Favoris" (one row with the count, a link to `favorites/`), "Docs" (`menuDocs`: a doc icon, the title, a chevron), then appearance and language segments (`#menu-theme`, `#menu-language`), the `menu.pages` list (a state dot on `status`), the GitHub link. `Flag.svelte`: SVG flags with `--flag-*` tokens (no emoji: Windows shows letters). |
| `web/src/lib/lastView.ts` | Pure, tested: the start page and the last view seen. `StartPage` (`spot` default, `kpi`, `last`; pref `start`, `readStartPage`, chosen in `PageMenu`), pref `view` (`{path, tab}`; never the search view nor a page sheet: the view under it). `writeLastView` (App `$effect`), `readLastView`, `startView(current, fresh, last, start)` (only at the home address in a fresh history entry, `history.state == null`: App then `router.go`es the KPI view or the last view over home and restores its tab). Place (`geo`) and filters (`filter`) are separate prefs. |
| `web/src/lib/spot.ts`, `web/src/components/PageSpot.svelte`, `PickerReach.svelte`, `PickerDay.svelte`, `lib/dayChoice.svelte.ts`, `web/src/tiles/spot/TileSpot.svelte`, `TileSpotHero.svelte`, `TileSpotRank.svelte` | The Spot page (§1 "Spot", README.md "Spot page"): pure helpers (tested in `spot.test.ts`), the page (controls row, warning band in `data-scale` colours, hero, rows under a title in a gradient (the section's `tone`, `--section-<tone>` → `--ink`, the favourites `gold`, no icon, TILES.md §9 "Section titles"; the first row `.lead` 14px further from the hero): sideways scroll-snap on every screen, prev / next `.glass-round` arrows from 768 px with a mouse (`edges` per row, disabled at the ends), each row its top `per_section` (10) by `rowCards`, a card with its big rank number over its top left corner (`TileSpotRank`: SVG text placed in em, `--spot-rank-size`, rising `--spot-rank-rise` above the card (the `li.ranked` padding) and leaning `--spot-rank-lean` left of it, cards `--spot-rank-gap` apart (`.row.ranked`; `slide` reads the row's `column-gap`), `--bg` fill, `--spot-rank-stroke`; `TileSpot` `ranked` drops its rank chip), "Tout voir" = every card in an auto-fill grid of `--tile-spot-w` columns, turned off by `see_all: false` (button not drawn, code kept)), the starting point menu ("Autour de moi" with its locate icon, then the cities) and the longest drive menu (`radius_options`, pref `drive`), the cards (photo `tilePhoto('leader')` under `--spot-shade`, rank and drive chips on `--podium-glass-solid`, value in the band metal with its photo medal, verdict, dots; an `<a>` to the station page). Config `spot` of `layout.yaml` (`SpotPage`, `_spot_errors` in `config.py`); sizes `--tile-spot-w`, `--tile-spot-h`, `--tile-spot-hero-h`, `--spot-shade(-side)`, `--spot-open-*` (`base.css`). `SiteStation.position` (lat/lon) feeds the drives. |
| `web/src/lib/alerts.ts`, `web/src/tiles/alerts/AlertCapsule.svelte`, `AlertIcons.svelte`, `AlertsExpanded.svelte` | Alerts (README.md "Alerts"): pure, tested `alertQuantity`, `levelOf` (0 none, 1 warning, 2 danger; low reliability lowers a danger), `spotAlerts` (candidates, worst first), `stationAlerts` (a ski area: worst station, `via`), `dangersOf`, `frontAlert` + `ALERT_FRONT_MS` (the family in front of the capsule), `alertGauge`, `alertValue` (a resort's value as its tile writes it, "4/5", for the alerts window); the capsule of the Spot and station pages (`AlertCapsule`, items `{family, level, count?}`: a round per family, the raised ones widening in turn to their name, `count` a corner badge kept in front (Spot: resorts concerned; a ski area: `rows` of `stationAlerts`, its stations at a warning or a danger; one resort: none), tighter below 390 px, the front one shrinking with an ellipsis rather than leaving its box, `onopen(family, rect)`), the danger rounds of the Spot cards, the expanded view (`TileExpanded`, the tapped family alone on both pages; Spot and a ski area: the resorts concerned as rows → `ongo`; one resort: gauge; station and area: "Aller à la tuile" → `ontile` after the window shrinks; App `goToAlert`, spotlight `{solo}`). Tokens `--alert-*`. |
| `web/src/lib/favorites.ts`, `favorites.svelte.ts`, `web/src/components/FavoriteToggle.svelte`, `PageFavorites.svelte`, `web/src/tiles/parts/BadgeFavorite.svelte` | Favourite resorts and ski areas: pure `favoriteKey`, `parseFavoriteKey`, `readFavorites` (known keys only, no duplicates), `writeFavorites`, `toggleFavorite` (tested); the store `favorites` (`keys`, `has(massif, id)`, `toggle`, pref `favorites`); the 44 px star button of the station page hero (`aria-pressed`, a status line for screen readers, a pop); the filled star mark (`--favorite`, `--favorite-mark` on images, `silent` where the name is said elsewhere). Spot row: `spotFavorites` in `lib/spot.ts`, `favoritePayloads` in App. |
| `web/src/lib/search.ts` | Pure, tested: the global search. `buildSearchIndex` (stations; live KPIs of a shown non-mood filter, target = that filter; theme and locale settings; pages and each section), labels and terms in the three languages (a word of any language finds it), `searchIndex` (score 0–3 on `searchKey`, grouped by kind, `GROUP_LIMIT`), `highlight` (match mapped back to the original text), `readRecents` / `pushRecent` / `recentEntries` (`RECENT_LIMIT` 10). App `choose(target)`: station → its page (tab Menu); KPI → filter path `[filter]`, home, the deck outlined (`.spotlight` of `base.css`, found by its DOM id); theme / locale → applied, Menu with the row outlined; page → `router.openPage` then the section scrolled into view. |
| `web/src/lib/theme.ts`, `theme.svelte.ts` | Appearance: `THEMES` (`system` default, `light`, `dark`), `THEME_ICONS` (`sun-moon`: a sun and a moon split by a slash; `sun`, `moon`), `parseTheme`, `applyTheme` (`data-theme` on `<html>`, removed for `system`; `theme-color` metas follow a forced mode), pure and tested; reactive store `theme` (preference `theme`). `index.html` applies the stored mode before the first paint. |
| `web/src/components/AppMenu.svelte`, `AppMenuOption.svelte` | The glass pill and its menu shared by `PickerPlace`, `PickerReach` and `PickerDay` (`foot` receives `close`; `tint`: a CSS colour filling the pill, text `--when-ink`, no glass, eased 0.45 s: the date menu's day colour): a native `popover="auto"` (top layer, light dismiss, Escape, focus back), placed under the pill by `menuPosition(…, { align: 'start', prefer: 'below' })` of `lib/shareImage.ts` from `offsetWidth`/`offsetHeight`, grown out of it on a `linear()` spring (`@starting-style`; a fade with reduced motion), closed by a scroll or a resize; props `label`, `heading`, `width`, `size` (`small` 2.25rem in the header, `medium` 2.5rem on the Spot page), snippets `pill`, `head` (in place of the heading line, which stays the menu's hidden name: the month of the date menu), `children(close)`, `foot`; the menu grid has one `minmax(0, 1fr)` column; the chevron turns while open; `--menu-glass` / `--menu-row` / `--menu-shadow`. `AppMenuOption`: a row (`lead` icon round, name followed by the `badges` snippet (the massif flags of `PickerPlace`), hint, check when `pressed`, `busy`, `dense` 44 px). |
| `web/src/components/AppHeader.svelte`, `PickerPlace.svelte`, `web/src/lib/compactHeader.ts` | Header (README.md "Header, logo and language"): the logo (`AppLogo` scale 1.12, an `h1` when the bars are shown) centred in a fixed `.top` (white over the station photo with `overPhoto`, no spacer then), inside a `.lockup` that shrinks (`scale(0.6)`) over its glass `.island` when `compact`; `.edge`, a fixed gradient of `--bg` under it when `scrolled` (scaled taller when the floating row shows); a spacer `--header-h`; on the KPI view (`bars`) the fixed `.float` row under the logo (`--header-float-top`, lifted with the island when `compact`; the spacer grows to start the page under it): a `ChipBar` with `floating` (glass chips) whose `lead` snippet is the place pill (`PickerPlace`: pin, the massif shown, chevron turning up while open; a native `popover` menu under it, left edges aligned, `menuPosition(…, { align: 'start', prefer: 'below' })` of `lib/shareImage.ts`, Liquid Glass `--menu-*` tokens, closed by a tap outside, Escape, a scroll or a resize; a choice calls `onplace(massifId)`, App `choosePlace`, pref `geo`); not on the other views (`bars` false); on a station page, the resort's `.identity` island takes that place once its name has scrolled away (`stationShown`, the `.edge` fade reaching below it like the floating row's), and a round glass back button `.back` sits left of the logo (`onback`, App: `router.back(TAB_ROUTES[tab])`; `header.back`). `compactHeader.ts`: `nextScrollState` (shrink after 12 px down below 96 px, grow after 12 px up; anchor = lowest point while open, highest while shrunk), pure and tested; App keeps one `compact` and `scrolled` for the header and `AppNav`. Transforms and opacity only (`--ease-spring`, `--ease-out-soft`). |
| `web/src/components/ChipBar.svelte`, `AppLogo.svelte` | Scrollable chip bar, the filter chips of the header (glass pills 2.5rem, 0.9375rem 600, icon 18 px; options with `pressed`/`removable` (×), `resetScroll`, `floating` (Liquid Glass chips of the floating row, 2.25rem), `lead` snippet drawn first, chips grow in and slide with `animate:flip`), logo (goggle mark + wordmark; phase of the day of the first massif's timezone, checked every minute). |
| `web/src/components/AppLogoMark.svelte`, `web/src/lib/timeOfDay.ts` | Ski goggle mark (three-quarter view): only the lens gradient changes, tokens `--logo-lens-<phase>-<1..3>` (`--logo-frame`, `--logo-glare`); pure `dayPhase(now, timezone)` (dawn 06, day 09, dusk 17, night 20), tested. |
| `web/public/favicon.svg`, `web/public/apple-touch-icon.png`, `web/public/manifest.webmanifest`, `web/public/icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `web/scripts/apple-touch-icon.svg`, `icon-maskable.svg`, `web/scripts/make-apple-icon.sh` | Static copies of the `day` mark: favicon, and the home-screen icons rendered from their SVG sources (headless Chrome + `sips`, macOS; the maskable one with a smaller mark inside Android's safe circle). The web app manifest (installable: `start_url`/`scope` `./`, standalone, those icons; linked from `index.html`, base added at build; no service worker yet). `src/lib/brandIcons.test.ts` checks shapes, day colours, links, the manifest and its icons stay in sync with `AppLogoMark.svelte`. |
| `web/src/lib/csp.ts`, `web/vite.config.ts` (`bluebird-csp`) | Content-Security-Policy of the built site (README.md "Content-Security-Policy"), invariant 28: `inlineScripts`, `scriptHash` (SHA-256), `goatCounterOrigin` (from `data-goatcounter`), `contentSecurityPolicy(html)`, `withCsp(html)` (a `<meta http-equiv>` right after `<meta charset>`, refused twice or without charset); the plugin applies it at build only (`apply: 'build'`, `transformIndexHtml` `order: 'post'`), the prerendered pages copy it. Node only (`node:crypto`), never imported by the site. Tested in `csp.test.ts` against the real `index.html`. |
| `web/src/lib/analytics.ts` | Pure, tested: GoatCounter views (`viewCounter(api, title, clock, allowed)`: a path counted once it has stayed `SETTLE_MS`, never twice in a row, the referrer only on the first view, retries while `count.js` loads, nothing while `allowed()` is false; `goatCounter()` reads `window.goatcounter`; `COUNT_PREF` / `COUNT_OFF` / `countAllowed`: the refusal stored in pref `count`). App feeds it `pathOf(router.route, '/')` and `countAllowed(readPref('count'))`. The script tag is in `index.html` (`no_onload`, `src="/vendor/goatcounter/count.js"`, no script from another origin), checked by `analytics.test.ts`, which also checks the copy `web/public/vendor/goatcounter/count.js` byte for byte (`COUNT_JS_SHA384`, `COUNT_JS_FETCHED`), its ISC header and that it sends the screen width only; refreshed by `web/scripts/update-goatcounter.sh` (never edited by hand). A change to what is sent goes with the `audience` section of the privacy page (`config/pages.yaml`). |
| `web/src/lib/homeFeed.ts` | Pure, tested: the "home page" of the KPI view (`/kpi/` with no filter; the site's home is the Spot page). `homeFeed(resolved, payload, now, { config: layout.home, only, rankAt })` → pinned instances, then (`mode: layout`) every other live tile of `resolved` in its order on its first day-grain instance (placeholders while loading: pinned then the layout's live tiles), or (`mode: scored`) alerts, then the others by visibility score (`visibilityOf`: priority × `impactOf` (top-`top` mean of the place vs `floor`/`strong`, both directions) × `relevanceOf` (ski day clock `skiClock`/`clockOf`, `stepFactor`; slots current/next/later, today steps per day-grain period, tomorrow steps, `early_alerts`) × `reliabilityOf`), one per KPI, diversity among the first ones, `limit`; fallback when nothing is significant; `mode: fixed` = pinned + fallback. `moodFeed(…, { kpis, tomorrowOnly })`: a mood page, every KPI once (best period), alerts, significant by score, then the others by priority; no pin, no diversity, nothing hidden; `tomorrowOnly` keeps tomorrow at any hour. Defaults mirror `HomePage` in `config.py` (`DEFAULTS`). Never displayed. |
| `web/src/lib/filterLevels.ts` | Pure, tested: `filterState(path, …)` → chips, tiles, tile instances of the filter path and `decks` (one per configured tile, `stackTiles`: `byClock` unless the date menu names a later day or a `tomorrow_only` sub-mood is pressed, ) (home = `homeFeed` of `lib/homeFeed.ts`), `LEVEL_KINDS` (`subcategory`: options + match; a single sub-category is skipped), `isDayGrain` (grain rule: only day-grain instances are chosen, the time slots are panels), `nextPath` (tap = choose, tap a chosen chip = remove it and the levels after), `moodState` (the Mood filter: sub-mood and mood chips with icons, then `moodFeed`), `readFilterPath` / `writeFilterPath` (the whole path in `localStorage` `filter`, joined with `/`, up to 3 levels; an old level-1 value reads the same, a time slot of the former slot level is dropped). |
| `web/src/lib/geoLevels.ts` | Pure, tested: the place of the KPI view, one massif. `placeGroups(massifs, siteStations, continents, chosen)` → the massifs of the place menu (`PickerPlace`) grouped by continent (a group without heading below two continents with massifs), each with its station count and `countries` (`massifCountries(massifId, stations)`: each resort's `country`, FR by default, and a cross-border area's `countries`, by number of resorts then first appearance; flags after the name, `FlagCountry` via the `badges` snippet of `AppMenuOption`), the chosen one marked; `readGeoMassif(stored, legacy, massifs)` (preference `geo`: the massif of a former path such as `pyrenees/grand-tourmalet` is kept; else the former `massif` pref, else the first massif); `flagOf` (ISO code → flag emoji). `stationCountries` (`lib/config.ts`) feeds the flag of `shortName` in `lib/kpiView.ts`. |
| `web/src/components/AppSheet.svelte` | Generic full-window sheet (Liquid Glass, a round glass back button `.glass-round` left of the title, rises from the bottom), opened through `sheets` of `lib/router.svelte.ts` (`/<id>/` in the address, back gesture closes; a page opened by a link sits over the Menu view, so back leads there). Reuse it for any future over-page. |
| `web/src/lib/routes.ts`, `web/src/lib/router.svelte.ts`, `web/scripts/prerender-routes.mjs` | Addresses (invariant 11): `parsePath` / `pathOf` (pure, tested; home `<base>`, station `<base>stations/<massif>/<station>/` (also a ski area: App tells them apart with `skiAreaOf`), area `{kind: 'area'}` and a station of an area `<base>stations/<massif>/<area>/<station>/` (`area` field), canonical address `placeRoute` of `lib/config.ts` (App `router.replace`s any other), page `<base><page>/`; `RESERVED_SEGMENTS` = `RESERVED_PATHS` of `config.py`, tested), the router (`router.view`, `router.go`, `router.follow` for `<a>` clicks, `router.replace`, `router.back(fallback)` (the back button: `history.back()` when the entry was pushed by `go`, marked `{ pushed: true }`, else `fallback` in its place; pure `backStep`, tested); `sheets.open/close/current`; former `#<page>` links rewritten; scroll restored on back; routes `stations/`, `search/`, `menu/` too; `NavTab`, `TAB_ROUTES`, `tabOf(view, from)`: the tab of a view, a station page keeping the tab it was opened from) and the build step writing one `index.html` per station, page and view, plus `404.html`. App sends an unknown station or page home and keeps the tab title in step. |
| `web/src/components/PageInfo.svelte`, `PagePrivacyData.svelte`, `PagePrivacyCount.svelte` | A `pages.yaml` page in an `AppSheet` (blocks `data_sources`, `photo_credits`, `local_data`, `audience_choice`, `service_*`); `audience_choice` (privacy page, `PagePrivacyCount`) is the toggle button (`aria-pressed`) writing or removing pref `count` = `off` (`removePref` of `lib/prefs.ts`); `local_data` (privacy page) lists the `localStorage` preferences (`PREF_KEYS`, `storedPrefs` in `lib/prefs.ts`) and deletes them (`clearPrefs`: only `bluebird:` keys), then reloads (no footer since 2026-12-19: the pages are in the Menu view). A new preference key goes in `PREF_KEYS`, its label in `PagePrivacyData.svelte` (`localData.*` strings) and the privacy page text. |
| `web/src/docs/PageDoc.svelte`, `DocVisual.svelte`, `DocTileParts.svelte`, `DocInstall.svelte`, `DocPrompt.svelte`, `web/src/lib/docs.ts` | Docs (README.md "Docs"): `docs` of `config/pages.yaml` (`Doc`, `DocPage`, `DocVisual`, `DOC_VISUAL_NEEDS`, `_doc_errors` in `config.py`; `docs`, `menuDocs`, `firstVisitDoc` of `lib/config.ts`). `PageDoc`: full window opened like a page (`sheets`, `/<doc id>/`, prerendered), centred title, back button, "Passer" on the `first_visit` doc, a horizontal scroll-snap track of pages (others `inert`; visual in `--doc-visual-h`, `--doc-visual-short-h` for `SHORT` visuals), prev / dots / next ("C'est parti" or "Fermer" last), ← → Escape. `DocVisual`: every `visual` drawn with the real parts and today's payload (ranking tiles scaled by `fitted` to the box width, solo tiles, Spot hero, alert capsule, rows, time badges, crus…); `DocTileParts` (the former `PageGuide`): example front and back with numbered marks (`marks`). `DocInstall`: the phone screen of the `install` visual (`screen.kind`: bar, sheet, popup, ios_add, android_add, home; `--install-*` tokens). A doc with `platforms` (`DocPlatform`, `DocBrowser`, `numbered`): `PageDoc` draws platform and browser toggles under the title, opens on `detectDevice(userAgent)` through `docChoice`, shows `docPages` with `docPageTitle` (step numbers); the open `$effect` sets the choice in `untrack` so a toggle is not undone. `DocPrompt`: the first-visit card above the bottom bar, pref `intro`; a 10 s ring around "Non merci" (`CLOSE_AFTER_S`, `animationend` answers no; paused on hover or focus). `lib/docs.ts` (pure, tested): `offersIntro`, `detectDevice`, `docChoice`, `docPages`, `docPageTitle`, `docPageIndex`, `rankingDeck`, `soloTileOf`, `kpiLeader`, `spotSample`. |
| `web/src/components/AppSeason.svelte` | Plain text above the tiles of a Rewind filter: the season ("Saison 2025/2026") and a small line. Live views have no date line. |
| `web/src/tiles/parts/TileFallback.svelte`, `TileSkeleton.svelte` | Plain card shown in development for an unknown tile format; loading placeholder shaped like each ranking format (title, podium; `skeletonVariant`: full, banner, compact), same heights. |
| `web/src/tiles/ranking/TileRankingRow.svelte` | One row of the expanded ranking (rank, name + reliability dots, bar, value pill (with a band's word under it, never a `note` driver such as the sunset time), a small `.glass-round` arrow with a `--line` ring telling it opens the station page; the leader's row tinted), an `<a>` to the resort's station page (`placeRoute`, `router.follow`). A ski area (`item.area`): "par <station>" under the name, a `.fold` round button (outside the link, in place of the arrow, `aria-expanded`) unfolding its stations as nested rows without rank (`rank={null}`, the component imports itself). |
| `web/src/tiles/parts/TileArt.svelte` | Static SVG banner scenes (`snowfall`, `piste`, `offpiste`, `mountain`). |
| `web/src/lib/ranking.ts` | Pure ranking helpers: `sharedWindow`, `splitTop`, `reliability`. |
| `web/src/styles/` | `tokens.css` (role colour tokens light/dark, fonts `--font-sans`/`--font-display`/`--font-logo`, `--display-weight`/`--display-tracking`, glass `--glass-edge`/`--glass-hi`/`--card-bg`, radii, time badge `--when-<tone>`, `--tone-<tone>-bg/-text/-vivid` and `--ticket-glass*`), `base.css` (page, `.card` glass card, tile sizes (`--tile-compact-h` = `--tile-solo-h` 10.75rem, `--tile-front-h` = two compacts + gap, `--tile-banner-h` = front less `--tile-banner-rows-h` 7rem), image tokens `--on-image`/`--image-text-shadow`/`--image-shade`, podium glass `--podium-glass-*`, tile themes; navigation sizes `--nav-h`, `--nav-h-compact`, `--nav-bottom`, `--page-end` (room under the last tile for the bar, the page's bottom padding), `--rail-w`; the `.view*` classes of the three views; `.spotlight`, the outline of a search result reached; header `--header-h`, `--header-float-top`; motion `--ease-spring` (a `linear()` spring) and `--ease-out-soft`; `.view-enter`, the fade-in of a view). Specified in TILES.md §9. |
| `web/public/data/diamond/` | Demo data for local dev only, produced by `uv run bluebird demo`. |
| `scripts/ci/publish-gh-pages.sh` | The only way anything is written to `gh-pages` (used by workflows). |
| `scripts/ci/fetch-gh-pages-data.sh` | Read-only: restores published `data/` (gold, diamond) into a storage folder for the fallback and the status. |
| `.github/actions/setup-pipeline/` | Composite action: setup-uv, `uv sync --locked --no-dev`, `BLUEBIRD_DATA_DIR`, `UV_NO_SYNC=1`. |
| `scripts/setup-github.sh` | One-time GitHub setup, run by the human owner. |
| `.github/dependabot.yml` | Dependabot version updates: npm (`web/`), uv (`pipeline/`), GitHub Actions (workflows and the composite action), weekly, one grouped PR per ecosystem, `cooldown` 7 days, prefix `chore(deps)`. Alerts are a repository setting (on). README.md "Dependency updates and audits". |
| `.github/workflows/` | `ci.yml` (jobs `pipeline`, `web`, `audit`: pip-audit on `uv export --frozen` of `uv.lock` and `npm audit --audit-level=moderate`, `workflows`: actionlint; `CI result` needs them all), `deploy.yml` (`build` without credentials, then `publish` with the deploy key and the built files only), `refresh.yml` (plan → bronze[source] → silver[source] → gold[KPI] → diamond[massif] → status → publish), `reference.yml`, `guard-gh-pages.yml`. |

## 3. Data flow and layers

```
sources ──Extractor──▶ bronze ──Transformer──▶ silver ──Aggregator──▶ gold ──Displayer──▶ diamond ──▶ site
```

| Layer | Class prefix | Folder | Format | Storage key |
|---|---|---|---|---|
| bronze | `Extractor` | `bronze/` | gzip JSON (raw, immutable) | `bronze/{source}/{date}/{run_id}.json.gz` |
| silver | `Transformer` | `silver/` | Parquet, canonical units | `silver/{dataset}/date={date}/{run_id}.parquet` |
| gold | `Aggregator` | `gold/` | Parquet, one row per station × period, one file per KPI | `gold/kpis/date={ski_day}/{kpi_id}.parquet` |
| diamond | `Displayer` + status step | `diamond/` | minified JSON | `diamond/{massif}/latest.json`, `.../{ski_day}.json`, `diamond/manifest.json`, `diamond/status.json` |

Silver datasets today: `ensemble_hourly` (station, band, model, member, hour),
`forecast_hourly` (same schema, member 0), `avalanche_bulletin` and
`snow_cover` (both from the BRA transformer: one source, two datasets),
`domain_features` (OSM pistes/lifts with `coordinates`).

**Three kinds of data:**

| Kind | Examples | Fetched | Stored | Read with |
|---|---|---|---|---|
| Configuration | positions, elevations, grooming times | never (hand-written) | `config/*.yaml` | `ctx.config`, `ctx.stations()` |
| Reference | pistes, lifts (`domain_features`) | once a season, `bluebird reference` | `config/reference/` (committed, PR-reviewed) | `ctx.reference(dataset)` (any date) |
| Daily | weather (`ensemble_hourly`, `forecast_hourly`) | every refresh (6 h) | by ski day in storage | `ctx.silver(dataset)` (run date only) |
| Season archive | a closed season hour by hour (`season_hourly`) | once, after the season, `bluebird rewind` | `config/rewind/<id>/` (committed, PR-reviewed) | `rewind.load_season()` → `SeasonAggregator.aggregate(ctx, rewind, hourly)` |

Production storage: bronze and silver are temporary (7-day workflow
artifacts, one per source/dataset); gold, diamond and status are committed by
the `publish` job of `refresh.yml` to `gh-pages/data/`; reference files are
committed to `main` through a pull request. Jobs restore the published data
with `scripts/ci/fetch-gh-pages-data.sh` before computing (fallback).

## 4. Invariants (do not break)

1. **Naming convention.** Plugin class `{Prefix}{Name}` in file
   `{layer}/{prefix}_{name}.py`, prefixes `Extractor`, `Transformer`,
   `Aggregator`, `Displayer`. Registered with `@register_extractor("id")` etc.
   A test enforces it. Helper modules start with `_` and are not autodiscovered.
2. **Bronze is raw.** Extractors never transform payloads. Parsing belongs in silver.
3. **Silver is canonical.** UTC `time_utc`, m, °C, mm, cm (snow), km/h. Every
   transformer returns `self.conform(frame)`.
4. **Hourly windows are `(start, end]`.** Open-Meteo values describe the hour
   ending at their timestamp. Use `gold/_ensemble.member_window`, which also
   drops members with missing hours.
5. **Times.** Station times in YAML are local `HH:MM` in the massif timezone.
   Convert with `RunContext.local_datetime`; do timedelta arithmetic in UTC.
   `grooming_end > lifts_open` means the previous evening.
6. **Probabilities** are floats in [0, 1], always computed, even for KPIs
   shown as a value or levels (`display`); a `value` display needs its
   `driver` and `range` drivers declared in `kpis.yaml` (validated), ranks
   by the value and rates reliability by the spread. Build results with
   `Aggregator.result()` so confidence and metadata are consistent. Bump an
   aggregator's `version` when its maths change.
7. **The diamond contract** is `diamond/models.py`. After changing it (or any
   config model): `uv run bluebird schemas`, then `cd web && npm run gen:types`,
   commit both, and bump `schema_version` for breaking changes (the frontend
   refuses unknown versions).
8. **Labels live in config.** KPI, tile, massif and driver labels are
   `{fr, en, es}` objects in YAML (`Localized` in `config.py`, every field
   required). UI chrome strings live in `web/src/lib/i18n/{fr,en,es}.json`
   with identical keys and placeholders (tested). Code that builds a label
   uses `localizedFrom` / `sameInAll`, never a literal `{ fr, en }`.
9. **Configuration is strict.** Unknown YAML keys are errors. Plugin `Params`
   models use `extra="forbid"`. Run `uv run bluebird validate` after edits.
10. **Never fetch live data for a past date.** (Rewinds fetch an *archive*
    of a closed season through `schedule: season` sources, never a live
    forecast.) The CLI refuses `--date` with the
    bronze layer; keep it that way.
11. **Real addresses under the Pages base.** Every view has a path
    (`lib/routes.ts`: home (Spot), `kpi/`, `stations/<massif>/<station>/`, `stations/`, `favorites/`,
    `search/`, `menu/`, `<page>/`, `<doc>/`) and
    its own prerendered `index.html` (`scripts/prerender-routes.mjs`, run by
    `npm run build`), so links and refreshes answer 200. The base is
    absolute: `BASE_PATH` at build (`/bluebird/` from `deploy.yml`, `/`
    locally), `import.meta.env.BASE_URL` in code, `/favicon.svg`-style
    links in `index.html`; never hard-code `/bluebird/` or go back to
    `base: './'` (relative assets break under nested paths). Internal links
    are real `<a href={router.href(r)}>` with `router.follow`.
12. **Accessibility.** Keep `prefers-reduced-motion` / `prefers-reduced-transparency`
    handling, ≥ 4.5:1 text contrast (text uses `--ink*`, `--pill-*`,
    `--status-*`; `--prob-*` colours are for bars only), real `<button>`s with
    `aria-*` state.
13. **Reference data is never fetched by the daily run.** Sources with
    `schedule: reference` are refused by `bluebird run`; they are refreshed by
    `bluebird reference`, which never overwrites a file when the fetch fails or
    a massif has no rows. Their Transformer output must be deterministic so
    refresh diffs stay reviewable. Read them with `ctx.reference()`, never
    `ctx.silver()`.
14. **Sober design.** Components use role tokens from `tokens.css`, never raw
    colours. No background animation; the page background stays plain.
15. **Fonts and photos are self-hosted.** Fonts come from `@fontsource`
    packages, never a CDN, each shipped with its OFL `LICENSE` in
    `web/public/licenses/` (byte for byte, `fontLicenses.test.ts`). Every photo needs publication rights and a
    `credits.yaml` entry; never commit a photo without them. Photos come
    from Openverse (https://openverse.org/fr) or directly from Wikimedia
    Commons, its main source, under a reusable licence (CC0, PDM, CC BY,
    CC BY-SA; never NC or ND); photos from resort or tourism sites are all
    rights reserved unless the owner agrees.
16. **Equal tiles, one tap to expand.** A `compact` tile is as tall as a
    solo tile (`--tile-compact-h` = `--tile-solo-h`); `full` and `banner`
    tiles are two compact tiles plus `--tile-gap` (`--tile-front-h` in
    `base.css`, heights including the card's border); keep that formula
    when changing a tile token. On wide screens banner tiles span two grid
    rows (`tileRows`). A new tile format uses one of these sizes or adds its own
    token, shared by all its tiles. Tiles never turn over: each panel of a
    ranking tile is one `<button>` opening the expanded tile (whole
    ranking, "?" for the explanation, `TileBack`); never nest another
    button or link in it (the only links in the head, LIVE, sit outside the
    track). Colours, fonts, sizes and glass recipes of a new
    tile axis, value or format follow TILES.md §9 (design "Nuit étoilée").
17. **KPI method text** uses only `{param}` placeholders that exist in the
    KPI `params` (`bluebird validate` checks it), so the explanation ("?")
    always matches the maths.
18. **Live and season stay apart.** KPIs have `kind: live | season`.
    The daily run (`run_gold`, `DisplayerMassifDaily`) only uses
    `enabled_kpis(kind="live")` and `schedule = "daily"` displayers; sources
    with `schedule: season` are refused by `bluebird run`. Season KPIs use
    `SeasonAggregator`s (checked against the KPI kind by `bluebird validate`)
    and are only computed by `bluebird rewind`, which refuses a season that is
    not over. `config/rewind/` is generated and committed, never hand-edited.
    Rewind tiles only show under their Rewind filter (never on the home
    page, whose tiles are live: the home feed of `lib/homeFeed.ts`). On the site, tiles
    only read a `KpiView` (`lib/kpiView.ts`) and colours only change through
    tile themes (token overrides, `[data-tile-theme]`): no tile format, prop or
    CSS is specific to one kind of KPI or one Rewind.
19. **One request per source and refresh.** Extractors of APIs that accept
    several locations send one grouped request (`bronze/_open_meteo.py`);
    bronze records list their `locations`. Silver still reads the older
    one-record-per-station batches.
20. **Ski day and periods.** `run_date` is the ski day (starts at
    `day_start`, 06:00 local). Aggregators implement `compute(ctx, ref,
    period)`; the base class only computes periods **not over** at
    `generated_at`. Period instance key: `period_id@ski_day`. Time slots in
    `periods.yaml` must tile the ski day (validated). The horizon is
    `horizon_days` ski days; time slots only on the first `slot_days`
    (`PeriodsFile.has_period`), later days by day-grain periods with a
    `later_label`; their reliability never exceeds `reliability_caps`
    (`Aggregator.result`, never in a single aggregator). A period is shown until
    its end, by the pipeline (published periods) and by the site (clock).
21. **Tiles are templates.** A tile title never contains the period
    (`{period}` is refused by `bluebird validate`); the site expands each
    tile into one instance per period with a unique id
    (`<tile>--<period>-<ski_day>`, the filters' and home feed's unit) and a `TileTime` (`slotTime` in
    `lib/periods.ts`: day, moment, tone, offset, label) drawn as the time
    badge; its `KpiView` is built for that period (`liveView(kpi, payload,
    slot)`, `stale` when the values are older than the payload). Every period
    with a moment has a short `badge` and its `tone`; `badge_days` /
    `badge_tonight` give the day cell. Where no badge is
    drawn (accessible names, status page), `instanceTitle` writes the title
    with the period ("Chutes de neige demain matin"). Tiles of season KPIs have no
    time badge and are shown once. The page then shows **one tile per
    configured tile** (`stackTiles`, DOM id = the tile id): every period of
    the tile not over yet is a panel; it opens by the clock (`byClock`:
    today's whole day, then tonight's night slot, then tomorrow's whole
    day), on the chosen day's whole day when the date menu (a later day) or the
    tomorrow-only sub-mood is chosen (`stackTiles(…, { byClock })`).
    **Grain rule:** only instances of day-grain periods (`native_window`)
    are chosen (time is never a filter level), so every live KPI needs a
    day-grain period (`day`, `sunset` or `overnight`); the time slots are
    panels of the tile, a swipe away (`isDayGrain`).
22. **Fallback, never silence.** A KPI that cannot be recomputed keeps the
    rows of its latest run for periods still to come (`read_gold`, original
    `generated_at`), shown as stale. Every unit reports a state; a missing CI
    report counts as `down`. `diamond/status.json` is built once per refresh
    after every massif payload (`bluebird status`).
23. **CI jobs share the run id** chosen by `plan` (`--run-id`); never compute
    dates from each job's own clock. `--run-id` older than 3 h is refused
    with the bronze layer.
24. **Places restrict views, never data.** Continents and ski areas are
    configuration only (`massifs.yaml` `continents`, stations
    `ski_area` / `ski_areas`); the pipeline still computes and publishes per
    massif and per station, never per ski area: an area's values are
    deduced on the site from its stations (`groupSkiAreas`, KPI `domain`).
    The KPI view's place is a massif (its payload, every station ranked);
    `viewFor(…, only)` can still narrow a `KpiView` to some stations (the
    Spot page's reach), so ranks, bars and reliability describe them.

25. **Webcams are links, never images.** Station `webcams` (config) are
    only linked from the LIVE badge of a tile with a `webcam` rule, and only
    while the period shown is in progress (today): a webcam shows the
    present, never a forecast. Never display, download or store a webcam
    image (resort webcams are all rights reserved) until the owner agrees;
    `visual: webcam` is the planned background (docs/features/future.md).

26. **The visibility score is invisible.** It only orders the mood pages
    and the home page in `scored` mode (`lib/homeFeed.ts`; today the home
    page is in `layout` mode: pinned, then the layout order); never show it, its factors or "why this tile" on a
    tile front or back. Every enabled live KPI has a `visibility` block
    (validated); the Millésime, the bluebird day and the avalanche danger stay pinned first; at most `home.limit`
    (50) tiles so the page stays short; the ranking clock (`rankAt`)
    moves only on new data, period ends and tab return, never every minute.
    A mood page shows every KPI of its mood (never hides one) and pins
    nothing; the Mood chip is the only moving chip, static with reduced
    motion.

27. **Station tiles stay on the station page.** `scope: station` goes with
    `format: solo` (validated both ways), one live KPI, listed only in
    `station` of `layout.yaml`, never in `default`, `overrides` or `home`.
    The sentence of a value is written in `kpis.yaml` (`verdicts`, three
    languages; a `scale` uses the `verdict` of each step, the official
    advice condensed, validated on every step), never generated at runtime.
    Bands compare the value shown, or the KPI's `verdict_driver` when the
    value depends on the length of the period (sunshine: hours shown,
    sunny share banded).
    The rank of the resort is shown in the expanded tile only. Every solo
    tile has the same height (`--tile-solo-h`); its sentence holds in two
    lines (`VERDICT_MAX_CHARS`, validated; the clamp is a last resort).
    Their effects stay inside the tile (invariant 14), pause off screen and
    are still with reduced motion; their level comes from the verdict
    bands (the wind: the value's position between their bounds,
    `Band.at`), never from a new threshold in code. Text over a painted
    scene takes its ink from the pixels under it (`tileSoloInk.ts`), never
    from a fixed colour per scene; a painted scene (`tileSoloStage*.ts`)
    keeps the dark appearance in both modes. The chart of the
    expanded tile (option `chart`, not shown for now) draws its reference lines from the
    KPI's `display.bands` only, and marks the chosen period with a tinted
    band, never by fading the others (scale colours are official).

28. **A strict Content-Security-Policy.** The built pages carry the policy
    of `contentSecurityPolicy` (`web/src/lib/csp.ts`): scripts from the
    site and the hashed inline scripts of `index.html` only (never
    `unsafe-inline` or `unsafe-eval` for scripts), network to the site and
    the GoatCounter endpoint only. Never write a policy in `index.html`
    (it would break `npm run dev`). A new origin the site talks to goes
    into `contentSecurityPolicy` with its reason (README.md
    "Content-Security-Policy"), after the owner's approval; code must not
    need `eval`, `new Function` or a `fetch` of `blob:` / `data:` URLs.

## 5. Git rules for agents

Summary of AGENTS.md §3, which is authoritative.

- `main` is the **only long-lived branch** (and the default branch). There is
  no `dev` branch.
- Work on a **short-lived branch** created from `main` (`feat/<topic>`,
  `fix/<topic>`, `docs/<topic>`). **Never push to `main` or `gh-pages`**; never
  force-push. Rulesets block it anyway. Dependabot opens its own
  `dependabot/…` branches (`.github/dependabot.yml`); they are reviewed and
  merged by the owner like any pull request.
- Changes reach `main` only through a pull request with the `CI result` check
  green. Merging triggers the deploy. Delete the branch after merge.
- `gh-pages` is written exclusively by `deploy.yml` / `refresh.yml` (its `publish` job) through
  `scripts/ci/publish-gh-pages.sh`. Do not open PRs against it.
- Never commit `/data`, `.venv`, `node_modules`, `web/dist`.
- Commit or push only when the human asks. Commit messages in English.

## 6. Commands

```bash
# Pipeline (from pipeline/)
uv sync
uv run bluebird validate            # config + plugin checks
uv run bluebird schemas [--check]   # regenerate / verify config/schemas
uv run bluebird plugins             # list registered plugins
uv run bluebird run [--layer L] [--massif M] [--source S] [--kpi K] [--run-id ID]
                    [--report R.json] [--export DIR] [--data-dir D] [--strict]
uv run bluebird plan [--json] [--run-id ID]   # units of a refresh (CI matrices)
uv run bluebird status --reports DIR [--run-id ID] [--summary FILE] [--export DIR]
uv run bluebird reference [--massif M] [--source S] [--no-fetch]   # pistes/lifts → config/reference
uv run bluebird rewind --rewind 2025-26 [--massif M] [--source S] [--no-fetch]   # season → config/rewind
uv run bluebird demo [--now ISO]    # rebuild web/public/data/diamond (synthetic, 06:00 refresh)
uv run ruff format . && uv run ruff check .
uv run pytest

# Web (from web/)
npm ci
npm run gen:types                   # after any schema change
npm run check                       # svelte-check, must be 0 errors 0 warnings
npm test
npm run build                       # vite build + prerender-routes (BASE_PATH=/bluebird/ for the Pages sub-path)
npm run dev
```

## 7. Recipes (minimal file sets)

| Task | Files to touch | Then run |
|---|---|---|
| Add a station | `config/stations/<massif>.yaml` (with `short_name`, `country` if not FR, optional `ski_area`, optional `webcams`), folder `web/src/assets/photos/<massif>/<id>/.gitkeep` | `bluebird reference --massif <massif>`, `bluebird validate`, `npm test` |
| Add a ski area | `ski_areas` of `config/stations/<massif>.yaml` (`id` unlike any station's, `name`, `short_name`), `ski_area` on 2+ stations; a KPI that is a nuisance gets `domain: min` in `kpis.yaml` | `bluebird validate`, `npm test`, 390 px screenshots of `/stations/<massif>/<area>/` and the expanded ranking |
| Add a foreign resort | the station with `country` (ES, AD…), `countries` if it crosses a border, checked coordinates | `bluebird reference --massif <massif>`, `bluebird validate`; check the ensemble quota (+2 locations per resort) |
| Add a massif | `config/massifs.yaml` (with its `continent`), new `config/stations/<id>.yaml`, optional `layout.yaml` override | `bluebird reference --massif <id>`, `bluebird validate`, `bluebird demo` |
| Add reference data | `bronze/extractor_<x>.py`, `silver/transformer_<x>.py` with `reference_suffix`, `reference_file`, `read_reference`; source with `schedule: reference` | `bluebird reference`, `pytest`, commit `config/reference/` |
| Add a source | `bronze/extractor_<x>.py` (one grouped request if the API allows), `silver/transformer_<x>.py`, `config/sources.yaml` (+ attribution), tests; with an API key (owner's approval first): a GitHub secret read from the environment, passed to that source's bronze job only (`refresh.yml`, see `METEOFRANCE_BRA_API_KEY`), never stored in a record, and listed in README.md "First-time GitHub setup" | `bluebird validate`, `pytest` |
| Add a KPI | `gold/aggregator_<x>.py` (live: `compute(ctx, ref, period)`, every dataset it reads in `required_datasets` / `optional_datasets`; season: `required_columns`: they set the sources on its tiles' back), PROJECT.md "Available indicators", README.md "Tiles on the site", `config/kpis.yaml` (name, description, `method` with `{param}` placeholders, params, drivers, filters, `periods` for live KPIs, including a day-grain one (`day`, with `day_or_slot` for KPIs that also have slots), `display`: percent / value / levels / scale, `visibility`: priority, floor, strong, optional alert and slots, also in README.md "Home page visibility score" and PROJECT.md "How the home page is chosen"), `config/tiles.yaml` (title without the period), its group in `config/filters.yaml`, `config/layout.yaml`, tests, TILES.md §7, its page `docs/kpi/current/<kpi_id>/<kpi_id>.md` with `screenshots/` (model: `docs/kpi/current/avalanche_risk/`; the folder of `docs/kpi/future/` moved there if it was planned) and its row in `docs/kpi/current.md` (removed from `future.md`) | `bluebird validate`, `pytest`, `bluebird demo` |
| Add a period | `config/periods.yaml` (slot + labels per day + short `badge` and `tone`, none for a whole-day period; keep slots tiling the day), `periods` of the KPIs | `bluebird validate`, `pytest`, `bluebird demo` |
| Add a tile format | TILES.md (§2, a picture in `docs/tiles/render.mjs`, §7), README.md "Tiles on the site" when used, `web/src/tiles/ranking/Tile<Xyz>.svelte`, `web/src/tiles/registry.ts` (id `xyz` + `skeletonVariant` + `tileRows`), `TileFormat` in `config.py`, `config/tiles.yaml` (`format: xyz`) | `bluebird schemas`, `npm run gen:types`, `npm run check`, `npm test`, 390 px screenshots |
| Link a station webcam | TILES.md §5/§7, `webcams` of the station in `config/stations/<massif>.yaml` (`position`, `provider`, official `url`), tile `webcam: { positions, min_probability }` (live `full`/`banner` only) | `bluebird validate`, `npm test`, 390 px screenshot with a frozen clock (the badge only shows while the period is in progress) |
| Change the diamond shape | `diamond/models.py`, displayer, frontend usage | `bluebird schemas`, `npm run gen:types`, `bluebird demo`, all tests |
| Reorder tiles | `config/layout.yaml` (`default`/`overrides` = order under a filter, `station` = station page), README.md "Tiles on the site", TILES.md §7 (layout order) | `bluebird validate`, `npm test` |
| Add a station page tile | `config/tiles.yaml` (`scope: station`, `format: solo`, one live KPI, option `effect`, option `chart` suited to the KPI display: `columns` / `range` / `timeline` / `rings` / `{kind: profile, low, high, limit}`), `station` of `config/layout.yaml`, `verdicts` of the KPI in `config/kpis.yaml` (fr, en, es; not for a `scale` display), README.md "Tiles on the site", TILES.md §7 | `bluebird validate`, `pytest`, `npm test`, 390 px screenshots of `/stations/<massif>/<station>/` |
| Tune the Spot page | `spot` in `config/layout.yaml` (radius, cards per row `per_section`, "Tout voir" `see_all`, a `tone` per section (title colour, a new tone = `SectionTone` + `--section-<tone>` light and dark), drive estimate, hero and its reasons, alert, origins with `{fr, en, es}` names, sections: `kpi` live with a `day` period, `sort`, `icon`, `{fr, en, es}` title and subtitle), README.md "Spot page", PROJECT.md "The Spot page" | `bluebird validate`, `pytest`, `npm test`, 390 px screenshots of `/` |
| Tune the home page | KPI `visibility` in `config/kpis.yaml` (priority, floor, strong, alert, slots), `home` in `config/layout.yaml` (pinned, fallback, limit, relevance steps, reliability, diversity), the tables of README.md "Home page visibility score" and PROJECT.md "How the home page is chosen", `homeFeed.test.ts` when the rules change | `bluebird validate`, `pytest`, `npm test` |
| Add a filter | `config/filters.yaml` (`levels`, `subcategories`), `filters: [id]` on KPIs in `config/kpis.yaml` | `bluebird validate`, `npm test` |
| Add or change a mood | `moods` of the `mood` filter in `config/filters.yaml` (`{fr, en, es}` names, `kpis`, `tomorrow_only` on the sub-mood), the tables of README.md "Moods" and PROJECT.md "Moods" | `bluebird validate`, `pytest`, `npm test`, 390 px screenshots |
| Add a kind of filter level | `FilterLevel` in `config.py`, `LEVEL_KINDS` in `web/src/lib/filterLevels.ts`, its `{fr, en, es}` chip labels in config, tests (max 3 levels with the topic: `MAX_FILTER_LEVELS`) | `bluebird schemas`, `npm run gen:types`, `pytest`, `npm test` |
| Add a banner photo | found on [Openverse](https://openverse.org/fr) or Wikimedia Commons (its API gives licence, author, date and categories) under a reusable licence (CC0, PDM, CC BY, CC BY-SA; never ND), checked on its source page; `web/src/assets/photos/<path>.webp` (≤ 300 KB), `credits.yaml` (author, licence, source URL, changes made), tile `visual: photo` | `npm test`, `npm run build`, 390 px screenshots |
| Add a page | `config/pages.yaml` (`pages[]`, optional `menu.pages`; its sections are indexed by the search) | `bluebird validate`, `npm test`, 390 px screenshots |
| Add a doc | `docs` of `config/pages.yaml` (`id`, `{fr, en, es}` title, pages with a `visual`, its `tiles` / `kpis`, a title, `text` or `steps`; or `platforms` → `browsers` → pages for steps that depend on the phone, `numbered`, visual `install` with a `screen`), `menu.docs`; a new visual: `DocVisual` (`config.py`) + `DOC_VISUAL_NEEDS`, its branch in `web/src/docs/DocVisual.svelte`, a builder in `lib/docs.ts` if it needs data | `bluebird validate`, `bluebird schemas`, `npm run gen:types`, `pytest`, `npm test`, 390 px screenshots of `/<doc id>/` |
| Add another kind of over-page | content inside `components/AppSheet.svelte`, opened with `sheets.open(id)` (`lib/router.svelte.ts`) | `npm run check`, `npm test` |
| Add a kind of address | `Route` in `web/src/lib/routes.ts` (+ tests), its view in `App.svelte`, its `index.html` copies in `web/scripts/prerender-routes.mjs`, a reserved first segment in `RESERVED_SEGMENTS` and `RESERVED_PATHS` (`config.py`) if it can clash with a page id, README.md "Addresses" | `npm test`, `BASE_PATH=/bluebird/ npm run build`, check direct links and the back gesture in Chrome |
| Add a Rewind | `config/rewinds.yaml`, its filter (`theme: rewind`, no levels) first in `filters.yaml`, KPI tags, tiles of any type + layout (Rewind and theme come from the KPI), TILES.md §7 | after the season: `bluebird rewind --rewind <id>`, review and commit `config/rewind/<id>/` |
| Add a season KPI | `gold/aggregator_season_<x>.py` (`SeasonAggregator`, value in its native unit), `kpis.yaml` (`kind: season`, `value {unit, decimals, scale, max}` — snow totals use `m` with `scale: 0.01`, percentages `%` with `scale: 100, max: 100`; method, drivers, filter), PROJECT.md "Available indicators", README.md "Tiles on the site", Rewind `kpis`, tile + layout, tests, TILES.md §7 | `bluebird validate`, `pytest`, `bluebird rewind --no-fetch` |
| Add a UI string | `web/src/lib/i18n/fr.json`, `en.json` **and** `es.json` | `npm test` |
| Add a UI language | `LOCALES`, `LOCALE_NAMES`, `LOCALE_FLAGS` in `web/src/lib/i18n/core.ts` (+ its flag in `Flag.svelte`, `--flag-*` tokens), `<locale>.json`, `INTL_LOCALE` in `lib/format.ts`, the field in `Localized` (`config.py`), the label in every `{…}` object of `config/`, test fixtures (web and the YAML snippets of `pipeline/tests/test_config.py`) | `bluebird validate`, `bluebird schemas`, `npm run gen:types`, `pytest`, `npm test` |
| Change the logo or its colours | `web/src/components/AppLogoMark.svelte`, lens/frame tokens in `web/src/styles/tokens.css`, phase hours in `web/src/lib/timeOfDay.ts`, the `day` copies `web/public/favicon.svg`, `web/scripts/apple-touch-icon.svg` and `web/scripts/icon-maskable.svg` | `web/scripts/make-apple-icon.sh`, `npm test`, 390 px screenshots |
| Start, ship or plan a feature | its page `docs/features/future/<id>/<id>.md` (specification, framing, idea) or `docs/features/current/<id>/<id>.md` (published, in test, in development; screenshots in its `screenshots/`), following the template of `docs/features/README.md`; its row in `future.md` or `current.md` (pill, summary, date added, the counts under the legend), moved to its new state in the same task (the folder moves from `future/` to `current/` when its branch starts); the summary in PROJECT.md "Available now" / "Coming next" | `pytest tests/test_feature_docs.py` |

## 8. Pitfalls already met

- **iCloud folder.** The repo may live in iCloud Drive. iCloud marks files in
  `.venv` hidden, and Python ≥ 3.13 ignores hidden `.pth` files →
  `ModuleNotFoundError: bluebird_pipeline`. Use
  `UV_PROJECT_ENVIRONMENT=<path outside iCloud>`.
- **Open-Meteo series names.** `{var}[_memberNN][_{model_suffix}]`; the suffix
  differs from the requested model (`ecmwf_ifs025` → `ecmwf_ifs025_ensemble`,
  `icon_seamless` → `icon_seamless_eps`) and is absent when only one model is
  requested. Control run = member 0. `freezing_level_height` is null for these
  ensemble models and for `meteofrance_seamless`; do not build KPIs on it.
- **Open-Meteo rate limits.** Ensemble calls are weighted by members. The
  extractor waits on 429 (`rate_limit_wait_s`) and spaces calls
  (`min_interval_s`). Don't add bands/days/variables the KPIs don't use.
- **Overpass** (OSM) is slow and returns 429/504 often: reference source only.
  Features are selected within 4 km of each station, so neighbours share
  features and big domains are under-counted (Saint-Lary ≈ 12 km found). Do not
  show these totals as official figures; selecting by `landuse=winter_sports`
  areas is the planned fix. When `overpass-api.de` is down (502 at once,
  all day on 2026-12-21), set the source's `base_url` param to a public
  mirror for one run only, then put it back: that day `overpass.kumi.systems`
  and `overpass.private.coffee` answered an HTML error page with status 200
  (broken database), `maps.mail.ru/osm/tools/overpass/api/interpreter`
  worked on the third try (504 on some stations before).
  Same on 2026-12-23 (502 and 504 everywhere for an hour, `maps.mail.ru`
  through on the third run with `timeout_s: 180`, `min_interval_s: 5`).
  The extractor retries a station only three times within seconds and one
  failed station fails the whole source: rerun a few minutes apart rather
  than in a tight loop; test a mirror first with one small query.
- **Colon in a plain YAML value.** `fr: Vent … créneau : les remontées…`
  is invalid YAML (`: ` starts a mapping); quote such values.
- **YAML flow mappings.** `{ fr: Neige, scénario haut }` splits on the comma.
  Quote such values or use a dash.
- **SVG and CSS variables.** `var()` does not work in SVG presentation
  attributes (`fill="var(--x)"`); use `style="fill: var(--x)"`.
- **SVG gradient ids.** Several inline SVGs on one page share the document's id
  space; a fixed `id="sky"` makes every banner use the first one. Prefix ids
  with `$props.id()` (see `TileArt.svelte`).
- **Finding photos by script.** The anonymous Openverse API answers 429
  (Cloudflare challenge) after a few requests: search Wikimedia Commons
  instead (`action=query&generator=search&gsrnamespace=6`, `prop=imageinfo`
  with `extmetadata` for `LicenseShortName`, `Artist`, `DateTimeOriginal`,
  `Categories`, and `iiurlwidth` for thumbnails), with a descriptive
  User-Agent. Commons image URLs now end with `?utm_…` parameters: strip
  them before deriving a file extension or downloading, and download slowly
  (the media server returns an HTML error page under load, which then fails
  as an image). The system Python lacks SSL certificates: use `curl`.
  Pick visually from contact sheets; many resorts only have summer photos.
  Search by position too (`list=geosearch&gsnamespace=6&gscoord=lat|lon`,
  `gsradius` ≤ 10000, `gslimit` ≤ 100 here): it found the only winter
  photos of Porté-Puymorens and Artouste, which no category listed. Under
  load the API answers 200 with `{"error": {"code":
  "cirrussearch-too-busy-error"}}` (geosearch included): retry on a body
  without `query`, not only on an HTTP error. A few Openverse queries
  still work (Flickr, often 1024 px at most: the owner's choice on Flickr).
- **`backface-visibility` and glass.** Mobile browsers (Safari above all)
  ignore `backface-visibility: hidden` on faces whose content has a
  `backdrop-filter`: turning a tile showed the front text reversed. Tiles
  no longer turn over (the explanation is in the expanded tile); a future
  two-faced card must swap its faces with a `visibility` transition delayed
  by half the turn, on a symmetric easing, never rely on
  `backface-visibility`.
- **Dots on a photo.** On an image (`full` tiles, the band of `banner`,
  the header of the expanded ranking tile) filled dots in `--prob-high`
  (blue) vanish. `TileRanking` and `TileRankingExpanded` set `--dot-on:
  currentColor` and `--dot-off` at 35 % there; any mark drawn on an image
  uses the white text colour (TILES.md §9).
- **Graphics on a pill or a level colour.** `--track` is almost the colour
  of `--pill-bg`, and the scale colours swallow blue dots: set `--dot-off`
  to a mix of `currentColor` (and `--dot-on: currentColor`) for any mark
  drawn on a pill or a filled `data-scale` tile.
- **`inert` blurs the opener.** App makes the page `inert` in the same update
  that renders a sheet, so `document.activeElement` read in the sheet's
  `$effect` is already `<body>` and focus cannot return to the opener
  (then a footer link). Capture the opener in `$effect.pre` (see
  `AppSheet.svelte`; the former side menu had this bug).
- **`element.click()` does not focus.** A DevTools-protocol check of
  "focus returns to the opener" must `focus()` the button before the
  scripted `click()`, as a keyboard user would; otherwise the opener is
  `<body>` and the check fails for the wrong reason.
- **A hash-only navigation does not reload.** A DevTools-protocol script that
  sets `bluebird:locale` / `bluebird:theme` in `localStorage`, then calls
  `Page.navigate` to the same URL with `#guide`, gets the page in the old
  language: only the hash changed. Add a query (`?l=en#guide`) or reload.
  Also query sections by a class unique to them: `.certified` also matches
  the rosette `<svg>` of the tiles behind the sheet.
- **Reactive state in `history.state`.** `history.pushState({ under:
  this.view })` threw `DataCloneError` (a Svelte `$state` proxy cannot be
  cloned) and the page links silently did nothing. Pass
  `$state.snapshot(...)` to the History API.
- **Relative base and nested paths.** With `base: './'`, the page at
  `/stations/pyrenees/cauterets/` loaded `./assets/…` from
  `/stations/pyrenees/cauterets/assets/` (404). Real paths need the absolute
  base (`BASE_PATH`); check a build with `BASE_PATH=/bluebird/ npm run build`
  and `vite preview`, which serves it under `/bluebird/`.
- **A variable named `effect` in a component.** Svelte 5 reads `effect`
  next to the `$effect` rune as a store subscription: svelte-check fails with
  "Cannot use 'effect' as a store". Name it otherwise (`TileSoloEffect` takes
  `kind`, `TileSolo` uses `effectKind`).
- **Outro transitions read the props of a removed state.** The expanded
  solo tile had `transition:grow` reading `from` and `solo` from App's
  `zoom`; closing set `zoom = null`, the outro threw "Cannot read properties
  of null" and the dialog stayed on screen. Overlays whose data App drops on
  close use `in:` transitions only, or animate their own exit before
  asking App to drop them (`TileSoloExpanded.svelte`: `close()` plays the
  morph back with the Web Animations API, then calls `onclose`).
- **A glass window over a fading blur.** The expanded solo tile first kept
  the sheet's glass (`--sheet-bg`, 72 %): while it grew, the backdrop's
  blur was still fading in (an element's opacity mixes its blurred and
  sharp backdrop), so the tiles of the page showed through the window,
  sharp. A window that grows over the page is solid (`--surface`).
- **A morph that resizes a canvas.** Animating `width`/`height` (or
  `top`/`left`) of the expanded tile would resize the effect's canvas on
  every frame (its `ResizeObserver` redraws it): lay the window out at
  its final size and animate `clip-path` and `transform` only.
- **`vite preview` needs `BASE_PATH` too.** A build made with
  `BASE_PATH=/bluebird/` served by a plain `npx vite preview` (base `/`)
  answers every page with an empty app: the assets under `/bluebird/assets/`
  are 404. Start it as `BASE_PATH=/bluebird/ npx vite preview`.
- **Headless virtual time and sheets.** Like tiles, a closed `AppSheet` stays in
  the DOM under `--virtual-time-budget` (its `out:` transition never ends).
  Check opening and closing with the DevTools protocol in real time.
- **Open-Meteo weighting of long ranges.** The archive counts a request of more
  than two weeks per location as several calls (~11 per point for a
  five-month season). Keep `min_interval_s` high on season sources and few
  points per station; a Pyrenees Rewind is ~3,400 weighted calls.
- **Multi-location `elevation`.** With several coordinates, `elevation` must
  list one value per point, and `nan` disables downscaling. That is why the
  season extractor sends the station point (with elevation) and the area
  points (none: terrain height) in two separate requests.
- **YAML dates become `Date` objects in the site.** `@rollup/plugin-yaml`
  parses `start: 2025-12-01` as a JavaScript `Date`, while the generated types
  say `string`; string code (`split`) then throws during render and the page
  silently keeps the previous tiles. Normalise with `isoDate()` when loading
  (see `enabledRewinds` in `web/src/lib/config.ts`), or quote dates in YAML.
- **No snow depth in the AROME archive.** `meteofrance_seamless` returns
  `snow_depth` as all nulls (unit `undefined`); `icon_seamless` has it (~7 km,
  not downscaled), `ecmwf_ifs025` is near zero at its grid height. Snow depth
  therefore comes from a second season source (`open_meteo_historical_snowpack`).
- **Several season sources share one hourly file.** Read it once per file (see
  `load_season`), not once per source, or every value is counted twice; merge
  by `model` when fetching only some sources.
- **No visibility, no fog code, misleading sunshine.** The AROME archive
  returns `visibility` as nulls and never emits fog codes (45/48), and
  `sunshine_duration` counts more than half an hour of sun in most hours of
  steady snowfall. White days use humidity, low cloud, snowfall and radiation
  vs a clear sky instead. The ICON ensemble has no `cloud_cover_low` (unit
  `undefined`): fall back to total cloud cover.
- **Two season sources of the same model** must merge by column
  (`rewind.merge_columns`), never by model, or the second fetch deletes the
  first one's values.
- **KPI descriptions are not interpolated.** Only `method` gets its `{param}`
  values; a placeholder in `description` would show raw on the tile back.
  `bluebird validate` now rejects it.
- **Aware datetimes in polars filters.** Comparing a `Datetime(UTC)` column
  with a Europe/Paris datetime raises a `SchemaError`: convert bounds with
  `.astimezone(UTC)` first (see `gold/_season.in_window`).
- **Synthetic demo weather needs a day/night cycle.** With a constant
  temperature per member, every thaw/refreeze KPI showed 0 % in the demo;
  `demo.py` adds a daily temperature cycle. Keep it when editing the demo.
- **Windows of the 00:00 refresh.** That run belongs to the previous ski day
  and requests data from the previous UTC date: check that a new KPI's
  lookback still fits `past_days` and its look-ahead `forecast_days`
  (e.g. 48 h before 09:00, 36 h after 06:00 tomorrow).
- **Duplicate YAML keys.** PyYAML keeps the last value of a repeated key, the
  site's YAML plugin refuses it: a KPI inserted in the middle of another
  one's `drivers` passed `bluebird validate` but broke `npm test`. The config
  loader now rejects duplicate keys (`_StrictLoader` in `config.py`).
- **`$props.id()` placement.** It must be the whole initializer of a
  top-level `const` (`const uid = $props.id();`); inside a template literal
  svelte-check reports `props_id_invalid_placement` and the build fails.
- **Logo copies.** The favicon and the home-screen icon are hand-kept copies
  of `AppLogoMark.svelte` (`day` lens). Change all three together, rerun
  `web/scripts/make-apple-icon.sh`; `brandIcons.test.ts` fails otherwise.
- **Adding a language to `config/`.** About 300 `{fr, en}` objects, most in
  flow style: insert the new key as text next to `en` (a YAML round-trip
  reformats the files and wraps or joins long lines). Two traps met with
  Spanish: automatic wrapping of folded scalars split "Météo-France" at the
  hyphen (shown "Météo- France"; wrap without breaking on hyphens), and
  `pipeline/tests/test_config.py` edits `config/*.yaml` by exact line
  (`{ fr: Non, en: "No" }`…), so its snippets need the new key too. Some
  period labels are shared by two periods but need different words in the
  new language ("demain soir": sunset → "mañana por la tarde", evening slot →
  "mañana por la noche").
- **Variable named `window`** in a component shadows the global object; use
  another name (`timeWindow`).
- **Scrolling a bar whose chips are about to change.** `scrollTo` in the
  click handler runs before Svelte replaces the chips, so the bar ends up
  scrolled after a filter level change. `await tick()` first (see
  `ChipBar.svelte` `choose`).
- **TypeScript is pinned to 6.x.** svelte-check does not support TypeScript 7
  alone yet.
- **Headless Chrome** enforces a ~500 px minimum window width; screenshot the
  site inside a 390 px iframe to check mobile layout.
- **Headless Chrome virtual time** (`--virtual-time-budget`) never completes
  Svelte `out:` transitions: leaving elements stay in the DOM and filters look
  broken. Test transitions in real time by driving Chrome through the DevTools
  protocol (`--remote-debugging-port`, `Runtime.evaluate` from a Node script).
- **Generated files** (`config/schemas`, `web/src/lib/generated`) are checked
  in CI; `docs/tiles/*.svg` come from `node docs/tiles/render.mjs`; regenerate rather than hand-edit. `config/rewind/` is regenerated
  with `bluebird rewind` (`--no-fetch` when only the maths changed).
- **GitHub cron is UTC.** Paris changes offset twice a year. `refresh.yml`
  has one cron line per offset and the `plan` job keeps the line matching
  `TZ=Europe/Paris date +%z` (compare with `github.event.schedule`).
- **Open-Meteo grouped requests** still count every location in the
  weighted quota: grouping saves HTTP requests, not quota.
- **`uv run` re-syncs dev dependencies** after `uv sync --no-dev`; CI sets
  `UV_NO_SYNC=1` (composite action).
- **Matrix jobs with `if: false`.** Give plan outputs a `'[]'` default so
  `fromJSON` never sees an empty string.
- **One tile, many periods.** A ranking tile gathers the instances of a
  configured tile (`stackTiles`), so its DOM id is the tile id; a
  component that renders instances one by one must use the instance id
  for DOM ids (`aria-labelledby`).
- **Flex and grid items widen with `white-space: nowrap`.** Long tile titles
  pushed the content out of the card: give such items `min-width: 0` (or a
  `minmax(0, 1fr)` column) and an ellipsis; long titles get a smaller font.
- **Schema bump vs published data.** After merging a diamond
  `schema_version` change, the deployed site rejects the old `latest.json`
  until the next refresh: run `Data refresh` manually.
- **Ski day vs `--date`.** A context created at 05:30 local belongs to the
  previous ski day; tests mixing an explicit `run_date` with another `now`
  must not expect CLI jobs (which derive the date from `--run-id`) to agree.
- **GitHub default branch.** GitHub makes the first pushed branch the default.
  `git push` cannot change it, and GitHub refuses to delete the default branch.
  Change it in Settings → General or with
  `gh repo edit <owner>/<repo> --default-branch main` (`setup-github.sh` does it).

- **iCloud conflict copies.** Files that vanish and come back quickly
  (switching branches, then pulling a merge that adds them) come back
  twice: iCloud keeps a byte-identical `<name> 2.<ext>` copy, untracked.
  Seen after merging PR #21 (20 copies). Compare with `cmp` and delete
  them; a `test_x 2.py` would otherwise run twice under pytest.
- **Skaping webcam pages hide the provider.** Resort sites embed the
  Skaping player in an `<iframe>`; a text/markdown fetch of the page shows no
  webcam at all. Read the raw HTML for `skaping.com/<resort>/<cam>/<view>`
  URLs. The player page's `og:image` gives the still JPG pattern
  (`skaping.s3.gra.io.cloud.ovh.net/…/YYYY/MM/DD/large/HH-MM.jpg`, every
  30 min, 403 when missing) for the planned background.
- **No Prettier config in `web/`.** `npx prettier --write` falls back to
  double quotes and rewrites a whole file; it also skips `.svelte` files.
  Keep the existing style (single quotes, 2 spaces) by hand.
- **Tuple types from `min_length` lists.** A pydantic list with
  `min_length=1` becomes a TS tuple (`[T, ...T[]]`) in the generated types:
  a plain `T[]` literal does not type-check in tests; build it with a typed
  helper (see `ruleOf` in `lib/webcams.test.ts`).
- **A tapped button keeps the focus.** After a mouse click or a tap on a
  chip, `document.activeElement` is that chip: a "don't fold while the focus
  is in the bars" guard then blocked folding for good after the first filter
  choice. Guard only keyboard focus (`matches(':focus-visible')`). To test it,
  tap with `Input.dispatchMouseEvent` (DevTools protocol): `element.click()`
  does not focus (see above).
- **Folding header vs scroll position.** The former header folded its rows,
  which changed the page height; at the bottom of a short page the browser
  then moved `scrollY` by itself, which read as a scroll up and reopened the
  bars (a loop). The header now changes no height (fixed, transforms only):
  keep it so. To test scrolling with the DevTools protocol, scroll by a relative
  amount (`scrollY - 140`): two absolute `scrollTo` past the end of a short
  page clamp to the same position and fire no event; screenshots of a
  scrolled page need `clip.y = scrollY`.
- **An image under positioned content.** The image of a ranking tile is
  absolutely positioned under the head and the track: both need
  `position: relative` and a `z-index` (the head 3, above the day swipe
  layer of a split track, with `pointer-events: none` except its links), or
  the image paints over them. The card body (`overflow: hidden`, radius)
  clips the image at the card's edge.
- **SVG mockups and quotes.** An `aria-label` with unescaped `"` makes the
  whole SVG invalid and GitHub shows a broken image; `render.mjs` escapes
  quotes (`esc`). Check the files with `xmllint --noout docs/tiles/*.svg`.
- **Accents clipped in small capitals.** A label with `line-height: 1` and
  `overflow: hidden` (for the ellipsis) cuts the accents of capitals: the
  time badge showed "MAN." for "MAÑ.". Keep `line-height` ≥ 1.3 on any
  clipped uppercase label (`BadgeTime.svelte` `.text`).
- **Room in a compact tile.** `--tile-compact-h` is a fixed height with
  `overflow: hidden`: everything stacked in it (head, leader, two rows)
  must fit, or the last row is clipped silently; titles stay on one line.
  Check `getBoundingClientRect()` heights of the `.ranking` cards (362 /
  172 px at 390 px) after any change to a tile part.
- **A grid inside a `<button>`.** The banner panel (a `<button>` with
  `display: grid` and only `grid-template-rows`) drew its content shifted
  to the right: a button centres its content-sized implicit column. Give
  such a grid `grid-template-columns: minmax(0, 1fr)`.
- **A leading space in a `<small>` unit.** `<small> cm</small>` rendered
  "18cm" (Svelte trims the leading space of an element's text, as for the
  hidden period): write the space in an expression, `<small>{' cm'}</small>`.
- **Config defaults are not applied on the site.** The site imports the raw
  YAML (`@rollup/plugin-yaml`): pydantic defaults (`home.limit`, `top`,
  `reliability`, `diversity`…) do not exist there. `lib/homeFeed.ts` repeats
  them in `DEFAULTS`; change both together, or write the value in the YAML.
- **Sunset relevance after sunset.** The `sunset` period runs to 22:00 (for
  the starry night), so the sunset tile kept full relevance at 21:00; the
  `sunset` steps drop to 0.4 at 20:00 (the real sunset moves from ~17:20 to
  ~21:00 over the season).
- **Exact-line test edits hit header comments.** `tests/test_config.py`
  replaces the first occurrence of a snippet in a copy of `config/`; the
  filters.yaml header comment quotes `levels: [mood_group, mood]`, so a test
  edited the comment and the config still loaded. Include the indentation
  and the newline (`"    levels: [mood_group, mood]\n"`) in such snippets.
- **Tile option `photo` is gone.** It is rejected by `bluebird validate`
  (use `visual: photo`); `compact` tiles reject `visual` and `webcam`.
- **BRA dates are UTC without a zone.** `DATEBULLETIN="2026-11-07T15:00:00"`
  is 16:00 in Paris (the bulletin is written "J vers 16h"); reading it as
  local time shifts the issue time by one or two hours. `DATEVALIDITE` is the
  day after at 18:00 UTC; `DATE_RISQUE_J2` is a date (00:00).
- **BRA split levels.** `RISQUE1` is always the lower band (`LOC1="<2100"`),
  `RISQUE2` the upper one (`LOC2=">2100"`, `ALTITUDE` the limit), but `LOC1/2`
  can also be `E`/`O` or `S`/`N` (geographic split, empty `ALTITUDE`): the
  side of a resort is unknown, so the higher level is kept. `EVOLURISQUE1/2`
  is the level later in the day (kept when higher).
- **Avalanche massif of a station.** The numbers were first guessed and five
  were wrong (Font-Romeu, Ascou-Pailhères, Le Mourtis, Piau-Engaly, La Pierre
  Saint-Martin). Check a new station against the official outlines
  (`metadata_massifs.geojson`, Météo-France on data.gouv.fr) with a
  point-in-polygon test, not by the département or the valley name.
- **An empty source is not always a failure.** Out of season the BRA API
  answers no bulletin; the gold and status steps used to report such a KPI
  `down`. An aggregator with `empty_ok` reports no result as `ok` (a missing
  silver table still fails it).
- **Sources on the back come from the declared datasets.** Every tile once
  cited every source of the day (the avalanche tile named Open-Meteo). Now
  `kpi_source_ids` reads the aggregator's `required_datasets` and
  `optional_datasets` (season: `required_columns`, and the pistes for domain
  or off-piste points): a dataset read with `ctx.silver_optional` but not
  declared would silently drop its source. `tests/diamond/test_kpi_sources.py`
  scans the aggregators for such reads.
- **Leading spaces vanish inside an element.** `<span class="visually-hidden"> {period}</span>`
  rendered without its space, so screen readers read "Risque d'avalanchedemain".
  Put the space in the expression (`{` ${period}`}`) when it matters.
- **A styled title draws outside its line box.** The tile `<h2>` clips its
  text (`overflow: hidden` for the ellipsis); the decorations of a
  `title_style` were cut off. `h2.styled` sets `overflow: visible`.
- **A percentage width inside a shrink-to-fit button.** The former place
  line was a `<button>` as wide as its content; its last breadcrumb step had
  `max-width: 70%`, a percentage of a width that depends on it, so the
  browser shrank the step to almost nothing ("Pyré…"). Give such content
  flex shrink factors instead (`flex: 0 100 auto` for the upper steps) and
  the button `width: max-content; max-width: 100%`.
- **Gradient text and `text-shadow`.** A word filled with
  `background-clip: text` and `color: transparent` shows its `text-shadow`
  through the letters (the gradient looked grey). Use
  `filter: drop-shadow()` on such text, never `text-shadow`.
- **Minified colours in canvas code.** The production CSS minifier writes
  the tokens' `rgba(70, 98, 138, 0.9)` as `#46628ae6`, and
  `getComputedStyle(...).getPropertyValue` returns it as written: a parser
  that only knew `rgba()` and 6-digit hex fell back to white, so the
  light-mode flakes were white on a white card in the build only.
  `rgbaOf` (`tiles/solo/tileSoloScene.ts`) reads every CSS hex form; check canvas
  colours on a production build, not only with `npm run dev`.
- **Custom properties leak into nested levels.** The gauge of the
  avalanche solo tile puts a `data-scale` swatch per level inside a tile
  that already has `data-scale`; on level 5 the tile's `--scale-fill`
  (chequered) was inherited by every swatch, since only level 5 sets it.
  A property read by nested elements must be set by every level
  (`--scale-swatch` in `base.css`), never only by one.
- **A windsock driven by sine waves looks jerky.** The first windsock set
  the angle of each part from sines every frame: the tip jumped with the
  gusts and the boundary of the filled part, and the motion read as
  mechanical. The cloth is now a small physical chain (`sockStep`:
  weight, wind, inertia, fixed 1/120 s steps so any frame rate moves it the
  same); motion comes from forces, never from positions set by a formula.
  Three more causes of jerks met there, measured in a Vitest loop (tip
  acceleration per frame): the lit side of the cloth was chosen point by
  point ("normal pointing up"), so a hanging tail swapped light and shade at
  every sway (keep one side all along); the screen's frames fell unevenly
  on the fixed steps, 0 or 2 steps a frame at 120 Hz (draw the cloth
  between its last two steps, `sockPose`); and a one-sided "stay straight"
  correction fought the length constraints and sent a whip to the tip
  (use the symmetric distance between a point and the one after next).
- **Clouds that look like bubble wrap.** Shading each puff of a canvas
  cloud on its own (a highlight per circle) drew a heap of spheres. Draw
  the soft silhouette first, light it as one mass with a vertical gradient
  (`source-atop`: bright top, dark base), add faint billows only, and
  render the sprite at half size (`CLOUD_RES` in `tiles/solo/tileSoloScene.ts`).
  A painted blue sky also hides the blue reliability dots: tiles whose
  effect `paintsSky` use the text colour for them, as on photos.
- **BRA snow depth dates.** `ENNEIGEMENT DATE="D"` is the snow cover
  on the morning of D (the weather of day D moves it to D+1; checked
  against the 2025/26 archive), and the oldest mornings of the seven-day
  history are often empty (`""`): skip them, never read them as 0 cm.
- **Room in the head of a solo tile.** Widening its right gutter by
  10 px (for arrows beside the badge) cut "Viento en altura" next to the
  "Mañana | Mediod." badge in Spanish. Keep the head's padding; measure
  `.name` `scrollWidth` against `clientWidth` in the three languages after
  any change to the head.
- **Pointer handlers on a layer without a role.** `onpointerdown` or
  `onclick` on a `<div>` makes svelte-check warn
  `a11y_no_static_element_interactions`. The day swipe layer of a split
  solo tile is a pointer shortcut whose keyboard path is the panels and
  the double-arrow buttons, so `TileSolo` adds its listeners in an
  `$effect` and the layer stays `aria-hidden`. A swipe on it is followed by
  a `click`: `swiped` keeps that click from opening the zoom.
- **Scroll snap follows a moving snap target.** A day jump of a solo
  tile first used a smooth `scrollTo`, which showed every time slot it
  skipped; an instant scroll plus a slide-in animation of the landed
  panel then still showed the neighbouring slot, since the browser
  re-snaps to the panel while it moves (`scroll-snap-type: x mandatory`).
  Animate the panel's children, never a snap target itself (`jumpDay` in
  `TileSolo.svelte`).
- **Import cycles between the effect modules.** `tileSoloScene.ts` builds
  `DEFAULT_COLOURS` from `tileSoloStake.ts`'s `DEFAULT_STAKE_COLOURS` when it
  loads; had `tileSoloStake.ts` imported `fade` from `tileSoloScene.ts`, a module
  (or test) loading `tileSoloStake.ts` first would read that constant before
  it exists. Shared colour helpers live in `tileSoloColour.ts`, imported by
  both; keep new effect modules free of imports from `tileSoloScene.ts`.
- **A KPI fed by the BRA source in pipeline tests.** The weather tests
  disable the BRA source (no API key); every KPI reading one of its
  datasets must be disabled with it in `without_avalanche_source`
  (`tests/_factories.py`), or the CI plan test lists it and the run waits
  for a dataset that never comes.

- **Headless Chrome on macOS has a share sheet that never answers.**
  `navigator.canShare({ files })` is true and `navigator.share` stays
  pending, so a test of the share button hangs with the menu busy. Stub
  `navigator.canShare = () => false` with
  `Page.addScriptToEvaluateOnNewDocument` (after `Page.enable`) and catch
  the download by wrapping `HTMLAnchorElement.prototype.click`, then read
  the blob URL with `fetch`.
- **Measuring a popover while it opens.** The share menu opens from
  `scale(0.92)` (`@starting-style`); `getBoundingClientRect()` in its
  `toggle` event returned the scaled width, and the menu sat 18 px off its
  button. Position from `offsetWidth` / `offsetHeight` (layout size).
- **A popover inherits the tile's styles.** The share menu is in the top
  layer but still inside the tile in the DOM: it inherited the scale
  tile's `color` and the painted tiles' `text-shadow`. Set `color`,
  `font` and `text-shadow` on the menu itself.
- **`navigator.share` after an async render.** Browsers need a recent tap
  (transient activation); drawing the image first can take long enough
  for Safari to refuse with `NotAllowedError`. The menu then keeps the
  file and shows a "Partager" button whose tap shares at once (never retry
  `share` without a new tap).
- **Hiding solo tiles for a screenshot.** Setting `display: none` on the
  solo tiles of the station page from a DevTools-protocol script (to bring
  one under the hero) left headless Chrome unresponsive: every later
  `Runtime.evaluate` timed out. A real short page (a tall window) works.
  Move the tile instead (`.solos` `prepend`), as for the KPI pages'
  `station-page-*.jpg`.
- **`setTimeout` past 24.8 days fires at once.** The demo payload is dated
  2027-01-15; viewed at the real date, the period-end timer of `App.svelte`
  got a delay over 2^31 − 1 ms, fired immediately, moved the clock and set
  itself again, in a loop: the home feed was rebuilt several times a second
  and the `animate:flip` of the tile slots restarted at frame 0 each time,
  leaving holes between tiles after a place change. `boundaryDelay`
  (`lib/periods.ts`) caps the delay; check the site with the real clock as
  well as a frozen one.
- **Icons in a canvas.** An SVG serialised from the page loses its CSS:
  `var()` and `currentColor` do not exist inside an image. `svgImage`
  (`tiles/solo/tileSoloShareRender.ts`) copies the computed `fill`, `stroke`,
  `stop-color` of every element (with `currentColor` resolved) before
  drawing it.
- **A text field widens its grid column.** The search view overflowed a
  390 px screen: its grid's implicit `auto` column took the input's
  intrinsic width. The shared `.view` grid sets
  `grid-template-columns: minmax(0, 1fr)`; do the same for any grid holding
  a large `<input>`.
- **Outlining a tile reached from the search** needs a DOM id on its slot:
  App looks the deck up by id (`id={deck.id}` on `.slot`) after the filter
  change; without it the `.spotlight` outline silently never shows.
- **A hidden filter still themes its tiles.** Hiding the Rewind filter
  (`enabled: false`) first turned its tiles' theme to `default`, since
  `tileModel` looked the theme up in the shown filters: theme lookups use
  `allFilters` (`lib/config.ts`).
- **An animated view wrapper and fixed elements.** A transform, even while
  an animation plays, makes an element the containing block of its fixed
  descendants. `.view-enter` (the fade-in of a view) only uses
  `animation-fill-mode: backwards`, so nothing is left on the wrapper once
  it ends, and the fixed header stays outside it.
- **A KPI computed from other KPIs.** The gold step runs one CI job per
  KPI in parallel, so `millesime` cannot read the other KPIs' gold files
  (they may not exist yet). It runs their aggregators itself on the silver
  tables (`AggregatorMillesime._inputs`), with their own params; a KPI
  built that way must be disabled with its inputs in the test factories
  (`without_avalanche_source`), and its datasets declared as the union of
  its inputs' (`required_datasets` / `optional_datasets`) for the sources
  on the back.
- **Measuring the bottom bar's lens.** The tabs change width while the bar
  shrinks, so their boxes are wrong mid-transition. The lens is placed by
  index (a third of the capsule each, `--lens-at`), never by measuring a
  tab; a fourth tab means changing that width.

- **Checks gated by a mode.** `_home_errors` only checked `relevance`
  (and the KPI `visibility` blocks) when `home.mode` was `scored`; switching
  the home page to `layout` silently turned off checks the mood pages still
  need, and five tests stopped raising. The checks now run whenever
  `relevance` is set, whatever the mode.

- **An observer's "below the screen" test.** The station island stayed
  hidden on phones: once the name crossed the line under the logo
  (`rootMargin: -<header-h>px` top), `PageStation` read `top > 0` as "the
  name is still below the screen", but a slow finger scroll reports the
  crossing while the name is still a few px from the top. Compare with the
  margin's line (`top > <header-h>`); a jump (`scrollTo`) hid the bug, so
  test with `Input.synthesizeScrollGesture` (touch) too.

- **A medal made for photos on a plain card.** The neutral medal (petit
  cru) is white glass with white ink, right on a photo; put beside the
  solo value on a light card it vanished. `BadgeMedal` reads
  `--band-ink-medal*` first (set only by `neutral`, plain-card colours in
  light mode, the photo ones in dark), then `--band-medal*`. Check every
  tone in both modes when a part made for images moves to a plain card.

- **Scrolling an expanded tile from a script.** Its `.frame` has
  `overflow: hidden` and is taller than its box, so a helper that picks the
  first element with `scrollHeight > clientHeight` scrolls the frame, not
  the `.content` scroller: the content slides up and the rows below the
  first screen look unpainted. Pick an element whose `overflow-y` is
  `auto` or `scroll`.

- **A variable named `state` in a component.** Like `effect` (above),
  `state` next to the `$state` rune is read as a store: adding a `$state`
  to `PageMenu.svelte`, whose service state was `const state = $derived(…)`,
  failed svelte-check with "Block-scoped variable '$state' used before its
  declaration". Name such variables otherwise (`serviceState`).

- **A ski area and a station share an address segment.** `stations/<massif>/<id>/`
  is a resort or a ski area; `parsePath` cannot tell them apart, so App
  resolves the id (`skiAreaOf`) and replaces the address by `placeRoute`.
  `bluebird validate` refuses an area id equal to a station id of the same
  massif. A fixture of `liveView` must be sorted like a real payload
  (ranking order is the payload's): an unsorted one gave wrong ranks in a
  `soloPanels` test.

- **No WebP encoder on the Mac.** `sips` reads WebP but cannot write it
  (`Can't write format: org.webmproject.webp`), and there is no `cwebp`,
  ImageMagick or `sharp`. Encode through headless Chrome: draw the JPEG on a
  canvas and `toDataURL('image/webp', 0.8)` from a DevTools-protocol
  script. Commons full-text search often answers
  `cirrussearch-too-busy-error`: list `categorymembers` of the place's
  category (`cmtype=file`) instead, then `prop=imageinfo`.

- **The share menu closes on scroll.** `TileSoloShare` closes its menu on
  any window scroll, and a closed menu drops the image being drawn
  silently (the status stays "Création de l'image…"). A DevTools-protocol
  capture that calls `scrollIntoView` and taps the share button at once
  got nothing: wait about 1.5 s after the scroll, then 700 ms after
  opening the menu before choosing a format. A debugger pause meanwhile
  lands in the effect's `requestAnimationFrame` loop, not in the share
  code.

- **A lead item in a snapping chip row.** The chips of `ChipBar` snap
  (`scroll-snap-align: start`), the place pill before them did not: a row
  overflowing by a few pixels (1024 px wide, 26 px) was snapped onto its
  first chip on load, so the place pill started 26 px left of the tiles.
  The first item of the bar snaps too (`.bar > :first-child`). Measure the
  first item's `left` against a tile's at several widths after any change
  to the row.

- **Avalanche massif outlines.** The outlines are the resource
  "DONNEES_EXPERTISEES_Metadata_massifs.geojson" of the data.gouv.fr dataset
  "Archive des Bulletins Avalanches" (found through the data.gouv.fr API,
  `api/1/datasets/archive-des-bulletins-avalanches/`; a web search for
  `metadata_massifs.geojson` finds nothing). Every resort was checked with a
  point-in-polygon test on 2026-12-23. That list has no massif 71
  (Andorre): an Andorran resort gets no bulletin.
- **Coordinates and elevations of a new resort.** Published figures
  disagree (Gavarnie 1850–2400 or 1830–2300 m). Take the centre of the
  resort's `aerialway` ways from Overpass (`around:3500` of its
  `landuse=winter_sports` area) and the terrain height of their ends from
  the Open-Meteo elevation API (`/v1/elevation`, 100 points a call), then
  round against the published figures; leave out access lifts (Artouste's
  cable car starts at 1150 m, the ski area at 1400 m).
- **A broken `bluebird` launcher.** `pipeline/.venv/bin/bluebird` keeps the
  path of the folder the venv was made in (`…/DATA/bluebird`) and fails
  with "No such file or directory" since the move to `DATA.nosync`; run
  `PYTHONPATH=src .venv/bin/python3 -m bluebird_pipeline.cli <command>`.

- **A wrapped item under `space-between`.** The "Voir la station" button
  of `TileSpotHero` sat on the right beside the sentence, but once the
  sentence took the width (desktop, some languages) the button wrapped
  alone on its line and went back to the left: `justify-content:
  space-between` puts a single item at the start. An item that must stay
  right in a wrapping flex row takes `margin-left: auto`.

- **Bright features behind the text of a solo tile.** The first sunset
  scene, drawn from a mockup, put the sun at 110 px from the top: on the
  real tile the value sits right under the head and the sentence runs from
  about 94 to 134 px (two lines), so the disc shone through the end of a
  one-line sentence. The sunset landscape is squeezed under the sentence
  (`HORIZON` in `tileSoloSunset.ts`). Keep the bright parts of a new scene
  (a sun, a glow) below 134 px or right of the text, and check them on the
  real tile with the longest sentence, not on a mockup.

- **A module-level name defined twice in `config.py`.** A second
  `_PLACEHOLDER` regex (for the `{note}` of the verdicts), written 300
  lines below the one of the KPI methods, replaced it for the whole
  module: `bluebird validate` then refused every `method` placeholder
  ("uses '{{window_end}}'"). Grep a private name before adding one
  (`_VERDICT_PLACEHOLDER` now).

- **Global rules against scoped `color: inherit`.** The ink rules of the
  painted tiles first lived in `base.css` as `[data-ink='dark'] {…}`: a
  Svelte rule such as `.title { color: inherit }` is scoped
  (`.title.svelte-xyz`, two classes) and won, so the title stayed white on
  the snow. They are written `body .painted [data-ink='…']`, one element
  more than any scoped rule of the tile parts.

- **A note measured with one sample for every unit.** Measuring `{note}`
  as "00 km/h" for every verdict made the sunset's Spanish sentences (a
  time, five characters) too long. `_verdict_note_sample` measures it as
  its driver writes it ("00:00" without a unit, "−00 °C", "00 cm").

- **A lone "!" on the second line.** French verdicts written with a plain
  space before `!`, `:` or `?` broke before the mark on a two-line tile.
  Write `\u00a0` before high punctuation in the `fr` verdicts of
  `kpis.yaml`.

- **No chart for a `levels` display.** `_chart_errors` gives `columns`,
  `range`, `timeline` to `value`, `rings` to `percent`: a station tile of a
  `levels` KPI (hard snow, easy conditions, chains, wind-blown snow) has no
  `chart` (the list), and `zoomChart.test.ts` allows that.

- **`vite preview` answers on IPv6 only.** A DevTools-protocol script
  loading `http://127.0.0.1:4173/` was refused: the preview server listens
  on `localhost` (`::1`). Use `http://localhost:4173/`. In such scripts
  `.row` also matches the Spot page's `<ul class="row">`: scope selectors
  (`.zoom button.row`).
- **A tile drawn in a narrower box.** Ranking tiles are laid out at
  358 px; a doc page's visual (padding 24 px) is 342 px wide at 390 px,
  so a tile at scale 1 was clipped on its right edge. `DocVisual` scales
  them by `fitted` (`min(scale, width / 358)`, `bind:clientWidth`); any
  new place drawing a ranking tile below 358 px does the same.

- **An effect that sets state it reads.** `PageDoc`'s open `$effect`
  first set the install doc's choice and then read it through
  `docPages(doc, choice)`: the effect depended on `choice`, so every toggle
  re-ran it and put the detected browser back (the toggles seemed dead).
  Set such state in `untrack` and compute from a local value.
- **Testing the install doc's detection** in headless Chrome:
  `Emulation.setUserAgentOverride` before loading (an iPhone or Samsung
  user agent); `setDeviceMetricsOverride({ mobile: true })` alone keeps the
  desktop user agent, so the doc shows "Sur ordinateur".

- **A reading width on a whole card.** The Spot hero's `.body` had
  `max-width: 40rem`: on a wide screen its head (danger icons) and its
  foot ("Voir la station") stopped in the middle of the card. Only the
  text block (`.main`) keeps the reading width; parts meant to sit at the
  card's right edge stay in a full-width row. Check such cards at 1600 px.

- **No `uv` on the PATH.** Run the pipeline with the project venv:
  `cd pipeline && PYTHONPATH=src .venv/bin/python3 -m pytest` (and
  `.venv/bin/ruff`).

- **`cp -R dir/` on macOS copies the contents, not the folder.** Copying
  the screenshots of several features with `cp -R out/*/ docs/features/current/`
  merged every folder into one: BSD `cp` treats a trailing slash as "the
  contents of". Copy folder by folder in a loop, or drop the slash.
- **Screenshots of the demo need the demo's clock.** The demo payload is
  dated 2027-01-15 (06:00 refresh): seen at the real date, every period is
  over or far ahead and the tiles are empty. The feature screenshots
  replace `Date` with a fixed clock (2027-01-15 09:40 Paris) through
  `Page.addScriptToEvaluateOnNewDocument`, set the prefs (`bluebird:locale`,
  `theme`, `intro=done`, `spot`, `favorites`) in `localStorage`, and stub
  `navigator.canShare` (see the share sheet above).

- **`upload-artifact` drops hidden files.** Since v4.4 it skips dotfiles
  unless `include-hidden-files: true`. The built site has none (the
  `.nojekyll` of `gh-pages` is written by `publish-gh-pages.sh`); a dotfile
  added to `web/public/` would silently vanish between the `build` and
  `publish` jobs of `deploy.yml`.

- **`fetch` of a `blob:` URL is blocked.** The policy's `connect-src` has
  no `blob:` or `data:`: a check script that read the downloaded share
  image with `fetch(blobUrl)` got a `securitypolicyviolation` that looked
  like a bug of the site. Read such an image with `new Image()` and
  `img.decode()` (`img-src` allows `blob:`), and keep site code free of
  `fetch` on `blob:` / `data:` URLs.
- **CSP checks need the build.** The policy only exists in `dist/` (the
  dev server has none): check with `BASE_PATH=/bluebird/ npm run build`
  and `BASE_PATH=/bluebird/ npx vite preview`, listening for
  `securitypolicyviolation` (`Page.addScriptToEvaluateOnNewDocument`) and
  `Log.entryAdded` over the DevTools protocol.

- **GoatCounter's versioned script sends more.** `count.v5.js` (fixed,
  with a published SRI hash) sends the screen width, height and pixel
  ratio; the unversioned `count.js` of 2026-12-23 sends the width only,
  which is what the privacy page says. The site self-hosts the latter
  rather than loading the former with `integrity`. Read what a new copy
  sends before updating it (`update-goatcounter.sh`).

- **Short names cut in half.** Piau-Engaly, Porté-Puymorens and
  Ascou-Pailhères were shown "Piau", "Porté", "Ascou"; since 2026-12-23 no
  station sets a `short_name` (the owner wants full names) and a name too
  wide scrolls (`TileMarquee`). Decide by measured width, never by a count
  of characters: the leader's name beside a value has about 162 px at
  390 px, less beside a long value. A marquee's copy stays out of the flow
  (`position: absolute`): in the flow it doubles the name's width and a box
  that hugs its content (the header island) grows; and avoid
  `container-type` on such a box, which gives it no width of its own.

- **A flex item with `min-width: 0` beside a long name.** The Millésime
  leader's `.score` (value and band medal) had `min-width: 0`: once the
  resort's name was too long, flex shrank it below its content, so
  "91/100" ran into the reliability dots and the medal read "PREMIER C…",
  while plain values (`white-space: nowrap`, `min-width: auto`) never
  shrank. A value block beside a name takes `flex: none`; the name scrolls
  (`TileMarquee`). Test with a long name: the demo's leaders are short.

- **Width transitions to a text's own width.** The alert capsule first
  grew its name with `max-width` from 0 to a guess: a short name reached
  its width early in the transition and stopped dead, a long one was cut.
  It animates a one-column grid from `0fr` to `1fr` (`.reveal` of
  `AlertCapsule.svelte`), whose item has `min-width: 0` and `overflow:
  hidden`; padding goes on an inner span, never on that item (it would
  keep its padding at `0fr`). An `$effect` that bumps a counter it reads
  (`round += 1`) reruns itself: write it in `untrack`.

- **A capsule wider than the screen.** The alert capsule had
  `max-width: 100%`, yet "Visibilidad · 100 %" ran 28 px past a 360 px
  screen: its parent grid's implicit `auto` column grew to the capsule's
  `max-content`, so 100 % meant the capsule itself. The parents
  (`.alerts` of `PageStation`, `PageSpot`, `DocVisual`) set
  `grid-template-columns: minmax(0, 1fr)`, and only the slot in front may
  shrink. Its ellipsis must not show while the round grows (the text box
  is as wide as the growing column): `text-overflow` switches to
  `ellipsis` after `--capsule-move` (`transition-behavior:
  allow-discrete`). Measure the longest name and value of each language
  at 320, 360 and 390 px after any change to its text.

- **A new advisory fails CI on any pull request.** The `audit` job of
  `ci.yml` checks the locked dependencies, not the change: when a package
  gets an advisory, every open pull request goes red until it is updated
  (`uv lock --upgrade-package <name>`, `npm audit fix`; certifi 2026.7.22,
  PYSEC-2026-4320, on 2026-12-23). Without `uv` on the Mac, run the audit
  from a scratch venv: `python3 -m venv <scratch>/audit &&
  <scratch>/audit/bin/pip install uv pip-audit`, then from `pipeline/`
  `uv export --frozen --format requirements-txt --no-emit-project -o req.txt`
  and `pip-audit --strict --disable-pip --require-hashes -r req.txt`
  (`--disable-pip` needs the hashes `uv export` writes).

- **A sideways row clips both ways.** `overflow-x: auto` turns
  `overflow-y` to `auto` too, so the big rank number of a Spot card,
  which rises above the card, was cut at the row's top with a negative
  `top`. The row item keeps the room inside it (`li.ranked` padding
  `--spot-rank-rise`, the number at `top: 0`); the number's left lean
  stays inside the row's side padding (`--gutter`). It is SVG text placed
  in em (`y="0.72em"`, Barlow's figures are 0.7 em tall), so its top sits
  where the code says in every browser, unlike HTML text.

- **Day 0 is falsy.** The chosen day became a number (`SpotDay`, an
  offset 0 … 6) with the 7-day horizon; `spotSample` (`lib/docs.ts`) kept
  `if (!day) return null` and the doc's Spot visual vanished on today.
  Compare offsets with `=== undefined`, never `!day`.
- **More days in pipeline tests.** With `horizon_days: 7` every aggregator
  computes the later days its frame covers: tests that list every expected
  period key (`test_live_conditions.py`) filter results to the days they
  check, and a check of the Millésime against its inputs must accept a
  missing optional input (the avalanche bulletin stops after tomorrow).
- **`scrollIntoView` on a panel scrolls its track.** A DevTools-protocol
  capture that called `scrollIntoView` on an empty panel to bring its tile
  on screen also scrolled the tile's sideways track to that panel, so the
  tile showed another day than the date menu: scroll the card
  (`closest('section')`), never a panel.
- **A menu's implicit grid column.** The date menu's calendar ran past the
  window: `AppMenu`'s `.menu` grid had an implicit `auto` column that grew
  to the seven day buttons. It sets `grid-template-columns: minmax(0, 1fr)`
  (same pitfall as the search field).

- **A config field named after one of its uses.** The periods' `chip`
  labelled the `slot` filter level, but `timeLegend` (`lib/periods.ts`,
  the guide's legend of the moments) read it too: removing the level
  would have left the legend with the short badges ("AM", "Mañ."). It is
  now `name`. Grep the site for a field before removing it with a
  feature.

## 9. Definition of done

A change is done when all of these pass locally:

```bash
cd pipeline && uv run ruff format --check . && uv run ruff check . \
  && uv run bluebird validate && uv run bluebird schemas --check && uv run pytest
cd ../web && npm run gen:types && git diff --exit-code -- src/lib/generated \
  && npm run check && npm test && npm run build
```

CI also runs the dependency audit (`audit` job; locally `cd web && npm
audit`, and the pip-audit recipe of §8).

…and, for UI changes, the page was looked at on a 390 px wide viewport in
light and dark mode, in French, English and Spanish. Update README.md, PROJECT.md and
this file when behaviour, commands or conventions change.

## 10. Roadmap context

The state of every feature is in `docs/features/current.md` (in the code)
and `docs/features/future.md` (to come), each feature with its own page
(`docs/features/<current|future>/<id>/<id>.md`; the plan of a future
feature is there); this section only gives the context an agent needs
while coding.

The KPI view's place is a massif (the menu groups massifs by continent; ski areas are in the rankings); adding the
Alps or foreign resorts is configuration, but mind the Open-Meteo ensemble
quota (every location weighs) and the payload size of large massifs
(docs/features/future.md "Alps and cross-border resorts").
Indicators are grouped into six categories (Snow, Snow quality, Sky,
Comfort, Getting there, Safety; PROJECT.md "Categories" and "Future
indicators"), the level-1 filters today. Future live KPIs that the
fetched data already allow (PROJECT.md "Future indicators", 2026-12-17
ideas): fresh snow from the bulletin (`NEIGEFRAICHE`, certified), skis on
down to the base and the snow melting at the base (from
`snow_depth_base`), wind-packed snow, goggles or sunglasses, photochromic
goggles (yes when sunny and cloudy hours take turns in the ski day, no
when all sun or all cloud: a `levels` display), lunch on a sunny terrace;
the others need new data (UV index, a base band in the ensemble, gusts,
wind direction for the foehn, storm energy, school holidays, nordic
sites). Ideas from free public APIs (publicapis.dev, 2026-12-17; quotas and
endpoints not checked yet): without a key, Saharan dust and air quality or
pollen (Open-Meteo air quality), radar snowfall (RainViewer), astronomy
seeing (7Timer!), ISS passes (orbits computed in the pipeline), airport
forecasts (AviationWeather), Spanish school holidays (OpenHolidays,
Nager.Date); with a free key (owner's approval first, AGENTS.md §4):
Spanish avalanche bulletin (AEMET OpenData), train access (Navitia), EV
chargers (Open Charge Map); the
avalanche danger relays the Météo-France bulletin (BRA), whose observed snow
depth feeds the snow on the ground (`snow_depth_base`, `snow_depth_summit`; their solo tiles show a snow stake buried to the depth, rimed with ice at the top; coefficients to refit each
season against the archive, the live error to follow); its fresh snow
forecast (`NEIGEFRAICHE`) and wind are unused so far. The Mood filter (wish of the day) is built;
planned moods: Côté village, Je monte ce week-end, mood-specific
thresholds. Planned filter levels (docs/features/future.md): activity (a feature apart from the moods) (level 1, next to the Rewind) → category →
terrain (piste difficulty from `domain_features`, instead of a skier level)
(the day and the time slot stay out of the filters: date menu and swipe), `MAX_FILTER_LEVELS` 4, single-choice levels skipped.
Reference pistes/lifts are used by the Rewind (domain and off-piste
sampling points) but not by any live KPI or tile yet. Future KPIs (live,
Rewind, All Time) are listed in PROJECT.md "Future indicators"; future
features, their state and feasibility in docs/features/future.md (features in the
code, published or in test, in docs/features/current.md). The home
page follows the layout order (`home.mode: layout`); the visibility score
(`lib/homeFeed.ts`, `scored` mode) is kept; still to come
for it: popularity (local preferences only) and novelty (needs the
day-to-day history).
The 7-day horizon is built (branch `feat/weekend-periods`: day tones
`weekend` and `later`, the date menu, reliability caps, empty panels);
still to come: a weekend mood or a `week` filter level kind, time slots
after tomorrow if ever useful (`slot_days`).
Animated KPI banners (docs/features/future.md): when `visual: photo` finds no
free photo, `TileArt.svelte` would animate a scene per KPI (falling snow,
sun rays, fog, stars…) in SVG/CSS, inside the banner only (invariant 14:
the page background stays plain), paused off screen and static with
reduced motion; photos stay the first choice (Openverse, CC licences).
The station page v1 is built (twenty-two solo tiles shown, every live KPI but snowfall, the Millésime first, search, links from the
rankings, a share button on every solo tile making a 4:5 or 9:16 image on
the device); next for it: more solo tiles and their sizes, an order or
filters per resort, a phrase of the day replacement. Sunset v2 ideas
(look west along the sun's azimuth, clouds by layer and a "sky on fire"
reading, a sea of clouds as a bonus, the real horizon from an elevation
model, a finer window, dust, calibration, where to watch it; the sun placed
by its azimuth on the tile) are in `docs/kpi/current/sunset_chance/sunset_chance.md`.
The navigation bar is built (Spot, KPI, Menu, global search, a liquid
glass lens moving between tabs; a rail on desktop) with the centred header
and its floating row of glass pills, always shown on the KPI view. Possible next: drag
the lens across the tabs, like iOS. The Rewind and Mood filters are hidden
(`enabled: false`) until they come back.
Tile axis ready for what comes next: `visual: webcam`
(the leading station's live webcam image as the tile background, today only,
once Skaping or the resort agrees; docs/features/future.md has the image URL
pattern and the constraints). Until then only the LIVE link exists.
The Spot page v1 is built (starting city or browser position, estimated
drives); next for it (docs/features/future.md): v2 real road times (replace
`driveMinutes` / `reachOf` in `lib/spot.ts` with precomputed times, winter
passes excluded; routing source needs the owner's approval), v3 alerts on
the favourite resorts (the favourites themselves are built).
Alerts v1 are built (five families, a capsule on the Spot and station
pages, `AlertsExpanded`, thresholds in `alerts` of `layout.yaml`, never
constants in code); next (docs/features/future.md "Alerts v2"): Météo-France
weather vigilance, rain on snow, UV, AEMET for Spain.
Planned "Autour de moi" place choice on the KPI view, first of the place menu
(docs/features/future.md): the N nearest stations by road within one hour's drive. Road
times come from drive-time isochrones per station (15/30/45/60 min, winter
passes excluded) precomputed by `bluebird reference` and committed as
reference data; the site tests the browser position against them locally,
never sends or stores it, and narrows views with `viewFor(…, only)`
(invariant 24). No routing API at runtime.
Planned human KPI texts (docs/features/future.md): question-style
descriptions, tips and word verdicts per value band, a plain method summary
beside the technical `method` (folded on the back), human reliability
wording and friendlier back labels; new `{fr, en, es}` KPI fields validated
against the params, plus a voice guide. Open: tu or vous, humour level.
Planned tile effects (docs/features/future.md): a layer between a tile's
background and its text, `permanent` (looping, e.g. falling snow on Snow
tiles; paused off screen and when turned) or `flash` (once per view, started
by an `IntersectionObserver`, e.g. a sun glint on Bluebird day); off or
static with reduced motion, inside the tile only (invariant 14).
Other planned features (docs/features/future.md): odds that move (↑/↓ against
the previous refresh, a `previous`/`delta` in the payload), calendar alerts
(static `.ics` feeds written by the `publish` job), sharing a tile (canvas image, place and filters in the
address), offline mode (the manifest is done: a service worker caching the app and the last payload), a phrase of the day at the
top of the station page (rule-based templates; dropped from v1), and yesterday's
verdict, which needs a **day-to-day history per station per KPI** (each
refresh's probability and median value per period, with the observed
outcome, append-only per-season files on `gh-pages`) also feeding
probability calibration. An MCP connector for AI assistants is much later and
not a priority; no open-data page is planned.
Place stories (full-screen highlights of the day for the chosen place,
docs/features/future.md) reuse `viewFor(…, only)` and the visibility
score of `lib/homeFeed.ts`; the current tile design stays (a 2026-11 redesign study kept it).
For the sunniest resort, use the stored `shortwave_wm2`, not `sunshine_s`
(see §8). Planned next (see PROJECT.md): high avalanche danger days for the
Rewinds from the public BRA archive (data.gouv.fr, no key, same parser),
resort opening status (`lifts_open`, `pistes_open`, today only, an
observed state; feeds without a key open-piste and SkiRadar cover ~14 of
the 18 stations measured (before the 2026-12-23 additions), docs/features/future.md; owner's approval needed; next
feature: audit week first, then Lumiplan / N'PY access, same-day and
consistent readings only, never Lumiplan's undocumented endpoints without
an agreement), slope/aspect from an IGN or
Copernicus elevation model, 7-day trend tile, map tile using
`domain_features`, more massifs (Alps), probability calibration against
observed snow using the gold history.
