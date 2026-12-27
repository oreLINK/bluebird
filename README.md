<div align="center">

<img src="web/public/favicon.svg" width="88" height="88" alt="Bluebird logo: a ski goggle">

# Bluebird

**Ski-condition odds for French ski resorts, refreshed every 6 hours from ensemble weather forecasts.**

[![CI](https://github.com/oreLINK/bluebird/actions/workflows/ci.yml/badge.svg)](https://github.com/oreLINK/bluebird/actions/workflows/ci.yml)
[![Data refresh](https://github.com/oreLINK/bluebird/actions/workflows/refresh.yml/badge.svg)](https://github.com/oreLINK/bluebird/actions/workflows/refresh.yml)
[![Deploy](https://github.com/oreLINK/bluebird/actions/workflows/deploy.yml/badge.svg)](https://github.com/oreLINK/bluebird/actions/workflows/deploy.yml)
<br>
![Python 3.12](https://img.shields.io/badge/python-3.12-3776AB?logo=python&logoColor=white)
![Svelte 5](https://img.shields.io/badge/svelte-5-FF3E00?logo=svelte&logoColor=white)
![TypeScript 6](https://img.shields.io/badge/typescript-6-3178C6?logo=typescript&logoColor=white)
![Hosted on GitHub Pages](https://img.shields.io/badge/hosting-GitHub%20Pages-222?logo=github)
![UI: FR · EN · ES](https://img.shields.io/badge/UI-FR%20%C2%B7%20EN%20%C2%B7%20ES-0b2a5b)

[Live site](https://orelink.github.io/bluebird/) ·
[Product overview](PROJECT.md) ·
[Tiles](TILES.md) ·
[KPI pages](docs/kpi/README.md) ·
[Features](docs/features/current.md) ·
[AI briefing](CONTEXT.md) ·
[Agent rules](AGENTS.md)

</div>

---

Bluebird is a **static, mobile-first website** backed by a **Python data
pipeline**. Four times a day, the pipeline downloads ensemble weather
forecasts (91 scenarios from ECMWF and DWD), turns them into probabilities for
every resort and time slot, and publishes small JSON files that the site
ranks like a sports-betting page. Everything, hosting and storage included,
runs on GitHub: no server, no database, no paid service.

This README is written for **developers of the project**. Site users should
read [PROJECT.md](PROJECT.md); AI agents read [AGENTS.md](AGENTS.md) and
[CONTEXT.md](CONTEXT.md).

## Highlights

- **Spot**, the home page: the best resorts within reach of a city or of
  the device's position (kept on the device), today or tomorrow: "your spot
  of the day" (the best Millésime once the drive is counted), then rows of
  photo cards (best resorts, closest, most snow, fresh powder, off-piste, blue
  skies).
- **Millésime**, a rating of the ski day out of 100, from 50 like a wine (grand cru to piquette)
  built from the live indicators below, pinned first on the KPI page.
- **22 live indicators** in six categories (snow, snow quality, sky, comfort,
  getting there, safety), each computed for seven days: today and tomorrow
  per time slot (morning, lunchtime, afternoon, evening, night) and for the
  whole day, then the whole day of the five days after; the
  avalanche danger is relayed as is from the Météo-France bulletin, and the
  snow on the ground at the bottom and the top of the slopes starts from the
  bulletin's snow depth and adds the ensemble's snowfall and melt since.
- **Rewinds**: season indicators that review a closed season from
  archived forecasts. The first one, *Rewind 25/26* (1 December 2025 – 1 May
  2026, Pyrenees), ranks the resorts on season snowfall, longest snowfall,
  snow on the slopes and off-piste, ideal snow cover days and white days
  (hidden for now, with the Mood filter).
- **28 Pyrenean resorts** (every French alpine resort), among them one ski area of two (Grand Tourmalet:
  La Mongie and Barèges), navigated by place (continent → massif → ski area)
  and by filter levels (category → sub-category); the day is chosen in the
  date menu and each tile swipes through its time slots.
- **A navigation bar** at the bottom (a side rail on a computer): Spot, KPI,
  Stations (every resort, massif by massif), Search (everything: resorts,
  KPIs, pages, settings) and Menu (appearance, language, pages).
- **A page per resort** (`/stations/<massif>/<station>/`), found with the
  search, the list of resorts or from any ranking: its photo, flags and elevations, then
  one "solo" tile per indicator, swiped through its periods, with a
  sentence written in advance for each value, and a share button that
  makes an image of the period shown (post 4:5 or story 9:16) on the
  device.
- **Configuration first**: massifs, stations, KPIs, labels, tiles and layout
  live in YAML; most changes need no code.
- **One typed contract** between Python and TypeScript, generated from
  pydantic models and checked in CI.
- **Resilient refreshes**: one CI job per source, KPI and massif, with a
  fallback to the last valid values and a public service-status page.
- **Accessible and trilingual**: French (default), English and Spanish, light
  and dark mode, reduced motion and transparency respected.

## Table of contents

- [Quick start](#quick-start)
- [Architecture](#architecture)
- [Tech stack](#tech-stack)
- [Repository layout](#repository-layout)
- [Commands](#commands)
- [Data model](#data-model)
- [Configuration reference](#configuration-reference)
- [Extending Bluebird](#extending-bluebird)
- [Frontend](#frontend)
- [Tiles on the site](#tiles-on-the-site)
- [Home page visibility score](#home-page-visibility-score)
- [Testing and quality](#testing-and-quality)
- [CI/CD and deployment](#cicd-and-deployment)
- [Data sources, limits and licences](#data-sources-limits-and-licences)
- [Troubleshooting](#troubleshooting)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [License](#license)

---

## Quick start

### Prerequisites

| Tool | Version | Used for |
|---|---|---|
| [uv](https://docs.astral.sh/uv/) | latest | Python environment (installs Python 3.12 itself) |
| Node.js + npm | 22 | Website |
| [GitHub CLI](https://cli.github.com/) | latest | One-time GitHub setup only |

> [!WARNING]
> **Synced folders (iCloud Drive, Dropbox).** Do not keep the Python
> virtualenv in a synced folder. iCloud flags files in `.venv` as hidden and
> Python 3.13+ silently ignores hidden `.pth` files, which breaks the
> editable install (`ModuleNotFoundError: bluebird_pipeline`). Clone outside
> iCloud, or point uv elsewhere:
> `export UV_PROJECT_ENVIRONMENT="$HOME/.venvs/bluebird"`.
> `node_modules` also syncs thousands of files; prefer a non-synced clone.

### Run the pipeline

```bash
cd pipeline
uv sync                      # create the environment
uv run bluebird validate     # check config/ and plugins
uv run bluebird run          # fetch live data, write data/{bronze,silver,gold,diamond}
uv run pytest                # tests (no network)
```

A live run takes a few seconds (one grouped request per source). Output goes
to `<repo>/data/`, which is git-ignored.

### Run the website

```bash
cd web
npm ci
npm run dev                  # http://localhost:5173, served from the demo files in web/public/data
```

To see your own pipeline output, copy it over the demo files with
`cp -R ../data/diamond public/data/`. Do not commit the result; rebuild the
demo with `uv run bluebird demo`.

---

## Architecture

```mermaid
flowchart LR
    cfg[("config/*.yaml<br/>massifs · stations · KPIs<br/>tiles · layout · sources")]
    subgraph pipeline["pipeline/ · Python"]
        direction LR
        bronze["bronze<br/>Extractor*<br/>raw .json.gz"] --> silver["silver<br/>Transformer*<br/>tidy .parquet"]
        silver --> gold["gold<br/>Aggregator*<br/>KPIs .parquet"]
        gold --> diamond["diamond<br/>Displayer*<br/>site .json"]
    end
    apis(["Weather APIs<br/>Open-Meteo"]) --> bronze
    cfg --> pipeline
    cfg -- "bundled at build time" --> web
    diamond -- "refresh.yml, every 6 h" --> pages[("gh-pages<br/>data/")]
    pages -- "fetched at runtime" --> web["web/ · Svelte 5 + Vite"]
    web --> phone(["Phone browser"])
```

| Principle | What it means |
|---|---|
| **Static site** | No server, no database: the pipeline writes JSON files, the site reads them. |
| **Medallion layers** | Each layer is a Python sub-package with one abstract base class and one plugin file per implementation. A plugin registers itself with a decorator, so a new source or KPI is a new file. |
| **Configuration first** | Massifs, stations, KPI parameters and labels, tiles and their order live in YAML. |
| **One contract** | The diamond JSON shape is defined once as pydantic models, exported as JSON Schema and turned into TypeScript types. CI fails when the two sides drift. |
| **Few API calls** | Each source is fetched with one grouped request per refresh (every station and elevation band at once), four times a day. |

## Tech stack

| Area | Technology |
|---|---|
| Pipeline | Python 3.12, uv, pydantic, polars, httpx, Parquet (zstd) |
| Website | Svelte 5 (runes), TypeScript 6, Vite, `@rollup/plugin-yaml`; no UI framework (≈ 32 KB of gzipped JavaScript) |
| Fonts | Sora (text, titles, values), Barlow Semi Condensed ExtraBold Italic (logo only), OFL, self-hosted with `@fontsource` |
| Quality | ruff, pytest, svelte-check, Vitest, actionlint; pip-audit, npm audit and Dependabot for the dependencies |
| CI/CD | GitHub Actions; site and data published on GitHub Pages (`gh-pages`) |

## Repository layout

<details>
<summary><strong>Show the tree</strong></summary>

```
bluebird/
├── README.md                  # developers (this file)
├── PROJECT.md                 # site users: purpose, features, roadmap, limits
├── CONTEXT.md                 # AI agents: architecture, invariants, recipes, pitfalls
├── AGENTS.md                  # AI agents: mandatory rules for every prompt
├── TILES.md                   # tile axes with pictures + inventory of every tile
├── SECURITY.md                # how to report a vulnerability privately, scope, rules
├── CLAUDE.md                  # imports AGENTS.md + CONTEXT.md for Claude Code
├── docs/tiles/                # render.mjs → mockups of TILES.md (generated SVGs)
├── docs/kpi/                  # one page per KPI: current/<id>/ (source to screen, screenshots), future/<id>/ (to come)
│   ├── current.md, future.md  # the two indexes (state pills, summary, date added)
│   └── README.md              # layout, page templates, checks
├── docs/features/             # one page per feature: current/<id>/ (in the code), future/<id>/ (to come)
│   ├── current.md, future.md  # the two indexes (state pills, summary, date added)
│   └── README.md              # layout, page templates, checks
├── config/                    # human-edited configuration (single source of truth)
│   ├── massifs.yaml
│   ├── stations/<massif>.yaml
│   ├── kpis.yaml
│   ├── filters.yaml
│   ├── tiles.yaml
│   ├── layout.yaml
│   ├── sources.yaml
│   ├── periods.yaml           # time slots of the ski day (morning, evening…) and their labels
│   ├── pages.yaml             # Menu links + full-window pages (about, reading a tile, service status, legal notice, privacy)
│   ├── rewinds.yaml           # Rewinds: closed seasons and their season KPIs
│   ├── reference/<dataset>/<massif>.geojson  # fetched once a season (`bluebird reference`)
│   ├── rewind/<id>/<massif>.hourly.parquet, .json  # GENERATED by `bluebird rewind`, committed
│   └── schemas/*.schema.json  # GENERATED by `bluebird schemas`
├── pipeline/                  # Python package `bluebird_pipeline`
│   ├── pyproject.toml  uv.lock  .python-version
│   ├── src/bluebird_pipeline/
│   │   ├── cli.py             # `bluebird` command
│   │   ├── config.py          # pydantic models of every YAML file + cross-checks
│   │   ├── registry.py        # plugin registry + autodiscovery
│   │   ├── context.py         # RunContext: config, storage, dates, silver access
│   │   ├── runner.py          # runs the layers in order, isolates failures, gold fallback
│   │   ├── report.py          # step reports (ok / partial / stale / down) of each unit
│   │   ├── checks.py          # config ↔ plugin consistency checks
│   │   ├── schemas.py         # JSON Schema export
│   │   ├── reference.py       # reference data: refresh, committed files, loading
│   │   ├── rewind.py          # Rewinds: season archive, season KPIs, committed files
│   │   ├── geo.py             # distances and offsets on [lon, lat] points
│   │   ├── demo.py            # synthetic demo data for the frontend
│   │   ├── storage/           # Storage interface, LocalStorage, key conventions
│   │   ├── bronze/            # base.py + extractor_*.py
│   │   ├── silver/            # base.py + transformer_*.py
│   │   ├── gold/              # base.py + aggregator_*.py
│   │   └── diamond/           # base.py + models.py + displayer_*.py + _status.py (status.json)
│   └── tests/                 # mirrors the layer folders
├── web/                       # Vite + Svelte 5 + TypeScript
│   ├── src/
│   │   ├── App.svelte  main.ts
│   │   ├── lib/               # config, data loading, periods, status, i18n, formatting
│   │   │   └── generated/     # GENERATED TypeScript types (npm run gen:types)
│   │   ├── tiles/             # registry.ts, tileModel.ts, options.ts, summary.ts (see "Naming" below)
│   │   │   ├── ranking/       # TileFull, TileBanner, TileCompact (all TileRanking), TileRankingExpanded, TileRankingRow, TileTitleStyled
│   │   │   ├── solo/          # TileSolo (station page), TileSoloExpanded, TileSoloEffect, TileSoloShare, tileSolo*.ts
│   │   │   ├── station/       # TileStation (the resorts of a ski area, on top of its page)
│   │   │   │   └── charts/    # Chart* of the expanded solo tile (not shown for now)
│   │   │   └── parts/         # shared by every format: TileExpanded, TileArrows, tileTrack, TileBack, TileArt, TileMedia, TileSkeleton, TileFallback, Badge*, ReliabilityDots
│   │   ├── components/        # the app around the tiles: App*, Page*, Picker*, ChipBar, AppSeason, Flag, FlagCountry, Icon
│   │   ├── assets/photos/     # banner photos + credits.yaml (see its README)
│   │   └── styles/            # tokens.css, base.css
│   ├── public/                # vendor/goatcounter/count.js (self-hosted copy), favicon.svg, apple-touch-icon.png, manifest.webmanifest + icon-*.png; data/diamond/ = demo data for local development only
│   └── scripts/               # gen-types.mjs, update-goatcounter.sh, make-apple-icon.sh (+ apple-touch-icon.svg, icon-maskable.svg sources)
├── scripts/
│   ├── setup-github.sh        # one-time GitHub setup (run manually)
│   ├── ci/publish-gh-pages.sh # used by workflows to write gh-pages
│   └── ci/fetch-gh-pages-data.sh # restores published gold/diamond (read-only)
└── .github/
    ├── actions/setup-pipeline/ # composite action: uv + pipeline install
    ├── dependabot.yml         # weekly grouped dependency updates (npm, uv, GitHub Actions)
    └── workflows/             # ci.yml, deploy.yml, refresh.yml, reference.yml, rewind.yml, guard-gh-pages.yml
```

</details>

### Naming

Site components are named after what they are, with a shared prefix so the
file lists read as families:

| Prefix | What | Examples |
|---|---|---|
| `Tile<Format>` | A tile format, rendered from `format` of `config/tiles.yaml` | `TileFull`, `TileBanner`, `TileCompact`, `TileSolo` |
| `Tile<Part>` | A part of a tile, or a variant of a tile | `TileRanking` (the three ranking formats), `TileExpanded` (the expanded window), `TileArrows`, `TileBack`, `TileRankingRow`, `TileRankingExpanded`, `TileSoloExpanded` |
| `Badge<Kind>` | A small mark on a tile | `BadgeTime`, `BadgeCertified`, `BadgeLive`, `BadgeRewind`, `BadgeStale`, `BadgeValue` |
| `Chart<Kind>` | A chart of the expanded solo tile | `ChartForecast` (dispatcher), `ChartValue`, `ChartTimeline`, `ChartRings`, `ChartProfile` |
| `Page<Name>` | A full page, a view of the navigation or the content of a page block | `PageStation`, `PageStations`, `PageSearch`, `PageMenu`, `PageInfo`, `PageDoc`, `PageStatus`, `PagePrivacyData`, `PagePrivacyCount` |
| `Picker<Name>` | A view to choose something | `PickerPlace` (the place pill and its menu), `PickerReach` (starting point and longest drive), `PickerDay` (the date menu) |
| `App<Name>` | The frame of the site | `AppHeader`, `AppNav` (bottom bar and side rail), `AppLogo`, `AppLogoMark`, `AppSheet`, `AppMessage` |

Plain TypeScript modules of a component family start with its name in
camelCase (`tiles/solo/tileSoloScene.ts`). Words: a tile has a **front** and
a **back**; a solo tile opens into the **expanded** tile; the dots say the
**reliability** (`reliability` in the published JSON; the pipeline's gold
results still call it `confidence`); a filter's level 2
is its **sub-categories**; stations sharing a lift pass form a **ski area**
(*domaine* in French, `ski_area` in the config, "area" in the site code);
a Rewind KPI is a **season** KPI.

---

## Commands

### Pipeline (`cd pipeline`)

| Command | What it does |
|---|---|
| `uv run bluebird validate` | Validate every YAML file, cross-references and plugin parameters. |
| `uv run bluebird run` | Run all layers for the current ski day (Paris time; it starts at 06:00) on daily sources, then write `diamond/status.json` and the manifest. |
| `uv run bluebird run --layer gold` | Run one layer (`bronze`, `silver`, `gold`, `diamond`). |
| `uv run bluebird run --date 2026-12-14 --layer gold` | Recompute a stored ski day. Live APIs always return the current forecast, so only use `--date` with `silver`, `gold` or `diamond` on data already in storage. |
| `uv run bluebird run --massif pyrenees` | Restrict to one massif (repeatable). |
| `uv run bluebird run --source open_meteo_forecast` | Run selected daily or `on_demand` sources only. |
| `uv run bluebird run --layer gold --kpi snowfall_chance` | Compute only these KPIs (repeatable), as one CI job per KPI does. |
| `uv run bluebird run --run-id 20261214T050700Z` | Pin the run start: every CI job of a refresh shares the id chosen by `plan`. Refused with the bronze layer when older than 3 hours. |
| `uv run bluebird run --report r.json --export out/` | Write the step report (JSON) and copy the files written to `out/` (CI artifacts). |
| `uv run bluebird run --data-dir /tmp/x` | Use another storage root (also `BLUEBIRD_DATA_DIR`). |
| `uv run bluebird run --strict` | Exit non-zero on any error (default: only if nothing was produced). |
| `uv run bluebird plan [--json]` | List the units of a refresh: run id, ski day, sources, silver datasets, KPIs, massifs (the CI matrices). |
| `uv run bluebird status --reports DIR [--run-id ID] [--summary FILE]` | Write `diamond/status.json` and the manifest from step reports and stored data; append a Markdown summary. |
| `uv run bluebird reference` | Fetch reference sources (pistes, lifts) and rewrite `config/reference/`. Options: `--massif`, `--source`, `--no-fetch` (rebuild from the last stored bronze). |
| `uv run bluebird rewind --rewind 2025-26` | Build a Rewind once its season is over: fetch the season archive and write `config/rewind/<id>/` (hourly Parquet + rankings JSON). Options: `--massif`, `--data-dir`, `--source <id>` (fetch only this season source; its rows replace the previous ones of its model, the other sources' rows are kept), `--no-fetch` (recompute the KPIs from the committed hourly files, no API call). Refuses a season that is not over. |
| `uv run bluebird schemas [--check]` | Regenerate (or verify) `config/schemas/*.schema.json`. |
| `uv run bluebird plugins` | List registered extractors, transformers, aggregators, displayers. |
| `uv run bluebird demo [--now 2027-01-15T17:07+00:00]` | Rebuild `web/public/data/diamond` (payload, status, manifest) from synthetic weather, as the 06:00 refresh (or the refresh at `--now`). |
| `uv run ruff format . && uv run ruff check .` | Format and lint. |

### Website (`cd web`)

| Command | What it does |
|---|---|
| `npm run dev` | Development server with hot reload. |
| `npm run build` / `npm run preview` | Production build in `web/dist` (then one `index.html` per address, `scripts/prerender-routes.mjs`) / serve it locally. `BASE_PATH=/bluebird/ npm run build` builds for the GitHub Pages sub-path. |
| `npm run check` | Type-check Svelte and TypeScript (`svelte-check`). |
| `npm test` | Unit tests (Vitest). |
| `npm run gen:types` | Regenerate `src/lib/generated/*.ts` from `config/schemas`. |
| `scripts/make-apple-icon.sh` | Rebuild the home-screen icons from their SVG sources (macOS, Chrome): `public/apple-touch-icon.png` (180 px), `icon-192.png` and `icon-512.png` of the manifest from `scripts/apple-touch-icon.svg`, `icon-maskable-512.png` from `scripts/icon-maskable.svg`. |

---

## Data model

### Layers and file formats

| Layer | Produced by | Content | Format | Key (relative to the storage root) |
|---|---|---|---|---|
| Bronze | `Extractor*` | Raw responses, unchanged, with request metadata | gzip JSON | `bronze/{source}/{date}/{run_id}.json.gz` |
| Silver | `Transformer*` | Tidy, typed rows with canonical units | Parquet (zstd) | `silver/{dataset}/date={date}/{run_id}.parquet` |
| Gold | `Aggregator*` | One row per station × period, one file per KPI | Parquet | `gold/kpis/date={ski_day}/{kpi_id}.parquet` |
| Diamond | `Displayer*` + status step | Frontend payloads (rankings per period), service status | Minified JSON | `diamond/{massif}/latest.json`, `diamond/{massif}/{ski_day}.json`, `diamond/manifest.json`, `diamond/status.json` |
| Configuration | humans | Massifs, stations, KPIs, tiles, layout, sources | YAML (+ JSON Schema) | `config/*.yaml` |
| Reference | `Transformer*` of `schedule: reference` sources | Slow-changing facts: pistes and lifts with geometry | GeoJSON | `config/reference/{dataset}/{massif}.geojson` (committed) |
| Season archive (Rewind) | `Transformer*` of `schedule: season` sources | A closed season, hour by hour, per station and sampling point | Parquet (zstd, float32) | `config/rewind/{id}/{massif}.hourly.parquet` (committed) |
| Rewind gold / payload | `SeasonAggregator*` / `DisplayerRewind` | Season KPI values; ranked payload for the site | Parquet / JSON | `gold/rewind/{id}/kpis.parquet` (data folder); `config/rewind/{id}/{massif}.json` (committed, bundled by the site) |

Why these formats:

- **gzip JSON for bronze** keeps API responses byte-for-byte meaningful, so
  any later layer can be rebuilt without calling the API again.
- **Parquet for silver and gold** is typed, columnar and compressed; polars,
  pandas or DuckDB read it (`duckdb -c "select * from 'gold/**/*.parquet'"`).
- **JSON for diamond** is read directly by the browser (≈ 830 KB for the
  28 Pyrenean resorts, ≈ 33 KB gzipped by Pages).
- **YAML for configuration** is comfortable to edit and validated by strict
  schemas.
- **GeoJSON for reference geography** is standard, readable by any GIS tool
  and rendered as a map by GitHub, which makes refresh pull requests easy to
  review.

**Canonical silver units**: time in UTC (`time_utc`), heights in m,
temperature in °C, precipitation in mm, snowfall in cm, wind in km/h. The
Open-Meteo transformer checks the units of every response.

`run_id` is a UTC timestamp (`20261214T053000Z`). Silver keeps every run;
gold and diamond keep one object per ski day (the last run of the day wins).
Gold files written before periods existed (`kpis.parquet`) stay in the
history but are ignored by the pipeline.

### Four kinds of data

Station facts never come from an API call at run time.

| Kind | Examples | Fetched | Stored | Read with |
|---|---|---|---|---|
| Hand-written facts | positions, elevations, aspects, grooming and opening times | never | `config/stations/<massif>.yaml` | `ctx.config`, `ctx.stations()` |
| Reference data | pistes and lifts (OpenStreetMap) | once a season, `bluebird reference` or the *Refresh reference data* workflow | `config/reference/`, committed through a pull request | `RunContext.reference(dataset)`, whatever the date |
| Daily data | weather | every refresh (every 6 hours) | storage, by ski day | `ctx.silver(dataset)` |
| Season archives (Rewinds) | a closed season, hour by hour | once *after* the season, `bluebird rewind` or the *Build a Rewind* workflow | `config/rewind/<id>/`, committed through a pull request | `rewind.load_season()` |

A failed reference refresh never overwrites an existing file. Season KPIs
read the committed hourly file, so they can be recomputed or extended
(`--no-fetch`) without calling the source again; the daily run never fetches
or computes them. `bluebird validate` warns when a reference or Rewind file is
missing, and a test fails if a station has no piste or lift.

### Ski days and periods

- A **ski day** runs from 06:00 local time to 06:00 the next day
  (`day_start` in `config/periods.yaml`). The refresh at 00:00 still belongs to
  the previous ski day, so "tonight" keeps its meaning after midnight. The
  ski day of a run is its `run_date` (`RunContext.create`).
- **Periods** are defined in `config/periods.yaml`: time slots that cover the
  ski day exactly once (night 00–06, morning 06–12, midday 12–14, afternoon
  14–18, evening 18–00), plus day-grain periods with `native_window: true`
  (`day`, shown 06:00–18:00; `sunset`, 06:00–22:00, since spring sunsets come
  after 18:00; `overnight`, 06:00 to 06:00 the next day). Each period has one
  label per named day (`labels`: today, tomorrow). The horizon is
  `horizon_days: 7` ski days; time slots exist on the first `slot_days: 2`
  only, so the five later days have their day-grain periods alone, labelled
  by `later_label` (`{day}` = the weekday and date the site writes:
  "samedi 16", "on Saturday 16", "el sábado 16"). Far forecasts err more
  often than their scenarios agree: `reliability_caps` lowers the
  reliability from a lead time on (medium from J+2, low from J+4;
  `PeriodsFile.reliability_cap`, applied by `Aggregator.result` through
  `capped_confidence`, so alerts and the Millésime read the capped value).
- Each KPI lists its `periods` in `kpis.yaml`. Its aggregator implements
  `compute(ctx, station, period)`; the base class loops over every station and
  every period **not over yet** at the run time (`ctx.period_instances()`).
  A period instance has a stable key, `period_id@ski_day`.
- Snowfall uses the slot itself as its window. Powder KPIs evaluate the slot
  at its start, never before lifts open (so the morning slot means "at
  opening").

### Fallback and service status

- **Fallback.** Before computing a KPI, CI restores the data already
  published on `gh-pages` (`scripts/ci/fetch-gh-pages-data.sh`). If a KPI
  cannot be recomputed (source down, error), `run_gold_kpi` keeps the rows of
  the latest run that computed each period still to come
  (`gold.base.read_gold`), with their original `generated_at`. The site shows
  them with an orange clock on the tile and a "data from 06:00" badge in the
  expanded tile.
- **Step reports.** Every unit records a `StepReport` (`report.py`): `ok`,
  `partial` (some stations missing), `stale` (values from an earlier run) or
  `down`. In CI each job writes its report with `--report`.
- **Status.** `diamond/_status.py` builds `diamond/status.json`: sources and
  transformations from the reports (a missing report counts as `down`), KPI
  periods from the gold data, and tiles from the published massif payloads
  (what visitors see). The site's service-status page displays it; the CI job
  summary lists the same with error messages.

### Where data is stored in production

Everything lives on GitHub; there is no external storage.

| Layer | Location | Retention |
|---|---|---|
| Bronze, silver | Runner disk, then a workflow artifact | 7 days |
| Gold | `gh-pages` branch, `data/gold/` | Unlimited (KPI history) |
| Diamond | `gh-pages` branch, `data/diamond/`, served by Pages | Unlimited (`latest.json` + dated archive) |
| Reference (pistes, lifts) | `config/reference/` on `main`, via pull request | Until the next refresh; history in git |
| Rewind (season hourly + rankings) | `config/rewind/` on `main`, via pull request | Permanent (a closed season does not change) |

`main` holds code and configuration, including reference data; nothing under
`/data` is ever committed there. The storage interface
(`pipeline/src/bluebird_pipeline/storage/`) can gain a cloud backend later
without touching the layers.

### KPI implementation notes

<details>
<summary><strong>How live KPIs are displayed</strong> (<code>display</code> in <code>kpis.yaml</code>)</summary>

The probability is always computed, but a tile shows what speaks best:

- `percent` (default): the probability; `note` names a driver written
  into the sentence of the solo tile where a verdict has `{note}`
  ("Coucher à 17:49, peut-être entre les nuages.", validated: no other
  placeholder, length counted with a time), and in the facts of the
  expanded solo tile; never in the ranking rows (only a band's word shows
  under their value pill).
- `value`: the median of the scenarios, from `driver`, in the KPI `value`
  unit (`cm`, `h`, `°C`, `km/h`); the diamond ranking follows that value
  (`order`, `asc` for the coldest first) and the reliability dots come from
  the p10–p90 spread of `range` (high within `tolerance`, medium within
  twice it, `spread_confidence` in `gold/base.py`); `bands` name the value's
  range (Environment Canada wind chill risk, light / strong wind, the crus of
  the Millésime). On `full` and `banner` tiles the leader's band is written
  under its value ("PREMIER CRU"); `compact` tiles leave it out (fixed height).
  A band may carry a medal `tone` (`gold`, `silver`, `bronze`, `neutral`,
  `wine`; `RankItem.tone` in `lib/kpiView.ts`): the leader's value is then
  drawn in the metal of its band and the band name on a medal (also beside
  the value in the headers of both expanded tiles and on the share image),
  and the value pills of the expanded ranking take the band's chip without
  its name (`data-band`, `--band-<tone>-*` tokens, TILES.md §9 "Medal
  tones"). The `verdicts` of a toned band never repeat its name, already on
  the medal (`bluebird validate` refuses it).
- `levels`: Yes / Possible / No from the probability (`min` thresholds).
- `scale`: a level of an official scale, from `driver` (the avalanche danger,
  1 to 5); `steps` give each level its `tone` (`danger-1` … `danger-5`,
  `--scale-*` tokens), name and advice, listed on the tile back.

A KPI with `certified: true` relays an official value as is (the
Météo-France avalanche bulletin): a blue rosette in the corner badges, right
under the time badge (`BadgeCertified.svelte`), explained on the back; `certified_source {url,
label}` adds a link to the source itself there (new tab), allowed only on a
certified KPI. Both expanded tiles of a certified KPI show an official note
under the date (`tiles/parts/TileOfficialNote.svelte`): when the source was
issued, that only the official source is authoritative, and the same link.
The date comes from the driver named by `certified_source.issued_driver`
(`issued_at` for the avalanche bulletin; validated against the KPI's
drivers), the latest among the resorts shown (`officialIssue` of
`lib/official.ts`), in the massif's timezone; the share image appends it to
its source line ("publié le jeu. 14 janv. à 16:00", `withIssue`). The
Licence Ouverte of the bulletin asks for the date of the data reused.

The site reads the display in `lib/kpiView.ts` (`displayOf`, `itemLabel`,
`itemNote`, `stepOf`); decimal odds only exist for `percent`. Values: Snow,
Snow alert, Snow cannons, Powder on piste, Full sun, Wind chill, Lifts in the
wind, Millésime (a rating out of 100); levels: Chains, Hard snow, Wind-blown snow; scale: Avalanche danger;
the others are percentages.

</details>

<details>
<summary><strong>White days and bluebird days</strong></summary>

`gold/_whiteout.py` holds the rule shared by the live `whiteout_chance` KPI
(ensemble scenarios, whole-day period of today and tomorrow only) and the
season `season_white_days` KPI (AROME archive, domain points): an hour of
the ski day is white when the point is in the cloud (humidity ≥ `rh_min_pct`
and low cloud ≥ `low_cloud_min_pct`, total cloud for ICON members, which lack
low cloud), under ≥ `snowfall_min_cm_h` of snow, or in flat light (global
radiation below `clear_sky_index_max` × the clear-sky radiation from the sun
position, Haurwitz model); a day is white from `min_white_hours` white hours.
All thresholds are KPI `params`. The ensemble source fetches the seven
days of the horizon (`forecast_days: 8`, one more for the 00:00 refresh,
which belongs to the previous ski day) with humidity, cloud cover, low
cloud and radiation for this; the Météo-France deterministic source stays
at 3 days.

`gold/aggregator_bluebird_day_chance.py` (whole-day period only) counts, per
ensemble scenario at `band`, the snow of the `lookback_hours` before
`ski_start` (≥ `threshold_cm`) and the sunny ski hours: total cloud ≤
`cloud_max_pct` and radiation ≥ `clear_sky_index_min` × the clear-sky
radiation (hours with the sun too low only need the cloud test); a day needs
`min_sunny_hours`. It reuses `SkiHours`, `clear_sky_expr` and
`sunny_hour_expr` of `gold/_whiteout.py`, never `sunshine_duration`.

</details>

<details>
<summary><strong>Condition KPIs and day-grain versions</strong></summary>

Fourteen live KPIs use only the ensemble already fetched (`ensemble_hourly`,
bands mid and summit): each reduces its hourly window per scenario with
`member_table` (`gold/_ensemble.py`: several reductions at once, members
missing an hour dropped) and the probability is `share()` of the scenarios
meeting a condition. Physics helpers are in `gold/_conditions.py`: wet-bulb
temperature (Stull, snowmaking), wind chill index, lapse-rate temperature at
another elevation (chains: the road at the resort's base elevation) and the
sunset time (NOAA). Approximations, stated on the tile backs: no gusts in the
ensemble (lifts in the wind uses the mean wind), no base band (chains),
cloud cover of the whole air column (sunset, starry night).

Every live KPI has a day-grain period, the only one shown above the slot
level: `day` for most of them (KPIs with time slots compute it over
`ski_start`..`ski_end` of their params through `day_or_slot` in
`gold/_whiteout.py`: 09:00–17:00, 09:00–11:00 for hard snow, 11:00–17:00 for
heavy snow; the powder KPIs at lift opening), `overnight` for snowmaking and
`sunset` for the sunset and the starry night (`evening_start`..`evening_end`).

</details>

<details>
<summary><strong>Snow on the ground at the base and the top (bulletin + ensemble)</strong></summary>

`snow_depth_base` and `snow_depth_summit` share one aggregator
(`gold/aggregator_snow_depth.py`, param `level: base | summit`, the
`elevation` of the station) and mix two sources, so they are **not
certified**. The anchor is the snow depth of the latest avalanche bulletin
of the station's massif (silver `snow_cover`, `silver/_snow_cover.py`: the
state on the morning of `day`, at 1500, 2000 and 2500 m, north and south),
at most `max_anchor_age_days` old, brought to the level's elevation
(`depth_at`: linear between the bulletin elevations, the 2500 m value
above, down to 0 at the snow limit below 1500 m). Then, per ensemble
scenario at `band` (`mid` for the base, the ensemble has no base band;
`summit` for the top), it adds `snowfall_factor` × the snowfall from that
morning (06:00 local) to the morning of the period, counting only the hours
at `snow_max_c` or colder at the level (rain at the base adds nothing), and
removes `melt_cm_per_degree_day` × the degree-days above 0 °C, plus
`melt_south_extra_cm` per degree-day on the south side (the temperature
brought from the band to the level with `lapse_c_per_km`). The value is the
median of the mean of both sides, rounded to `round_cm`; the probability is
the share of scenarios with at least `enough_cm` (40 cm at the base, 80 cm
at the top). On the bulletin's own morning there is nothing to add:
no scenarios, reliability high.

The coefficients were fitted on season 2025/26 against the public BRA
archive (data.gouv.fr): from one morning's bulletin to the next ones, the
mix cut the mean error from 10.3 to 7.4 cm on days where the depth changed
(today) and from 13.9 to 9.4 cm (tomorrow), 18.8 → 12.8 cm and
26.7 → 17.0 cm on big snowfalls. They were measured at the bulletin's own
elevations on archived short-range forecasts, so live errors will be
somewhat larger, more so at a base below 1500 m (Guzet 1100 m, extrapolated
towards the snow limit) and at a summit above 2500 m (the 2500 m value, on
crests often scoured by the wind).

A transformer can write more than one dataset: `extra_datasets` (name →
schema) and `transform_extra()` in `silver/base.py`, written by the same
silver step (`run_silver`) and listed by `Transformer.datasets()` for the
sources on the tile back and `bluebird validate`.

</details>

<details>
<summary><strong>Millésime: a rating of the day from the other KPIs</strong></summary>

`millesime` (Millésime / Vintage / Añada) rates the ski day of each resort
out of 100, like the wine guides (`gold/aggregator_millesime.py`, period `day`: today and
tomorrow). It reads no silver table of its own: for each station and day it
runs the aggregators of its input KPIs (param `inputs`, role → KPI id,
defaults in `MillesimeInputs`) with their own params, on the same silver
tables. The gold step thus keeps one independent CI job per KPI, with no
order between jobs (`refresh.yml` unchanged); `AggregatorMillesime.config_errors`
checks that each input is an enabled live KPI computed for `day`
(`bluebird validate`, through the `Aggregator.config_errors` hook of
`checks.py`).

| Pillar (weight) | From | 0..1 |
|---|---|---|
| Snow cover (30 %) | `snow_depth_base` (40 %), `snow_depth_summit` (60 %), median cm | 0 cm → 0, 50 cm → 0.6, 100 cm and more → 1, linear between |
| Snow quality (25 %) | on-piste powder, spring, hard, heavy snow (probabilities) | 0.5 + 0.5 × (max(powder, spring) − max(hard, heavy)) |
| Sky (20 %) | `sunny_slot_chance` (`sunny_pct_p50`), `whiteout_chance` | 70 % sunny share + 30 % (1 − white day) |
| Wind (15 %) | `lift_wind_chance` | 1 − probability |
| Comfort (10 %) | `wind_chill_chance`, `mild_day_chance` | mean of (1 − wind chill) and mild day |

Rating = `rating_floor` (50) + 50 × weighted sum / 100 (weights in %, they
must add up to 100), a whole number: the scale of the wine guides, so a
poor but skiable day reads in the sixties; then the lowest cap that
applies (every cap is at least the floor): 60 when the base has less than
20 cm **and** the top less than 30 cm, 65 at avalanche danger 5 and 80 at
4 (at most a bon cru), 70 when lifts in the wind reach 70 %, 75 when a white day reaches 70 %.
Probability: (rating − 50) / 50. Drivers: `rating` (the display driver,
`value: {unit: /100, decimals: 0, max: 100}`), `rating_low` /
`rating_high` (the p10 / p90 snow depths and sunny hours),
`rating_before_cap`, `cap` / `cap_value`, the five `*_score` out of 100.
Aggregator `version` 2 (version 1 rated out of 10).
Reliability: the lowest of the two snow depths, the most likely snow
quality KPI and the sunshine. Bands (`display.bands`): piquette (≤ 64),
petit cru (≤ 74), bon cru (≤ 84), premier cru (≤ 92), grand cru (93–100), with
medal tones wine, neutral, bronze, silver, gold. No
rating without both snow depths (no bulletin: `empty_ok`); the avalanche
level is optional. Weights, curve and caps are starting values, to be
fitted on season 2025/26 so that grand cru stays rare (≈ 10 % of
station-days). Page: [docs/kpi/millesime](docs/kpi/current/millesime/millesime.md).

</details>

<details>
<summary><strong>Rewind sampling</strong></summary>

For each station the season source asks for the station point (mid
elevation, like the live KPIs), `domain_points` points spread at equal
distances along its OSM pistes and `offpiste_points` points on a ring around
them (centre of the pistes, farthest piste + `offpiste_margin_m`). Domain and
off-piste points carry no elevation, so Open-Meteo uses its terrain model.

Several season sources can feed the same hourly file, one model each
(`open_meteo_historical`: AROME snowfall, sunshine, cloud cover, weather code
at station, domain and off-piste points; `open_meteo_historical_snowpack`:
ICON snow depth at station and domain points); a variable a model was not
asked for is null in its rows. Rows are keyed by station, point, model and
hour, and each source owns the columns of its variables:
`rewind.merge_columns` replaces only those, so two sources of the same model
(AROME snow and AROME light) share rows. Adding a variable later is a new
source plus `bluebird rewind --source <id>`, without re-fetching the others.
Points are deterministic (`bronze/_season_points.py`) and stored with every
hourly row. A station without pistes only gets its own point (no domain or
off-piste value).

</details>

---

## Configuration reference

Every file starts with a `yaml-language-server` header, so VS Code (with the
Red Hat YAML extension) validates and autocompletes it from `config/schemas/`.
User-facing labels are `{fr, en, es}` objects; every language is required.

| File | Purpose | Key fields |
|---|---|---|
| `massifs.yaml` | Continents and mountain ranges of the place levels (place pill of the header) | `continents[]` (`id`, `name {fr,en,es}`; a level of its own once there are two), `massifs[]`: `id`, `name {fr,en,es}`, `continent`, `timezone`, `enabled`, `order`, `bbox`, `skyline` |
| `stations/<massif>.yaml` | Resorts of one massif | `defaults {grooming_end, lifts_open}`, `stations[]`: `id`, `name`, `short_name?` (≤ 20 chars, would replace `name` in tiles; none set: full names, scrolling when too long), `lat`, `lon`, `elevation {base, summit, mid?}`, `aspects`, `grooming_end?`, `lifts_open?`, `website?`, `enabled`, `country` (ISO alpha-2, default FR: the flag of a resort abroad), `ski_area?` (its ski area), `webcams?[]` (`id`, `name`, `position` `summit` / `slopes` / `village` / `nordic`, `elevation?`, `provider` `skaping`, `url` of the official page), `countries?[]` (other countries of a cross-border area, ISO alpha-2: extra flags on the station page and in the search); `ski_areas[]` (ski areas, *domaines*: `id`, `name`, `short_name?`; two enabled stations or more, an id that no station of the massif has, since both share `stations/<massif>/<id>/`) |
| `kpis.yaml` | KPI registry | `id`, `aggregator`, `kind` (`live` / `season`), `display` (live: `percent` default, optional `note` driver (any display: fills `{note}` of the verdicts, a time as is, a number rounded with its unit, "−3 °C", "45 km/h"); `value` with `driver`, `range` [p10, p90], `tolerance`, `bands`; `levels` by probability; `scale` with `driver` and `steps {value, tone, label, advice?, verdict?}`; `verdict` is the advice condensed to two lines for the station page, needed on every step of a KPI with a station tile), `certified` (official value relayed as is: rosette), `certified_source {url, label}` (certified only: link on the back, new tab), `domain` (`max` default / `min`: the value of a ski area is that of its best station for an asset or the worst danger, `min` the lowest value for a nuisance such as whiteout, wind or chains), `order` (`desc` / `asc`: lowest value first, e.g. fewest white days, coldest felt temperature), `value {unit, unit_label, unit_label_one, decimals, scale, max}` (season; `unit_label` when the unit depends on the language, e.g. jours / days / días, `unit_label_one` its singular, chosen with the language's plural rules; `scale` converts the aggregator's unit, e.g. `0.01` for cm → m; `max` is the value of a full bar, e.g. `100` for a percentage, default the best value), `name`, `description`, `method?` (`{param}` placeholders, shown on the tile back), `params`, `drivers {key: {label, unit, decimals}}`, `filters[]`, `periods[]` (live KPIs; default `[day]`), `visibility` (live, required by the scored home page: `priority`, `measure?`, `floor`, `strong`, `alert?`, `slots? {floor, strong}`; see [Home page visibility score](#home-page-visibility-score)), `verdicts?[] {max?, text}` (live KPIs of the station page: one sentence per band of the value shown, increasing `max`, the last without; not needed with a `scale` display, whose steps carry their `verdict`), `verdict_driver?` (a driver of the KPI, rounded, that picks the verdict band instead of the value shown), `enabled` |
| `periods.yaml` | Time slots of the ski day | `day_start`, `horizon_days` (7: ski days published), `slot_days` (2: days with time slots), `days[]` (names of the named days: today, tomorrow), `badge_later` (day cell of the later days: tone `weekday` / `weekend`, the label is the short date the site writes), `reliability_caps[]` (`from_day`, `max`: the highest reliability from a lead time on), `badge_days[]` (day cell of the tile time badge, one per day: `tone` today / tomorrow and a short `label`, "Auj."), `badge_tonight` (replaces today + a night moment: "Cette nuit"), `periods[]` (time slots, and day-grain periods with `native_window`: `day`, `sunset`, `overnight`): `id`, `start`, `end`, `native_window?`, `labels[]` (one per named day: today, tomorrow; `later_label` with `{day}` for the later days of day-grain periods; the period written out on the tile back, for screen readers and on the status page), `name` (the time slot in a word, "Matin" / "Afternoon": the legend of the moments in the guide, required for time slots), `badge?` (short moment cell of the tile time badge, "Matin" / "AM" / "Mañ."; none for the whole day), `tone?` (`morning`, `midday`, `afternoon`, `evening`, `night`: colour of the moment cell, required with `badge`) |
| `filters.yaml` | Level-1 chips of the filter bar, in order | `id`, `name`, `icon?`, `enabled?` (`false` hides the chip and everything under it; Rewind 25/26 and Mood are hidden for now), `theme?` (`default` / `rewind` / `mood`: moving multicolour chip), `levels?[]` (next levels, at most 2: `[subcategory]`, or exactly `[mood_group, mood]`; live KPIs only; time is not a level), `subcategories?[]` (`id`, `name`, `kpis[]`), `moods?[]` (sub-moods: `id`, `name`, `icon?`, `tomorrow_only?`, `moods[] {id, name, icon?, kpis[]}`; see [Moods](#moods)) |
| `tiles.yaml` | KPI containers; a live tile swipes through its periods | `id`, `scope` (`ranking`, default; `station`: the station page, with `format: solo`), `format` (`full` / `banner` / `compact` / `solo`), `visual` (`scene` default / `photo`; not on `compact` or `solo`), `webcam?` (`positions[]`, `min_probability` default 0.6; live `full`/`banner` only), `kpis[]`, `title?` (never the period: `{period}` is refused; live tiles show a time badge), `title_style?` (`full` or `banner`: `sunrise` or `danger_sign`, an editorial title on `full`, an emblem and an edge on `banner`), `periods?[]` (live), `icon?`, `options` (`scene`, `theme`; `effect` on `solo`: `snow` / `sun` / `bluebird` / `wind` / `cold` / `stake` / `summit_stake` / `bubbles` / `sunset`, a painted scene `spruce` / `snow_gun` / `corduroy` / `fresh_tracks` / `corn` / `hoarfrost` / `wet_snow` / `piste_totem` / `whiteout` / `milky_way` / `deckchair` / `chains` / `spindrift`, or `none`) |
| `layout.yaml` | Home page and tile order | `home` (`mode` `layout` / `scored` / `fixed`, `limit` (50), `top` (3), `pinned[] {tile, period}`, `fallback[] {tile, period}`, `relevance {slots, today, tomorrow, early_alerts}`, `reliability`, `diversity`; see [Home page visibility score](#home-page-visibility-score)), `default[]`, `overrides {massif: [tiles]}`, `station[]` (solo tiles of every station page, in order) |
| `sources.yaml` | Data sources | `id`, `extractor`, `transformer`, `schedule` (`daily` / `on_demand` / `reference` / `season`), `params`, `attribution` |
| `rewinds.yaml` | Rewinds (closed seasons) | `id` (e.g. `2025-26`), `name`, `start`, `end` (local days, included), `massifs[]`, `kpis[]` (season), `filter` (level-1 filter without levels) |
| `pages.yaml` | The Menu view's links and the full-window pages | `menu {repository, pages[], docs[]}`, `docs[]` (see [Docs](#docs)), `pages[]`: `id` (its address `/<id>/`; not `stations`, `search`, `menu`, `data` or `assets`), `title`, `sections[]`: `id`, `title`, `paragraphs[]`, `links[] {label, url}`, `block?` (`data_sources` / `photo_credits` / `local_data` / `service_summary` / `service_sources` / `service_transforms` / `service_kpis` / `service_tiles`) |

> [!IMPORTANT]
> Validation is strict: unknown keys, wrong types, duplicate ids or YAML keys,
> dangling references (tile → KPI, layout → tile, KPI → aggregator, KPI →
> period, source → extractor), time slots with gaps or overlaps, tile titles
> with `{period}`, a `badge` without `tone`, missing `badge_days`, invalid plugin parameters and KPIs whose silver dataset
> no source produces are all errors. Run `uv run bluebird validate` after
> every edit.

Station times are local wall-clock times (`HH:MM`) in the massif timezone. A
`grooming_end` later than `lifts_open` (e.g. `22:00`) means the previous
evening.

---

## Extending Bluebird

Every extension point is a file plus, usually, a YAML entry. Naming
convention: the class prefix says the layer, and the file is the snake_case
of the class (`ExtractorOpenMeteoEnsemble` →
`bronze/extractor_open_meteo_ensemble.py`); a test enforces it.

| I want to… | Recipe |
|---|---|
| Add a resort | [Station](#add-a-station) · [Foreign resort](#add-a-foreign-resort-spain-andorra) · [Massif](#add-a-massif) |
| Add data | [Data source](#add-a-data-source-api-or-scraper) · [Reference source](#add-a-reference-source-slow-changing-data) · [Storage backend](#add-a-storage-backend) |
| Add an indicator | [Live KPI](#add-a-kpi) · [Rewind](#add-a-rewind-a-closed-season) · [Season KPI](#add-a-season-kpi) · [Period](#add-a-period) |
| Change the site | [Tile format](#add-a-tile-format) · [Webcam link](#link-a-station-webcam) · [Filter](#add-a-filter-filter-bar) · [Filter level kind](#add-a-kind-of-filter-level) · [Banner photo](#add-a-banner-photo) · [Page](#add-a-page-menu-link) · [Tile order](#reorder-tiles) · [UI language](#add-a-ui-language) · [Logo](#change-the-logo) |

### Add a station

1. Add a block to `config/stations/<massif>.yaml` (coordinates at the middle
   of the ski area: they select the weather model grid cell).
2. Give it its full official `name` (the tiles show it; a name too long
   for its box scrolls, `TileMarquee`), its `country`
   when it is not in France and, if it belongs to a ski area, its `ski_area`
   (see [Add a ski area](#add-a-ski-area-domaine)).
3. Create its photo folder `web/src/assets/photos/<massif>/<station_id>/`
   (with a `.gitkeep` until it has a photo; a test checks the folder exists).
   Optionally list its `webcams` (see [Link a station webcam](#link-a-station-webcam)).
4. `uv run bluebird reference --massif <massif>` to add its pistes and lifts.
5. `uv run bluebird validate`.

The next refresh includes it; no frontend change is needed.

### Add a ski area (domaine)

A ski area groups resorts sharing a lift pass (Grand Tourmalet: La Mongie and
Barèges). Each resort stays a station of its own (its weather, its page);
the area is deduced on the site, never computed by the pipeline.

1. Declare it under `ski_areas` of `config/stations/<massif>.yaml` (`id`,
   `name`, `short_name`), with an id that no station of the massif has.
2. Set `ski_area: <id>` on at least two enabled stations.
3. `uv run bluebird validate`, then `npm test`.

On the site the rankings show one row per area (`groupSkiAreas` of
`lib/kpiView.ts`): the value of the station picked by the KPI's `domain`
(`max`, or `min` for a nuisance), at that station's place, "par La Mongie"
under the name, its stations folded under it. The area has its page at
`stations/<massif>/<area>/` (its stations as cards on top, the tiles with
the deduced values) and its stations live under it,
`stations/<massif>/<area>/<station>/`. Its photo is one of its stations'.
A ski area is not a place of the KPI view (the place stops at the massif):
it shows in the rankings and on its page.

### Add a foreign resort (Spain, Andorra…)

1. Add the station as in [Add a station](#add-a-station), with its `country`
   (ISO code: ES, AD…), checked coordinates (middle of the ski area) and
   elevations from official data. The site flags the resort's short name in
   the tiles (`shortName` with `stationCountries`, `lib/kpiView.ts`; `flagOf`
   in `lib/geoLevels.ts`).
2. A resort across a border lists the other countries in `countries`.
3. `uv run bluebird reference --massif <massif>` for its pistes and lifts.
4. Check the quota: every resort adds two ensemble locations (mid and summit)
   to the grouped request; the ~12 main Spanish and Andorran resorts make it
   ~60 % heavier. Check that the Météo-France second opinion
   (`open_meteo_forecast`) returns values on the Spanish side.

### Add a massif

1. Add an entry to `config/massifs.yaml` (`id`, `name`, `timezone`, `bbox`,
   its `continent` (declared under `continents`), optional `skyline` for the
   ridges of the banner illustrations).
2. Create `config/stations/<id>.yaml`.
3. Optionally add a `layout.yaml` override for its tile order.
4. `uv run bluebird reference --massif <id>` to fetch its pistes and lifts.
5. `uv run bluebird validate`, then `uv run bluebird demo` if you want demo data.

The massif appears in the place menu after the next deploy and gets data after
the next refresh (its CI jobs come from `bluebird plan`: nothing to change in
the workflow).

### Add a data source (API or scraper)

1. **Bronze**: create `pipeline/src/bluebird_pipeline/bronze/extractor_<name>.py`:

   ```python
   from typing import ClassVar
   from ..context import RunContext
   from .base import BronzeRecord, Extractor, ExtractorParams, register_extractor

   class MyParams(ExtractorParams):
       base_url: str = "https://api.example.com/v1/snow"

   @register_extractor("my_source")
   class ExtractorMySource(Extractor):
       Params: ClassVar[type[ExtractorParams]] = MyParams
       params: MyParams

       def extract(self, ctx: RunContext) -> list[BronzeRecord]:
           return [
               self.get_json(self.params.base_url, {"lat": r.station.lat, "lon": r.station.lon},
                             station_id=r.id)
               for r in ctx.stations()
           ]
   ```

   `get_json` / `post_form` retry server errors, wait out HTTP 429 and honour
   `min_interval_s` and `timeout_s`. When the API accepts several locations
   per request (like Open-Meteo), send one grouped request for every station
   (see `bronze/_open_meteo.py`): each refresh then costs one request per
   source. For scrapers, store the raw HTML in `payload` (a string) and parse
   it in silver, never in bronze.
2. **Silver**: create `silver/transformer_<name>.py` with a `dataset` name, a
   polars `schema` and a `transform(batch, ctx)` that ends with
   `self.conform(frame)`.
3. **Config**: add the source to `config/sources.yaml` with its `attribution`.
4. **Tests**: mock HTTP with `httpx.MockTransport` (see `tests/bronze/`).
5. `uv run bluebird validate && uv run pytest`.

> [!NOTE]
> A new external service, API key or paid dependency needs the owner's
> approval first ([AGENTS.md](AGENTS.md) §4). Respect rate limits and the
> site's terms.

### Add a KPI

1. **Gold**: create `gold/aggregator_<name>.py`:

   ```python
   @register_aggregator("my_kpi")
   class AggregatorMyKpi(Aggregator):
       version: ClassVar[str] = "1"
       Params: ClassVar[type[AggregatorParams]] = MyKpiParams
       required_datasets: ClassVar[tuple[str, ...]] = ("ensemble_hourly",)

       def compute(self, ctx, ref, period) -> KpiResult | None:
           ...  # ctx.silver(...), gold/_ensemble.member_window over period.start/end,
           return self.result(ctx, ref, period, probability=..., ...)
   ```

   `compute` handles one station and one period (`period.native_window` for
   the whole-day period, `self.on_ski_day(...)` for station times); return
   `None` without enough data. Return probabilities in [0, 1], put
   explanatory values in `drivers`, and bump `version` whenever the
   computation changes. Declare every silver dataset it reads:
   `required_datasets`, plus `optional_datasets` for those read with
   `ctx.silver_optional` (a season KPI declares its `required_columns`
   of the season table instead). They decide which sources the back of its
   tiles cites (`kpi_source_ids` in `diamond/_payload.py`); a test fails on
   a dataset read but not declared.
2. **Config**: add the KPI to `config/kpis.yaml` with its `name`,
   `description`, `method` (how it is computed, with `{param}` placeholders),
   `params`, the `periods` it makes sense for (including a day-grain one) and
   the `drivers` to display. Labels in French, English and Spanish live here,
   not in the frontend. Give it a `visibility` block (priority and
   thresholds, see [Home page visibility score](#home-page-visibility-score)):
   `bluebird validate` refuses a live KPI without one.
3. **Tile**: add a tile in `config/tiles.yaml` (title without the period) and its
   id in `config/layout.yaml`. The refresh workflow gets a gold job for it
   automatically.
4. **Tests**: synthetic silver data with a known answer (see `tests/gold/`).
5. Update [Tiles on the site](#tiles-on-the-site), TILES.md §7 and PROJECT.md
   "Available indicators".
6. Write its page `docs/kpi/current/<id>/<id>.md` (with `screenshots/`; move
   its folder from `docs/kpi/future/` if it was planned) and its row in
   [docs/kpi/current.md](docs/kpi/current.md); `tests/test_kpi_docs.py`
   fails without them.

No frontend change is needed for a KPI shown in a `full`, `banner` or
`compact` tile.

### Add a Rewind (a closed season)

1. Add an entry to `config/rewinds.yaml` (`id`, `name`, `start`, `end`,
   `massifs`, `kpis`, `filter`).
2. Add its filter to `config/filters.yaml` (`theme: rewind`, no `levels`),
   first in the list, and tag its season KPIs with it.
3. Add one tile per KPI in `config/tiles.yaml`, of any format (`full`,
   `banner`, `compact`, with `visual: photo` for an image), and list
   them in `config/layout.yaml`. The tile finds its Rewind from the KPI and
   takes the theme of the Rewind's filter: no Rewind-specific option.
4. The day after `end`: `uv run bluebird rewind --rewind <id>` (or the *Build
   a Rewind* workflow), review `config/rewind/<id>/` and commit it.

### Add a season KPI

1. Create `pipeline/src/bluebird_pipeline/gold/aggregator_season_<name>.py`:
   a `SeasonAggregator` registered with `@register_aggregator("season_<name>")`,
   whose `aggregate(ctx, rewind, hourly)` receives the `season_hourly` rows of
   the season window (helpers in `gold/_season.py`) and returns
   `self.result(rewind, ref, value=…, drivers=…)` per station.
2. Add the KPI to `config/kpis.yaml` with `kind: season`,
   `value: {unit, decimals, scale}`, `method`, `drivers` and the Rewind
   filter; add it to the Rewind's `kpis`, then a tile (any type) and its
   layout entry.
3. If it needs a new variable, add it to the season source `hourly` (and to
   `silver/_open_meteo.VARIABLES` and the transformer schema), then fetch
   again; otherwise `uv run bluebird rewind --rewind <id> --no-fetch` is enough.

### Add a period

1. Add it to `config/periods.yaml` (`id`, `start`, `end`, one label per day of
   the horizon, and a short `badge` with its `tone` for the time badge unless
   it covers the whole day). Time slots must still cover
   the ski day without gap or overlap: shorten a neighbour.
2. List it in the `periods` of the KPIs that should compute it.
3. `uv run bluebird validate && uv run pytest`, then `uv run bluebird demo`.

The site creates its tiles from the payload; no frontend change is needed.

### Add a tile format

[TILES.md](TILES.md) shows every axis value with a picture. Tiles are
classified on three axes in `config/tiles.yaml`: `scope` (how many
stations: `ranking` today, `station` planned), `format` (size and layout:
`full`, `banner`, `compact`) and `visual` (image of `full`/`banner` tiles:
`scene`, `photo`; `webcam` planned). Live or Rewind comes from the KPI `kind`.
A new format:

1. Create `web/src/tiles/ranking/TileXyz.svelte` (naming convention: format `xyz` →
   `TileXyz`, checked by a test). It receives `TileProps` (`tile` with a
   unique `id` and its title, `kpis`, `panels`: one per period, each with
   its `KpiView` from `lib/kpiView.ts`, its `TileTime` (the time badge,
   `BadgeTime.svelte`) and its `webcam`; `start`, the panel to open on;
   `onopen(panel, box)`, which opens the expanded tile). Reuse
   `TileRanking.svelte` (with a new `format` value) or its parts:
   `parts/tileTrack.svelte.ts` and `parts/TileArrows.svelte` for the
   swiped periods, `tileModel`. Read options with `numberOption` /
   `booleanOption` / `stringOption` from `tiles/options.ts`.
2. Register it in `web/src/tiles/registry.ts` under the id `xyz`, and map it
   to a loading placeholder shape in `skeletonVariant` (same file; unknown
   formats fall back to the `compact` placeholder).
3. Add `xyz` to `TileFormat` in `pipeline/src/bluebird_pipeline/config.py`,
   run `uv run bluebird schemas` and `npm run gen:types`, then use
   `format: xyz` in `config/tiles.yaml`.
4. If it needs new data, add a `Displayer` in `pipeline/.../diamond/` or extend
   the diamond models, then run `uv run bluebird schemas` and `npm run gen:types`.

### Add a filter (filter bar)

1. Add an entry to `config/filters.yaml` (`id`, `name {fr, en, es}`, `icon`),
   with its next `levels` (`[subcategory, slot]`, `[subcategory]` or none; the day comes from the day toggle) and
   its `subcategories` (`id`, `name {fr, en, es}`, `kpis`).
2. Tag the KPIs it should show with its id: `filters: [<id>]` in
   `config/kpis.yaml`, and put each of them in exactly one sub-category.
3. `uv run bluebird validate` (a filter matching no enabled KPI, levels on
   season KPIs, a KPI in no sub-category or in several, a `subcategory` level
   without `subcategories` are errors).

Nothing is selected by default: the home page shows the pinned tiles of
`config/layout.yaml`, then every other live tile in the order of `default`
(`home.mode: layout`, see [Home page visibility score](#home-page-visibility-score)
for the other modes). Filters matching
no tile of the current layout are hidden.

### Moods

**Hidden for now** (`enabled: false` in `config/filters.yaml`, like Rewind 25/26):
the code and configuration below are kept and come back by removing that line.

The **Mood** filter (`id: mood`, between Rewind 25/26 and Snow, `theme: mood`)
answers the wish of the day, not a skier level: the same skier is a
Freerider on a powder day and picks Dolce vita when the sun is out. Its
levels are always `[mood_group, mood]` (3 levels with the chip):

| Sub-mood (level 2) | Mood (level 3) | KPIs |
|---|---|---|
| Sur place / On site / En la estación | Freerider | off-piste powder, snow alert, snow, wind-blown snow, white day, bluebird day, lifts in the wind, hard snow |
| | Carveur / Carver / Carver | on-piste powder, hard snow, snow, lifts in the wind, white day, bluebird day, heavy snow, full sun |
| | Dolce vita | bluebird day, full sun, sunset, mild day, spring snow, starry night, wind chill |
| | Chasse-neige / Snowplough / Cuña | easy conditions, white day, hard snow, lifts in the wind, heavy snow, mild day, wind chill |
| | Piou-Piou / Little ones / Peques | wind chill, mild day, easy conditions, full sun, snow, white day |
| En route / On the way / En camino (`tomorrow_only`) | Je monte demain / Heading up tomorrow / Subo mañana | chains, snow, lifts in the wind, bluebird day, on-piste powder, off-piste powder, white day |
| | Je redescends demain / Heading down tomorrow / Bajo mañana | chains, snow, on-piste powder, bluebird day |

- **Configuration**: `moods` of the filter in `config/filters.yaml`. A KPI can
  be in several moods and needs no `filters:` tag; `bluebird validate` refuses
  unknown, season or repeated KPIs, a mood without an enabled KPI,
  duplicate ids and other levels than `[mood_group, mood]`.
- **Page** (`moodFeed` in `lib/homeFeed.ts`, through `moodState` in
  `lib/filterLevels.ts`): **all** the KPIs of the chosen mood (or of every
  mood above it when only Mood or a sub-mood is chosen), one tile each (its
  best period), ordered by the [visibility score](#home-page-visibility-score):
  alerts, then significant tiles by score, then the others (score 0) by KPI
  priority. Nothing is hidden, nothing is pinned (the bluebird day is ranked
  like the others), no category rule. The time of day counts as on the home
  page; a `tomorrow_only` sub-mood keeps tomorrow's periods alone, at any hour.
  No time level: the score picks the moment.
- **Chip**: text and border slide through the `--mood-*` colours from left to
  right (4 s loop), filled with `--mood-fill-*` and white text when chosen
  static with reduced motion.
- **Planned**: Côté village (Sur place, needs village weather), Je monte ce
  week-end (En route, needs weekend KPIs), mood-specific priorities or
  thresholds if needed.

### Add a kind of filter level

Levels after level 1 are built-in kinds (`subcategory`, and the Mood
filter's `mood_group` and `mood`, handled by `moodState`). Time is not a
level: the date menu chooses the day and the tiles swipe through their
periods (the `day` and then `slot` kinds were removed). A new kind (a 3rd
level at most, `MAX_FILTER_LEVELS` 3) is one value of `FilterLevel` in
`pipeline/.../config.py` and one entry of `LEVEL_KINDS` in
`web/src/lib/filterLevels.ts` (`options` offered for the current tiles,
`match` of a tile), plus its chip labels in config (`{fr, en, es}`) and tests;
then `uv run bluebird schemas` and `npm run gen:types`.

### Add a banner photo

> [!NOTE]
> Photos are found with [Openverse](https://openverse.org/fr) or directly on
> Wikimedia Commons (its main source; its API is easier to script, see
> CONTEXT.md §8) and are free to reuse under their licence (CC0, public
> domain, CC BY, CC BY-SA). Check the
> licence and author on the source page, never use an ND licence (resizing
> is a modification), and prefer winter photos with snow. Details in
> [web/src/assets/photos/README.md](web/src/assets/photos/README.md#where-photos-come-from).

1. Find the photo on Openverse (see the note above), then put it in `web/src/assets/photos/<massif>/<station_id>/<station_id>_<n>.webp`
   (one folder per massif, then per station; files named with the station id
   and a number, e.g. `cauterets_1.jpg`, `cauterets_2.jpg`). Landscape, at least 1200 × 600 px, ideally
   < 300 KB.
2. Add its author and licence to `web/src/assets/photos/credits.yaml`
   (publication rights are required; the credit is shown at the bottom of
   the tile back and on the legal notice page, never on the banner).
3. Set `visual: photo` on the tile in `config/tiles.yaml` (`full` or
   `banner`). Without a photo of the leading station, the tile shows its
   illustration, so `photo` is safe even when only some stations have one.

### Link a station webcam

A `full` or `banner` live tile can show a red LIVE badge in its top left
corner, under the time badge, that opens the official page of the leading station's webcam in a new
tab. The webcam image itself is never shown or stored: resort webcams are all
rights reserved.

1. List the webcams of the station in `config/stations/<massif>.yaml`:
   `webcams: [{ id, name, position, elevation?, provider, url }]`, with
   `position` one of `summit`, `slopes`, `village`, `nordic` and `url` the
   official page (Skaping today: `https://www.skaping.com/<resort>/<cam>/<view>`).
2. Give the tile a rule: `webcam: { positions: [summit], min_probability: 0.6 }`.
   The badge shows when the period is today's and in progress, the leading
   station has a webcam at one of `positions` (first match wins) and its
   probability reaches `min_probability` (`lib/webcams.ts`, tested).
3. `uv run bluebird validate`, `npm test`.

First scope: the bluebird day tile with the summit webcam (Cauterets, Les
Crêtes).

### Add a page (Menu link)

1. Add an entry under `pages:` in `config/pages.yaml`: `id` (also its
   address, `/<id>/`), `title {fr, en, es}` and `sections`, each with
   `paragraphs`, `links` and/or a built-in `block` (`data_sources`,
   `photo_credits`, `local_data`, `service_*`).
2. List its id in `menu.pages` to list it in the Menu view.
3. `uv run bluebird validate` (unknown menu pages, duplicate ids, empty
   sections and ids the site keeps for its own paths are errors).

No frontend change is needed: `PageInfo.svelte` renders every page in a
full-window `AppSheet`, and `npm run build` gives it its own `index.html`
(`scripts/prerender-routes.mjs`). To show something else in a sheet,
render your own content in `components/AppSheet.svelte` and drive it with
`sheets.open(id)` / `sheets.close()` from `lib/router.svelte.ts`. A new
built-in block is a new value of `PageSection.block` in `config.py` plus its
rendering in `PageInfo.svelte`.

### Reorder tiles

Edit `config/layout.yaml`:

- `home`: the home page (no filter selected). `pinned` tiles come first
  (today: Millésime, bluebird day, avalanche danger). Then, after `mode`:
  `layout` (today) every other live tile in the order of `default`, each on
  its first day-grain period not over; `scored` every live tile competes by
  its [visibility score](#home-page-visibility-score); `fixed` the
  `fallback` tiles. At most `limit` (50) tiles. In `scored` mode `fallback`
  is used when no tile is significant. Entries are a live tile id and one of its periods
  (`- { tile: bluebird_day, period: day }`): the tile shows today's period,
  or tomorrow's once today's is over. `bluebird validate` refuses unknown
  tiles, Rewind tiles, periods the tile is not shown for and duplicates.
  Priorities and thresholds live in the `visibility` block of each KPI
  (`config/kpis.yaml`).
- `default`: the order under a filter, after the time order of the periods;
  `overrides` replaces it for one massif.
- `station`: the `solo` tiles of the station page, top to bottom, the same
  for every resort. A new one is a `scope: station`, `format: solo` tile of
  `config/tiles.yaml` with one live KPI and an `effect`; its KPI needs
  `verdicts` in `config/kpis.yaml` (three languages, by value band), or a
  `verdict` on every step of a `scale` display. When the value shown does not compare across
  periods, `verdict_driver` names the driver that picks the band instead
  (the sunshine tile shows hours but bands the sunny share of the slot: a
  2-hour lunchtime slot can be all sunny); it must be one of the KPI's
  `drivers`. `bluebird validate` refuses station tiles
  elsewhere in the layout, ranking tiles in `station` and missing verdicts.

Merging the change into `main` redeploys the site.

### Add a UI language

The site speaks French (default), English and Spanish. A fourth language
touches:

1. **Site**: the locale in `LOCALES`, `LOCALE_NAMES` (its own name) and
   `LOCALE_FLAGS` in `web/src/lib/i18n/core.ts`; its flag in
   `components/Flag.svelte` (`--flag-*` tokens); `web/src/lib/i18n/<locale>.json`
   with the same keys and placeholders as `fr.json` (tested); its
   `Intl` locale in `INTL_LOCALE` (`lib/format.ts`).
2. **Configuration**: the field in `Localized`
   (`pipeline/src/bluebird_pipeline/config.py`), then the label in every
   `{…}` object of `config/` (about 300, most in YAML flow style: insert the
   key as text next to `en` rather than round-tripping the YAML). Some period
   labels shared by two periods need different words (see CONTEXT.md §8).
3. **Tests**: the language-specific fixtures of the web tests and the exact
   YAML snippets of `pipeline/tests/test_config.py`.
4. `uv run bluebird validate`, `uv run bluebird schemas`, `npm run gen:types`,
   then every check of [Testing and quality](#testing-and-quality).

Code that builds a label never writes `{ fr, en }` by hand: it uses
`localizedFrom` / `sameInAll` from `lib/i18n/core.ts`.

### Change the logo

The mark lives in `web/src/components/AppLogoMark.svelte` (lens gradient tokens
`--logo-lens-<phase>-<1..3>` in `styles/tokens.css`, phase hours in
`lib/timeOfDay.ts`). The favicon (`web/public/favicon.svg`) and the
home-screen icon sources (`web/scripts/apple-touch-icon.svg`, and
`web/scripts/icon-maskable.svg` with a smaller mark inside Android's safe
circle) are static copies of the `day` version: change all four, then run
`web/scripts/make-apple-icon.sh`; `src/lib/brandIcons.test.ts` fails when they
drift.

### Add a reference source (slow-changing data)

For data that changes once a season or less (terrain, piste maps, resort
facts), use `schedule: reference` in `config/sources.yaml`. The Extractor is
written as usual. The Transformer additionally sets `reference_suffix` (e.g.
`".geojson"`) and implements `reference_file(frame, massif, ctx)`
(deterministic serialisation of one massif) and `read_reference(content)`
(the inverse). See `silver/transformer_osm_overpass.py`. Then run
`uv run bluebird reference`, review and commit `config/reference/`. Consumers
read it with `ctx.reference("<dataset>")`.

### Add a storage backend

Implement `write_bytes`, `read_bytes`, `exists` and `list` of
`storage/base.py::Storage` (e.g. S3), and select it in `cli.py`.

---

## Frontend

### Data flow

`src/lib/config.ts` imports `config/*.yaml` at build time through
`@rollup/plugin-yaml`. `src/lib/data.ts` fetches
`<base>data/diamond/<massif>/latest.json` and `<base>data/diamond/status.json`
at runtime (`<base>` is `import.meta.env.BASE_URL`, see "Addresses" below). A 404
shows an "upcoming data" state; a missing status only affects the service
status page.

### Addresses

Every view has a real path, so it can be shared, bookmarked and refreshed:

| Path | View |
|---|---|
| `<base>` | Home page: the [Spot page](#spot-page) (default; tab Spot) |
| `<base>kpi/` | The KPI view: the rankings, with the place and filter chips (tab KPI) |
| `<base>stations/` | All the resorts, massif by massif (a sub-view of the Menu tab, back button to Menu) |
| `<base>favorites/` | The favourite resorts and ski areas (a sub-view of the Menu tab, back button to Menu) |
| `<base>stations/<massif>/<station>/` | One resort: the [station page](#station-page) |
| `<base>stations/<massif>/<area>/` | One ski area: its page (the station page of the area, its resorts as cards on top) |
| `<base>stations/<massif>/<area>/<station>/` | A resort of a ski area: its station page |
| `<base>search/` | The search (the round button of the bottom bar, ⌘K / Ctrl K) |
| `<base>menu/` | Settings and pages (tab Menu) |
| `<base><page>/` | A page of `config/pages.yaml` (`status`, `legal`…), in a sheet over the view it was opened from, or a doc (`first-steps`, `guide`), full window |

- `<base>` is the GitHub Pages sub-path: `/bluebird/` in production, `/`
  locally. `vite.config.ts` reads it from `BASE_PATH` (set by `deploy.yml`
  from the repository name) and code reads `import.meta.env.BASE_URL`;
  never write `/bluebird/` in code.
- `src/lib/routes.ts` (pure, tested) reads and writes the paths; it cannot
  tell a resort from a ski area in `stations/<massif>/<id>/`: App resolves
  the id (`skiAreaOf`) and replaces any address by the canonical one
  (`placeRoute` of `lib/config.ts`: a resort of an area under its area), so
  the old `stations/pyrenees/bareges/` lands on
  `stations/pyrenees/grand-tourmalet/bareges/`;
  `src/lib/router.svelte.ts` keeps the view and the open page in step with
  the address bar (`history.pushState`, back gesture, scroll restored on
  back) and exports `sheets` for the pages. Links are real `<a href>`:
  `href={router.href(route)}` and `onclick={(e) => router.follow(e, route)}`
  (a middle click or Cmd-click still opens a new tab).
- GitHub Pages only serves files: `npm run build` ends with
  `scripts/prerender-routes.mjs`, which writes a copy of `index.html`
  (with its own title and description) for the four views of the
  navigation (`kpi/`, `stations/`, `search/`, `menu/`), every station of an enabled massif (under its ski area when it has one), every ski area and every page, plus
  `404.html`. Any other path lands on the home
  page; a former `#<page>` link opens the page at its new address.
- **Start page** (`src/lib/lastView.ts`, pure, tested): the Spot page by
  default; the Menu view's "Page de démarrage" row (preference `start`:
  `spot`, `kpi` or `last`) can open the KPI view or the last view seen
  instead. `App.svelte` stores the view on screen and its tab in the
  preference `view` (`{"path":"stations/pyrenees/cauterets/","tab":"stations"}`),
  except the search view and the pages (the view under a page sheet is
  kept). When the site is opened at `<base>` in a fresh history entry
  (`history.state` is null: a typed address, the home-screen icon, a
  bookmark), `startView` pushes the chosen view over home, so "back"
  returns to the Spot page; a direct link, a reload or the back gesture
  keep their own view. The place (`geo`,
  every level) and the filter path (`filter`) have their own preferences.

### Content-Security-Policy

GitHub Pages cannot send HTTP headers, so the built `index.html` (and every
prerendered copy) carries the policy as a `<meta http-equiv>`, right after
`<meta charset>`. It is written by the `bluebird-csp` plugin of
`web/vite.config.ts` with `withCsp` of `web/src/lib/csp.ts` (pure, tested),
**at build only**: `npm run dev` needs inline scripts and a websocket, so
`web/index.html` itself has no policy (tested).

| Directive | Value | Why |
|---|---|---|
| `default-src` | `'self'` | anything not listed: the site's own files only |
| `script-src` | `'self'` + the SHA-256 of each inline script | the bundle, `vendor/goatcounter/count.js`, the theme script of `index.html`; no `unsafe-inline`, no `eval` |
| `style-src` | `'self' 'unsafe-inline'` | Svelte writes `style` attributes in its templates |
| `img-src` | `'self' data: blob:` + the GoatCounter endpoint | photos; the share image (SVG data URLs, canvas); the counter's image fallback |
| `font-src` | `'self' data:` | self-hosted fonts |
| `connect-src` | `'self'` + the GoatCounter endpoint | payloads (`data/diamond/`), `sendBeacon` of the counter |
| `manifest-src` | `'self'` | the web app manifest |
| `frame-src`, `object-src` | `'none'` | no iframe, no plugin |
| `base-uri`, `form-action` | `'self'` | no `<base>` or form sent elsewhere |
| `upgrade-insecure-requests` | | every request over HTTPS |

The hashes and the endpoint are read from `index.html` itself: editing the
theme script or the GoatCounter endpoint needs no change here. Adding an
origin (a script, an API called from the site, an image elsewhere) means a
new entry in `contentSecurityPolicy` (and the owner's approval for any
external service, AGENTS.md §4). A `<meta>` policy cannot set
`frame-ancestors` (other sites may frame the page; the site has no action
worth hijacking) nor report violations. To check a build:
`BASE_PATH=/bluebird/ npm run build`, `BASE_PATH=/bluebird/ npx vite
preview`, then look for `securitypolicyviolation` events in the console
while using the pages.

### Spot page

The site's home (`<base>`, tab Spot): the best resorts within reach of a
starting point, for skiers who want an answer rather than a ranking per
indicator. Configured in `config/layout.yaml` `spot` (`SpotPage` in
`config.py`, checked by `_spot_errors`: KPIs live with a `day` period, a
`value` display for the hero; a disabled KPI is
left out silently), computed by `src/lib/spot.ts` (pure, tested) and drawn
by `components/PageSpot.svelte`:

- **Controls**: one row of glass pills opening menus, all on
  `components/AppMenu.svelte` (a native popover under its pill, Liquid
  Glass, shared with the KPI view's `PickerPlace`; rows are
  `AppMenuOption.svelte`): one pill "Toulouse · ≤ 3 h"
  (`components/PickerReach.svelte`) whose menu holds the starting point,
  then a grid of longest drives, then "Voir N stations"; a 1 px divider;
  then the date menu (`PickerDay`, see "Day toggle"). The row is aligned
  left, on one line (`.controls`, no wrap: the reach pill shrinks first,
  its city ending with an ellipsis), like the rows of the KPI and station
  pages.
- **Starting point** (`spot.origins`, preference `spot`,
  `PickerReach`): a city, or "Autour de moi", the first
  row of the menu (locate icon, "Position de l'appareil, jamais
  enregistrée"), the device's position (`navigator.geolocation`, asked only
  when that row is tapped). The position stays in memory for the visit,
  never stored nor sent; only the word `here` is stored, and the position
  is asked again on the next visit (the browser keeps the permission). A
  refusal goes back to the first city with a message.
- **Driving times** are estimated from the distance as the crow flies
  (`driveMinutes`: `fixed_min` + km × `road_factor` / `speed_kmh`, rounded to
  `round_min`), said once at the bottom of the page. Real road times
  (precomputed isochrones or a time matrix, winter passes closed) are on the
  roadmap ("Around me").
- **Massif**: the payload of the massif of the resort nearest the starting
  point (`nearestMassif`; `App.svelte` loads it on the Spot page). The
  candidates are its resorts within the longest drive chosen; none within
  reach: the whole massif, with a note (and the hero says "the best rating
  in the range", `spot.heroWhyFar`).
- **Longest drive** (`PickerReach`, preference `drive`,
  `readSpotRadius`): a grid of `radius_options`
  (1 h to 8 h, every hour; increasing, `radius_min` among them, checked by
  `SpotPage`); `radius_min` (180) is the default. Without `radius_options`
  the radius is a plain label.
- **Day**: today or tomorrow (the day toggle), the whole-day period (`day`)
  of each KPI; today leaves once the hero KPI's day is over.
- **Alerts**: the alert capsule of the resorts within reach, no heading
  (see "Alerts").
- **"Ton spot du jour"** (`spot.hero`, `tiles/spot/TileSpotHero.svelte`):
  the best value of `hero.kpi` (the Millésime) once the drive is counted:
  value − max(0, minutes − `free_min`) / `minutes_per_point` (only to
  choose; the real value is shown), with chips of the resort's values for
  `hero.reasons` (powder on the pistes, sunshine) and its driving time.
- **Rows** (`spot.sections`): title, subtitle, icon and `tone` in config
  (the title is drawn in a gradient from its tone, `--section-<tone>`:
  wine, blue, ice, violet, pine, sun; the favourites row gold; to the text
  colour, without icon: TILES.md §9 "Section titles"; the icon marks the
  KPI on the cards); `sort:
  value` ranks the candidates by the KPI (its `liveView`, so values, bands,
  medals, sentences and reliability are the tiles'), `sort: drive` ranks
  every resort of the massif by driving time. Each row shows its top
  `per_section` (10) cards (`tiles/spot/TileSpot.svelte`: photo, drive,
  name, KPI, value with its medal, sentence, dots; a link to the station
  page), scrolled sideways on every screen (268 px wide cards, so names,
  KPI names and sentences hold; from 768 px with a mouse, prev / next
  arrows in the row head, disabled at the ends). Each card carries its big
  rank number (`tiles/spot/TileSpotRank.svelte`, like a streaming
  service's top 10) over its top left corner, a little above and left of
  the card (`--spot-rank-rise`, `--spot-rank-lean`), in the logo's Barlow
  Semi Condensed ExtraBold Italic (`--spot-rank-size` 9.375rem), filled
  with the page and outlined (`--spot-rank-stroke`), the photo not
  darkened; the favourites row keeps the small rank chip.
  "Tout voir" (every card in a grid, one column on a phone) is **turned
  off**: `see_all: false` hides the button, the code stays (`rowCards` of
  `lib/spot.ts`; docs/features/current/spot-see-all/). Sizes
  `--tile-spot-w`, `--tile-spot-h`, `--tile-spot-hero-h`, shade
  `--spot-shade` (`base.css`).


### Alerts

Five alert families, configured in `config/layout.yaml` `alerts` (`Alerts`,
`AlertFamily` in `config.py`, checked by `_alert_errors`: one live KPI with
a `day` period per family, thresholds that are steps of a `scale`, in
(0, 1] for a `percent` or `levels` display), computed by `src/lib/alerts.ts` (pure, tested in `alerts.test.ts`):

| Family | KPI | Warning (yellow) | Danger (red) |
|---|---|---|---|
| Avalanche | `avalanche_risk` (level) | 3 | 4 |
| Wind | `lift_wind_chance` (km/h) | 45 | 70 |
| Access | `chains_chance` (probability) | 25 % | 60 % |
| Visibility | `whiteout_chance` (probability) | 50 % | 75 % |
| Cold | `wind_chill_chance` (°C, lower is worse) | −15 | −28 |

- Each family compares the quantity its tile shows (`alertQuantity`: the
  level, the median value, the probability), on the whole-day period of the
  chosen day. Low reliability turns a danger into a warning (`lowered`).
  Wind slab does not count; the avalanche alerts use the alert colours,
  not the bulletin's.
- **The capsule** (`tiles/alerts/AlertCapsule.svelte`), on the Spot page
  and the station page, no heading on either: one Liquid Glass capsule
  aligned left, a round per family, in yellow or red, the icon alone in
  `--ink-faint` with no alert. The raised families come in front in turn
  (`frontAlert`, `ALERT_FRONT_MS` = 5 s each, in a loop): the round widens
  over 0.9 s (a grid column from `0fr` to `1fr`) to show the full name
  alone, a 2 px line fills under it for the 5 s. Over several resorts (the
  Spot page, a ski area) each raised round has the count of resorts
  concerned as a badge in its corner, kept while in front. The loop runs
  only on screen (`IntersectionObserver`) and with two raised families or
  more; with reduced motion the first one stays in front, still. Items are
  `{family, level, count?}`. It never leaves its box: below 390 px the
  rounds, gaps and text tighten (the longest name, "Visibilidad", fits at
  320 px), and the family in front is the only item that shrinks, its text ending with an ellipsis once it has widened
  (`text-overflow` switched after `--capsule-move`, `allow-discrete`); its
  parent grid has a `minmax(0, 1fr)` column.
- **Spot page**: over the candidates within reach (`spotAlerts`), the
  badge = the number of resorts concerned (`rows.length`). Danger icons on
  the cards (`AlertIcons.svelte`, `dangersOf`).
- **Station page**: under the hero, the row of the date menu and the
  filter chips, then the capsule of
  the resort (`stationAlerts`), no badge. A ski area takes its worst
  station for the level, and its badge is the number of its stations at
  a warning or a danger (`rows` of its `FamilyAlert`), as on the Spot page.
- A tap opens `tiles/alerts/AlertsExpanded.svelte` (in `TileExpanded`)
  on the tapped family alone, its name as the heading, the time badge and
  the place under it. Spot page: one card at any level with its sentence
  and the resorts concerned (a row opens the station page and outlines
  that family's tile), "Aucune station concernée" with no alert. Station
  page: one card with the value, the level, the sentence, then when the
  KPI has a value the gauge (`alertGauge`), thresholds, low-reliability
  note and "Aller à la tuile" (App's `spotlight` with `{solo: kpi}`). A
  ski area page reads like the Spot page: the number of its stations
  concerned and their rows (each with its value, opening that station's
  page on the family's tile, `goToAlert`), then "Aller à la tuile" for the
  area's tile; never the worst station alone.
- No alerts on the KPI view.
- Tokens `--alert-{none,warning,danger}-{bg,ink}` (`tokens.css`), set by
  `[data-alert]` (`base.css`).

### Favourite resorts

A star right of the name on every station and ski area page
(`components/FavoriteToggle.svelte`, a toggle button, `aria-pressed`): a tap
adds the place to the favourites, a second tap removes it. The list lives in
`src/lib/favorites.svelte.ts` (one reactive store; pure helpers in
`lib/favorites.ts`, tested), keyed `<massif>/<id>` in the order added,
preference `favorites` (in `PREF_KEYS`, listed and deleted on the privacy
page); never sent. A ski area is a favourite of its own (its stations are
not). Unknown ids (a removed station) are dropped when read.

- **Mark**: `tiles/parts/BadgeFavorite.svelte`, a small filled star after
  the name in the podium and rows of the ranking tiles, the expanded
  ranking (leader and rows), the Spot cards and spot of the day, and the
  list of all resorts. Tokens `--favorite` (gold, darker in light mode for
  3:1 on the plain cards) and `--favorite-on-image` (set as
  `--favorite-mark` on photos).
- **Spot page**: a row "Tes stations favorites" between the spot of the
  day and the sections (`spotFavorites` of `lib/spot.ts`: the hero KPI, the
  Millésime, on the day shown, best first, whatever the massif and the
  drive; a ski area valued like the rankings, `groupSkiAreas`). A favourite
  beyond the longest drive keeps its card, the drive chip in
  `--favorite-on-image` and "au-delà du temps de route choisi" in its
  name. No favourite, or none with a value: no row. `App.svelte` loads the
  payloads of the favourites' other massifs while the Spot page is shown
  (`favoritePayloads`; a failure only leaves their cards out).
- **Favourites page** (`components/PageFavorites.svelte`, route
  `favorites/`, a sub-view of the Menu tab reached from its section
  "Favoris" between "Toutes les stations" and the settings, with the count):
  the favourites in the order added, each with its massif ("Domaine ·
  Pyrénées" for a ski area), a link to its page, and a gold star button
  outside the link that removes it (tapped again, it comes back). The rows
  are those of the page's opening, so a removed one keeps its row, star
  empty, until the next visit. None: "Aucun favori" and how to add one.

### Day toggle

The date menu, `components/PickerDay.svelte` (in `AppMenu.svelte`): a
pill filled with the day colour of the chosen day (`AppMenu` prop `tint` =
`dayTint(when)` of `lib/dayCalendar.ts`, the exact `--when-today`,
`-tomorrow`, `-weekend` or `-later` of the time badge's day cell, text in
`--when-ink`), a calendar icon and the badge's short label in capitals
("AUJ.", "DEM.", "SAM. 16"), opening a calendar of two weeks,
Monday first, holding the `horizon_days` days (`lib/dayCalendar.ts`:
`calendarCells`, `calendarTitle` "Janvier – février 2027", `calendarStep`
for the arrow keys): weekday initials (weekend in `--when-weekend-ink`),
one button per day with a bar in its day colour (`dayBadge`), today
ringed, the chosen day filled, a day over disabled. The foot is a band of
the same colour along the menu's bottom edge: the chosen day written once
in words ("Dimanche 17 janvier"), and "Aujourd'hui" only when another day
is chosen. A tap on another day turns the pill, the band and the cell to
its colour in 0.45 s, then folds the menu (`CLOSE_AFTER_MS` 320; at once
and without transition under reduced motion). `dayCalendar.test.ts`
checks that white text keeps 4.5:1 on every day colour, light and dark.
`AppMenu` takes a `head` snippet for the month line. One choice for the whole visit (`lib/dayChoice.svelte.ts`, an
offset 0 … 6, never stored; day 0 is falsy, compare with `=== undefined`),
shown on the Spot page (beside the reach pill), on the station page (above
the alerts: it also moves every solo tile to that day, `TileSolo` prop
`day`) and in the KPI view's floating row after the place pill
(`AppHeader` `dayRef`, `dayOptions` from App: `referenceDay` and the days
of `payloadSlots`), where it replaces the former `day` filter level
(`filterState(…, day)`: a later day remaps each instance to the same
period that day). A tile whose KPI has no data for the day chosen shows
"Pas de données pour cette période" (`tile.noRanking`) centred under its
head, at the same height.

### Station page

`/stations/<massif>/<station>/` (`App.svelte` renders `components/PageStation.svelte`
when `router.view` names a known resort; the payload loaded is that of the
resort's massif, `dataMassif`). The chip bars are hidden (`AppHeader` `bars`).

- **Hero**: a photo of the resort (its banner photos, `tilePhoto('leader', …)`
  of `lib/photos.ts`, drawn once per page load; `TileArt` without one, with
  its credit), fading into the page over its last 12 % (`.scrim`), and from 1024 px over the first 12 % of its width on the left, beside the rail; the short name large and centred; its
  flags (`stationFlags` of `lib/config.ts`: the station's `country`, then the
  station `countries` of a cross-border area; `components/FlagCountry.svelte`,
  SVG for FR, ES, GB and AD, emoji otherwise); one line (`.facts`, a list
  named for screen readers) with the massif first (mountain icon, its
  `{fr, en, es}` name from `massifs.yaml`; for a resort of a ski area, a link
  to the area's page instead), then the base and summit elevations as two
  arrows. A **ski area's page** is the same page for the area as one place
  (`areaPlace` of `lib/config.ts`: its name, the lowest base and the highest
  summit of its resorts, a photo of one of them): a row of station cards
  under the hero (`tiles/station/TileStation.svelte`, `--tile-station-w` ×
  `--tile-station-h`: photo under `--spot-shade-side`, short name, flag, a
  link to the resort's page; scrolled sideways with snap when they overflow),
  then the solo tiles with the values deduced from its resorts (`soloPanels`
  groups the ranking with `groupSkiAreas` when the id is an area: value,
  rank and count among the places of the massif). Tokens `--hero-*`. The header keeps no room
  there (`overPhoto` of `AppHeader.svelte`): the photo runs up to the top of
  the screen under the logo, with a veil behind it (`--hero-top`), and the
  logo is white over the photo (`--hero-logo-*`) until the page scrolls;
  then the page fades into the background under the logo, as on the other
  views. Once the resort's name has gone up under the logo (an
  `IntersectionObserver` on the hero's `h2`, `onheading` of `PageStation`,
  App's `stationHeading`), `AppHeader` shows the resort in a Liquid Glass
  island under the logo (`station`, `stationShown`; `.identity`: massif ›
  short name, flags; `--nav-glass`, like the logo's island and the place
  pill), which follows the logo up when the page scrolls down (`compact`)
  and leaves when the name comes back into view. Decorative
  (`aria-hidden`): the hero keeps the page's heading.
- **Date menu and filters**: under the hero (above a ski area's station
  cards), one row like the KPI view's floating row (`ChipBar` with the
  `lead` snippet: `PickerDay` `medium`, a 1 px divider, then the chips):
  the filter levels of the KPI view applied to the solo tiles
  (`stationFilterState` of `lib/stationFilter.ts`, unit-tested): level 1 =
  the filters of `filters.yaml` with at least one solo tile (by the KPI's
  `filters`, `filterTiles`), level 2 = their `subcategories` with a solo
  tile (skipped below two); nothing chosen = every solo tile (the Millésime
  is in no filter: shown only then, as on the KPI view). The Mood filter
  (own levels) and the Rewind (no solo tile) are not offered. A tap goes
  through `nextPath` of `lib/filterLevels.ts`; App keeps the path
  (`stationPath`) for the visit, from one resort to the next, never
  stored. The expanded tile indexes the filtered list
  (`stationView.solos`); an alert's "Aller à la tuile" whose tile is
  filtered out clears the filters first. Then the alert capsule.
- **Back button**: a round Liquid Glass button (chevron, `header.back`:
  Retour / Back / Volver) on the left of the logo, level with it, a little
  smaller and higher when the logo shrinks into its island (`onback` of
  `AppHeader`, given by App on a station page only). A tap calls
  `router.back(TAB_ROUTES[tab])`: the previous history entry when the site
  pushed this one (`router.go` marks its entries `{ pushed: true }`, kept
  across a reload; `backStep` in `lib/routes.ts`), so the list, the search
  or the ranking comes back at its scroll position; else (a link opened from
  outside) the view of the tab shown in the bar, in place of the station's
  entry. The other views need none: the list, search and menu are tabs of
  the bar; the pages of the Menu (`AppSheet`) have the same back button on
  the left of their title (it replaces their former ×: `sheets.close()`,
  back in the history when the Menu opened the page; a page opened by a
  link sits over the Menu view, `router.view` falls back to
  `TAB_ROUTES.menu`, so back leads there); expanded tiles and the place
  view keep their ×. The round glass recipe is the global `.glass-round`
  class of `styles/base.css` (`--glass-round-size`, 2.75rem).
- **Solo tiles** (`tiles/solo/TileSolo.svelte`, scope `station`, format `solo`,
  order `station` of `config/layout.yaml`, the same for every resort):
  `lib/stationPage.ts` (pure, tested) builds one panel per period of the
  KPI still to come (`soloPanels`: day by day, the whole day first), each
  with its time badge, the value (`itemLabel`), the sentence (`verdictOf`:
  KPI `verdicts` by value band, `{note}` filled with the KPI's `note`
  driver ("17:49", a dash without one), or the `verdict` of the `scale` step; a percentage is
  rounded to the whole percent shown first; the KPI's `verdict_driver`,
  rounded to a whole number, when it has one), its band
  (`bandOf`), the reliability and the resort's rank in the massif. Every
  solo tile has the same height (`--tile-solo-h`): title left, time badge
  of the period shown right, value, sentence on two lines at most
  (`VERDICT_MAX_CHARS`, 56, checked by `bluebird validate`), reliability
  dots alone. Panels slide with CSS scroll snap; the edge arrows, centred on
  the tile, show only while there is a period that way. When a day has
  several panels (`splitsDays` in `lib/stationPage.ts`), the tile is split
  in two halves of its height: a sideways swipe in the top half jumps a day
  (`dayStep`: the next day's whole day, or back to the start of the day
  shown, then the day before; a pointer layer over the panels, a tap opens
  the expanded tile; the track moves there at once and only the content of
  the landed panel slides in, so the skipped slots never scroll past), in
  the bottom half it goes through every time slot;
  double arrows centred on the top half, single ones on the bottom half. Option `effect`
  draws `tiles/solo/TileSoloEffect.svelte`: a scene (`tiles/solo/tileSoloScene.ts`: canvas
  particles, the painted sky of the sun and the wind, the frozen pane of the cold,
  CSS clouds of the snow) whose level is the band of the value (`effectStrength`: snow from
  flurries to a snowstorm, sun from a gloomy grey deck through the sun
  piercing cumulus with beams and sunny spells to a clear sky with a
  photographic sun (blown-out core, glare streaks, spikes, lens flare),
  bluebird the same sky over snowy ridges that sparkle in full sun,
  wind a windsock that follows the speed shown itself (`Band.at`: from
  hanging at 0 km/h, filling stripe by stripe, to straight out and whipping
  from the storm band) under clouds racing faster and greyer, cold from a clear window pane to a frozen one, its frost ferns growing in from the edges,
  stake a red and white snow stake buried by the depth shown itself
  (`Band.at`: whole at 0 cm, its tip alone from 200 cm) in realistic snow
  (`tiles/solo/tileSoloStake.ts`: crust, grain, ripples, scour and shadow,
  spindrift, glints, rocks and grass through a thin cover), summit_stake
  the same before a crest, in a stronger wind, rimed with ice, bubbles
  champagne bubbles in the colour of the cru, band by band, from a few
  flat ones to a golden sparkling stream, `tiles/solo/tileSoloBubbles.ts`,
  sunset the sun setting in a col between two ranges, from a grey deck over
  the summit to a clear sky on fire (`tiles/solo/tileSoloSunset.ts`: facets
  of snow lit on the side of the sun, the shade of the Earth climbing them,
  clouds of fractal noise drawn once per size and drifting without a seam,
  soft rays, the disc flattened at the horizon, Venus; the landscape squeezed
  under the sentence, `HORIZON`; `--solo-dusk-*`, pastel in light mode)); paused off screen, a still frame with reduced motion; tokens
  `--solo-*`. A `scale` KPI is a special solo tile: level colour, number
  with "/5" and step name beside it, sentence; level 5 red with the
  chequer rising from a corner (`--scale-solo-fill`); a sheen crosses it
  once when it comes into view or another day is swiped in
  (`--scale-sheen`, none with reduced motion); the gauge of the scale (`--scale-swatch`) is in the
  expanded tile.
- **Share button** (`tiles/solo/TileSoloShare.svelte`): bottom right of every solo
  tile with a value, left of the arrow column (the snow stakes stand left
  of it, `STAKE.right`); a native popover (`popover="auto"`, opened by
  `popovertarget`: top layer, light dismiss, Escape, focus back) in Liquid
  Glass (`--menu-*` tokens) offers **Publication** (4:5) or **Story**
  (9:16). `tiles/solo/tileSoloShareRender.ts` then draws the image of the panel shown on
  a `<canvas>`, 1080 px wide, on the device: the tile's effect drawn still
  at the tile's proportions (`SoloCanvas.resize(w, h, ratio)` at
  `SCENE_SCALE` 3; the snow's CSS sky painted by hand; a scale level's
  colour instead), the logo, the resort and its massif, the KPI, value,
  sentence, time badge with the exact date (`formatShortDate`),
  reliability, site address and sources; colours from the tile's computed
  tokens (appearance shown, scale level; a band with a medal `tone`: the
  value in its metal, its medal and the wash, as on the tile, CSS gradients
  and shadows turned into canvas ones by `cssGradient`, `gradientLine`,
  `cssShadow`), texts in the site language, icons
  and the logo mark rendered from their Svelte components and drawn as SVG
  images. Pure parts in `lib/shareImage.ts` (tested: layouts, `splitValue`,
  `sourceLines`, `wrapLines`, `fitSize`, `menuPosition`, file name). Then
  `navigator.share({ files, title, text, url })` when `navigator.canShare`
  accepts the file, otherwise a download; a share refused because the tap
  is too old (`NotAllowedError`) leaves a "Partager" button in the menu.
  Nothing is sent anywhere.
- **Expanded tile** (`tiles/solo/TileSoloExpanded.svelte`, in the window
  `tiles/parts/TileExpanded.svelte` shared with the ranking tiles): a tap on a panel. The
  tile grows into it and shrinks back into the tile on close (a FLIP morph
  with the Web Animations API: `clip-path` from the tile's box plus a
  translation of the frame; the text fades in once grown and out before
  shrinking; a fade with reduced motion; `close()` plays the animation,
  then calls App's `onclose`, so no Svelte outro reads removed data).
  Header: the tile's effect, larger, the place pill ("Pyrénées ›
  Cauterets"), "?" and ×, then title, value and sentence; it swipes
  through the periods with the tile's track (`tiles/parts/tileTrack.svelte.ts`,
  `TileTrack`, shared with `TileSolo` and the ranking tiles) and arrows
  (`tiles/parts/TileArrows.svelte`): days in the top half, slots in the
  bottom half. Below: time badge and exact date (`slotWhen` in
  `lib/periods.ts`, also used by `TileBack`), description, then a grid of
  facts: value (a scale level with its gauge), likely range (`panelRange`)
  or favourable scenarios (`favourableScenarios`, both in
  `lib/stationPage.ts`), reliability, rank in the massif; a scale's advice;
  with the tile option `breakdown` (`{max, items: [{driver, weight?}],
  total?, floor?, cap?: {driver, value?, reasons}}`, validated by
  `bluebird validate`: drivers of the KPI, weights and floor its params),
  "Le détail de la note": each part as a bar out of `max` with its weight
  (`breakdownOf` in `lib/stationPage.ts`; the five pillars of the
  Millésime), then the total of the parts (with their weighted mean set on
  the `floor`–`max` scale), the cap that lowered it, if any (its level and
  reason), and the value shown (the median scenario's) in the metal of its
  band. A band with a medal `tone` tints the tile and its header
  (the value in the metal of its band, `--band-ink-metal`, decimals and unit
  at half size, `tiles/parts/TileValue.svelte`, on a wash of `--band-chip`).
  "?" blurs it and lays `TileBack` on top; for a `value` display with toned
  bands it lists every band, best first, with its bounds and meaning
  (`bandRanges` in `lib/kpiView.ts`: "Que veut dire la note ?"). Drawn by `App.svelte` outside
  the inert page.
  The whole forecast chart ("Toute la prévision") is **not shown for now**
  (which data are truly useful per KPI is still open); the tile option
  `chart` is still validated and its code kept (`lib/zoomChart.ts`,
  `tiles/solo/charts/`): `columns` (median columns with a p10–p90 whisker:
  snow, summit wind), `range` (p10–p90 bar and median dot: wind chill),
  `timeline` (each day along its hours, slots filled by the
  `verdict_driver` share: sunshine), `rings` (one ring per day with the
  drivers that have a unit: bluebird), `profile` (the resort's mountain
  split at the bulletin's elevation limit, in the official colours:
  avalanche); without the option, one row per period.
- **Search and list**: the Search view finds a resort among everything
  else, the list "Toutes les stations" (first section of the Menu) shows them all (see
  [Navigation bar and views](#navigation-bar-and-views)).
- **Links from the rankings**: each row of the full ranking of an expanded
  ranking tile (`TileRankingRow`) is an `<a>` to the resort's page.

`src/lib/periods.ts` expands every configured tile into one instance per
period of the payload (`expandTiles`), ordered by start time then layout
order; the filters and the home feed choose among these instances, then
`stackTiles` gathers them back into one tile per configured tile
(`TileDeck`: every period of the tile as a panel, day by day, the whole day
first, opening by the clock on today's whole day, then tonight, then
tomorrow's; on the chosen day's whole day when the date menu names a later
day). The
title stays the tile's ("Chutes de neige"); each instance gets a `TileTime` (`slotTime`)
for its time badge: the day (`badge_days`: "Auj.", "Dem.", or `badge_tonight`:
"Cette nuit") and its colour, the moment (`badge`: "Matin", none for a whole
day) and its `tone`, and the period written out
("demain matin", `labels`, kept for screen readers, the tile back and the
status page through `instanceTitle`). Days are relative to the ski day of the
payload, or of the visitor's clock when a refresh is late. A reactive clock (`now` in `App.svelte`) ticks when
the next period ends, every minute and when the tab is shown again, so a tile
leaves as soon as its period is over. Values kept from an earlier refresh show
an orange clock left of the time badge on the tile, and a "data from HH:MM"
badge in the expanded tile (`BadgeStale.svelte`); a period without values says
the data is unavailable.

### Header, logo and language

- **Logo** (`components/AppLogo.svelte`): a ski goggle mark seen three-quarters
  (`components/AppLogoMark.svelte`) followed by the "Bluebird" wordmark. Only the
  lens gradient changes with the phase of the day in the timezone of the first
  massif (`lib/timeOfDay.ts`, tested: dawn 06:00, day 09:00, dusk 17:00, night
  20:00; checked every minute, colour fade off with reduced motion); colours
  are the `--logo-frame`, `--logo-glare` and `--logo-lens-<phase>-<1..3>`
  tokens. The favicon (`public/favicon.svg`) and the home-screen icon
  (`public/apple-touch-icon.png`, 180 px) are static copies of the `day` mark
  (see [Change the logo](#change-the-logo)).
- **Installable web app**: `public/manifest.webmanifest`, linked from
  `index.html` (`/manifest.webmanifest`, given the Pages base at build):
  name Bluebird, `start_url` and `scope` `./` (relative to the manifest, so
  `/bluebird/` on Pages), `display: standalone`, portrait, navy splash
  (`#0b2a5b`), icons 192 and 512 px plus a 512 px `maskable` one
  (`make-apple-icon.sh`). With it, Chrome on Android offers "Installer
  l'application" and opens the site full screen; iOS uses the
  `apple-touch-icon` and the `apple-mobile-web-app-*` metas. No service
  worker yet (offline mode, roadmap). The doc "Installer l'app" shows how,
  per phone and browser (see [Docs](#docs)). `brandIcons.test.ts` checks
  the link, the relative paths, standalone and the icon files.
- **Audience measurement**: GoatCounter (hosted, free; no cookie, no
  personal data, IP and user agent kept in memory 8 h at most to count a
  visit once; only hourly and daily totals stored), approved by the owner
  on 2026-12-22. `index.html` loads a **self-hosted copy** of GoatCounter's
  `count.js` (`public/vendor/goatcounter/count.js`, ISC licence, kept byte
  for byte: `analytics.test.ts` checks its SHA-384, its licence header and
  that it sends the screen width only) with the site's endpoint
  (`data-goatcounter`) and `no_onload`: the site counts its own views,
  since the address changes without a reload. No script from another
  origin runs on the site (also tested); only the counting request goes to
  goatcounter.com. To update the copy: `web/scripts/update-goatcounter.sh`,
  read the diff (what does it send now? the privacy page must still say
  it), then paste the printed hash and date into `analytics.test.ts`.
  The versioned `count.v5.js` was not used: it also sends the screen
  height and pixel ratio.
  `src/lib/analytics.ts` (`viewCounter`, tested) counts the path of
  `router.route` without the Pages base (`/stations/pyrenees/cauterets/`,
  a page sheet `/privacy/`) once it has stayed `SETTLE_MS` (600 ms; an
  address replaced at once by the start page or a canonical address is
  not counted), never the same path twice in a row, with the tab title;
  only the first view keeps the visit's referrer. It waits for `count.js`
  (retry every second, ten times). `count.js` skips localhost, frames and
  prerendering, so development, previews and the screenshot iframes count
  nothing. A content blocker stops it; the site works the same. A visitor
  can also refuse it on the privacy page (the right to object, GDPR art.
  21): the block `audience_choice` (`components/PagePrivacyCount.svelte`,
  a toggle button with `aria-pressed`) writes the preference `count` =
  `off` (`COUNT_PREF`, `COUNT_OFF`, `countAllowed` of `lib/analytics.ts`),
  which App's counter reads at every view (`viewCounter`'s `allowed`), so
  nothing is counted from that tap on; deleting the local data removes it.
  The privacy page (`audience` section of `config/pages.yaml`) and the
  first-steps doc say why and what is sent; the page also says where
  goatcounter.com keeps the totals (Hetzner, Finland and Germany), the
  legal basis (legitimate interest, GDPR art. 6(1)(f)) and why no consent
  is asked. Statistics: the GoatCounter dashboard of the site (owner's
  account).
- **Language**: UI strings in `src/lib/i18n/{fr,en,es}.json`, content labels
  from the YAML `{fr, en, es}` objects. The language follows the browser
  (`detectLocale` on `navigator.languages`, French when none is supported) and,
  once chosen in the Menu view, is remembered in `localStorage`. Flags are SVG
  (`components/Flag.svelte`, `--flag-*` tokens), not emoji, which Windows
  shows as letters.
- **Appearance**: System (default, follows the device), Light or Dark, chosen
  in the Menu view. `lib/theme.ts` (tested) sets `data-theme` on `<html>`
  (removed for System), which `styles/tokens.css` already honours, and makes
  the `theme-color` metas follow a forced mode; the choice is remembered
  (`localStorage` key `bluebird:theme`) and applied by a small inline script
  in `index.html` before the first paint, so a forced mode never flashes.
- **Header layout** (`components/AppHeader.svelte`): the logo alone,
  centred and large (`AppLogo` at scale 1.12), fixed at the top: a link to
  the home page, the KPI view's `<h1>` (a plain block on the other views,
  which have their own title). There is no bar and no line: once the page
  has left its top (`scrolled`), it fades into the background colour under
  the logo (`.edge`, a gradient of `--bg`, taller on the KPI view to cover
  the floating row). While the page scrolls down (`compact`, below), the logo shrinks
  (`scale(0.6)`) into a small Liquid Glass island (`--nav-glass`,
  `--glass-edge`, `--nav-shadow`); scrolling up, it grows back. Room for it
  above every view: `--header-h`.
- **Floating row** (KPI view): one row of Liquid Glass pills, fixed under
  the logo (`--header-float-top`) whether the page is scrolled or not, and
  lifted with the island while the page scrolls down: the place pill (pin,
  the massif shown, chevron; a tap opens the place menu under it) then the
  filter chips (`ChipBar` with `floating`, 2.25rem glass chips, its `lead`
  snippet being the place pill). The page starts under it (the header's
  spacer). Search, appearance and language are in the navigation (next
  section).
- **Motion**: the header, the floating row and the bottom bar move with
  transforms and opacity only, on one spring (`--ease-spring`, a `linear()`
  curve with a light overshoot) and one soft ease-out (`--ease-out-soft`),
  both in `styles/base.css`; a view enters with a short fade and rise
  (`.view-enter`, keyed by view in `App.svelte`). All still with reduced
  motion; glass pieces opaque with reduced transparency.

### Navigation bar and views

`components/AppNav.svelte` switches between five views, each with its own
address (`TAB_ROUTES` in `lib/routes.ts`): **Spot** (the home page),
**KPI** (`/kpi/`), **Stations** (`/stations/`), **Search** (`/search/`)
and **Menu** (`/menu/`). The links are real `<a href>`; tapping a tab leads
back to its own view (`tabTap`, tested: the Spot or KPI page from a station
page opened there, the list from a station page, the Menu from one of its
pages), and
on that view already scrolls back to the top. On a phone the bar stays
usable over a page of the Menu (`.nav-layer.over-sheet` in `App.svelte`,
drawn above the sheet, whose scroll keeps `--page-end` free under its last
line); it is inert under an expanded tile. A station page keeps the tab it was opened from (`tabOf`,
tested): Spot from a card, KPI from a ranking, Menu from the list of all
resorts or the search.

- **Bottom bar** (below 1024 px): Liquid Glass pieces floating
  `--nav-bottom` above the safe area (`--nav-glass`, `--glass-edge`,
  `--nav-shadow`; opaque with reduced transparency): a capsule with the
  three tabs, Spot, KPI and Menu (icon and label), and the search as a round button 8 px after
  it; the capsule is 312 px at most (the lens is a third of it) and the pair is centred on the screen,
  shrunk or not. A glass lens (`--nav-active`, rim `--nav-lens-rim`) sits
  under the current tab. Choosing another tab moves it like a drop of liquid
  glass, after Apple's Liquid Glass tab bars (`bubble`, Web Animations
  API): it lifts, stretches along the way, overshoots a little and settles,
  catching the light (`.glint`), and the new tab's icon pops; coming back
  from the search it grows in place, and the search button pops when
  chosen. A press on the current tab squeezes the lens, and that tap scrolls
  smoothly back to the top (or leads back to the tab's own view, `tabTap`). While the page scrolls down (`nextScrollState`
  of `lib/compactHeader.ts`; one `compact` state kept by `App.svelte` for the
  bar and the header's island) it shrinks from `--nav-h` to
  `--nav-h-compact`: the capsule keeps the current tab only and the search
  button gets smaller (the place moved to the header's floating row);
  scrolling up opens it again. It leaves the
  screen while the search field has the keyboard on a touch screen. The
  page ends with `--page-end` of room, so the last tile (and the share
  button of a solo tile) is never under the bar. Transitions and the lens
  animations are off with reduced motion.
- **Side rail** (from 1024 px): one glass column on the left (`--rail-w`):
  Search with its shortcut (⌘K on Apple devices, Ctrl K elsewhere, handled
  by `App.svelte`), Spot, KPI, Menu, then a button folding it to its
  icons (`--rail-w-narrow`; not remembered). The page moves beside it.
- **Toutes les stations** (`components/PageStations.svelte`, route
  `stations/`): every resort, to stroll through. Not a tab since 2026-12-22:
  the first section of the Menu view has one row, "Stations par massif"
  with the resort count (whatever the number of massifs), opening this view, which belongs to the Menu tab
  (`tabOf`) and has the header's back button (back to Menu). One section per massif (heading with the resort count, a tap
  folds or unfolds it; every massif starts folded, the unfolded ones are
  remembered, preference
  `stations`), then its resorts and ski areas in alphabetical order of the
  name shown (`stationSections` of `lib/stationList.ts`, tested: the
  collation of the site's language, accents and case ignored), each a link
  to its page with its flags on the right (`stationFlags`); a ski area is a
  link to its page ("Domaine · 2 stations") with its resorts listed under
  it, in alphabetical order too.
  No search field: searching is the Search view's job.
- **Search** (`components/PageSearch.svelte`, `lib/search.ts`, tested): one
  very large field searching as you type in one index of everything:
  resorts, live KPIs of the shown filters, settings (appearance, language)
  and every page of `config/pages.yaml` with each section, every doc and
  each of its pages. Case, accents and
  punctuation are ignored (`searchKey`) and every language is matched
  whatever the one shown; results are grouped by kind (best group first, 5
  per group), the matched part marked (`highlight`). The field turns off
  autocorrection, capitals, spelling and autocomplete for the smallest
  phone keyboard. Empty, it lists the last ten results chosen (preference
  `recent`, `pushRecent`). A result leads to its view and element
  (`choose` in `App.svelte`): a resort opens its page; a KPI opens its
  level-1 filter and rings its tile (`.spotlight` in `base.css`); a setting
  is applied at once, then the Menu view rings it; a page opens its sheet,
  scrolled to the section; a doc opens on the page found.
- **Menu** (`components/PageMenu.svelte`): "Toutes les stations",
  "Favoris", "Docs" (`menu.docs`, see [Docs](#docs)), then the settings (appearance and
  language as segmented buttons, icon above label so no label is cut, a
  long one wrapping on two lines; ids `menu-theme` and `menu-language`), the
  pages of `menu.pages` in `config/pages.yaml` (the service status row
  carries the state of the last refresh), then the link to the source code
  (`menu.repository`). It replaces the former footer and the header buttons.

### Navigation: places and filters

- **Compact state** (`lib/compactHeader.ts`, tested): when the page scrolls
  down more than 12 px below the first 96 px, the header's logo shrinks into
  its island and the bottom bar to its current tab; scrolling up 12 px, or
  coming back to the top, grows both back. Nothing in the page changes
  height, so the page never jumps.

- **Place pill**: first of the floating row, `components/PickerPlace.svelte`
  (rendered by `components/AppHeader.svelte`): a pin, the massif shown and a
  chevron (its accessible name says "Massif : Pyrénées. Changer de
  massif"). A tap opens the **place menu** under it, a native popover in
  Liquid Glass like the share menu (top layer, left edges aligned with the
  pill, `menuPosition` of `lib/shareImage.ts`; a tap outside, Escape, a
  scroll or a resize closes it, the focus goes back to the pill): "Choisir
  un massif", then the massifs (`placeGroups` of `lib/geoLevels.ts`, under a
  continent heading once two continents have massifs), each a row with the
  flags of its resorts' countries right after its name (`massifCountries`:
  each resort's `country` and a cross-border area's `countries`, the most
  resorts first; `FlagCountry`, named for screen readers; the French flag
  too, unlike the resort rows) and its number of resorts, the one shown
  checked; one tap chooses it and folds
  the menu back; "D'autres massifs arriveront bientôt." closes the list.
  The place stops at the **massif** (since 2026-12-21): the page shows one
  massif's payload and ranks all its stations; ski areas are folded rows of
  the rankings and have their own pages. The massif is remembered in
  `localStorage` (`geo`: `readGeoMassif` keeps the massif of a former path
  such as `pyrenees/grand-tourmalet`, or reads the older `massif`).
- **Filter chips** (Spotify-style levels, `components/ChipBar.svelte`): one
  row of glass pills with an icon that scrolls sideways; a chosen chip fills
  with the accent colour and a × (toggle buttons with `aria-pressed`), hides
  its siblings and is followed by the chips of its next level in the same row.
  `lib/filterLevels.ts` (`filterState`, `nextPath`, unit-tested) turns the
  chosen path (`[]`, `['snow']`, `['snow', 'snowfall']`) into
  chips and tiles. With nothing chosen, the bar shows the level-1 filters of
  `config/filters.yaml` and the page the home feed of `lib/homeFeed.ts`
  (`homeFeed`, unit-tested): pinned tiles, then the live tiles in the
  layout's order (`home.mode: layout`; or ranked by their
  [visibility score](#home-page-visibility-score) in `scored` mode), at most
  50, never Rewind tiles. Choosing a level-1 filter offers its `levels` as chips: `subcategory` (its
  `subcategories`; skipped, without chip nor path item, when fewer than two
  have tiles), only those that still have tiles. Time is not a level: the
  date menu chooses the day. **Grain rule**: only day-grain instances
  (periods with `native_window`: `day`, `sunset`, `overnight`) and Rewind
  tiles are chosen (`isDayGrain`); the time slots are panels of their tile,
  a swipe away. Each choice joins the row and the bar
  scrolls back to its start, as far as the last chosen chip stays visible;
  tapping a chosen chip removes it and the levels after it. Unknown or ended
  path items are dropped (a time slot or a `d0` stored by the former levels).
  The whole path is remembered in `localStorage`
  (`filter`, levels joined with `/`, up to level 3: `readFilterPath` /
  `writeFilterPath`; a value saved before, a level-1 id, reads the same), so
  a remembered mood opens directly. The Mood filter has its own levels
  (sub-mood, mood; see [Moods](#moods)).
  `theme: rewind` makes a tab Christmas red, `theme: mood` multicolour and
  moving (still with reduced motion). New chips grow in and the others
  slide (`animate:flip`).
- **No date line** above the live tiles: each tile names its period with
  its time badge and values of an earlier refresh carry an orange clock on
  its left (the time is written in the expanded tile; the update time is on the "?" of the expanded tile and on the status
  page). With a Rewind filter active, `components/AppSeason.svelte` shows
  the season period as plain text (no card).

### Tiles

- **Classification** (`config/tiles.yaml`): `scope` (`ranking`: every station
  on one KPI; `station` planned), `format` (below), `visual` (`scene` or
  `photo`), optional `webcam` rule; live or Rewind comes from the KPI `kind`.
- **Formats** (component `Tile` + PascalCase of the format, `tiles/registry.ts`;
  all three render `tiles/ranking/TileRanking.svelte` with their format):
  - `full` (`TileFull.svelte`): the photo, or a static SVG illustration from
    `tiles/parts/TileArt.svelte` (scenes `snowfall`, `piste`, `offpiste`,
    `mountain`, ridges from the massif `skyline`), fills the card behind
    the head and the podium, white text over a shade; the second and the
    third on white glass rows.
  - `banner` (`TileBanner.svelte`): the image is a band on top
    (`--tile-banner-h`) holding the head and the leader; the second and the
    third below on the card, in two 3rem rows (`--tile-banner-rows-h` 7rem).
  - `compact` (`TileCompact.svelte`): no image, as tall as a solo tile;
    the leader smaller, the others on two short lines; a `scale` KPI fills
    it with the leader's level.
  - **One tile per configured tile**: its panels are the periods of its KPI
    not over yet (`TileDeck` of `lib/periods.ts`, built by `filterState`
    in `lib/filterLevels.ts`, views per panel by `viewFor` in `App.svelte`);
    it opens by the clock on a whole day: today's while it lasts, then
    tonight's panel ("Cette nuit") when the KPI has a night slot, then
    tomorrow's; on the chosen day's whole day when the day toggle (or the
    tomorrow-only sub-mood) is chosen, on the time slot itself when a slot
    chip is chosen (`stackTiles(…, { exact, byClock })`), and swipes through the others like
    a solo tile (`tiles/parts/tileTrack.svelte.ts`,
    `tiles/parts/TileArrows.svelte`: thin edge arrows; when a day has
    several panels, double arrows in the top half jump days, single arrows
    in the bottom half go through every panel). The arrows are not shown all
    the time: every 5 s they flash for 0.9 s with a glint crossing them
    (`edge-hint`, `edge-glint`), stay while hovered or focused, and stay
    shown, still, with reduced motion.
  - Each panel is a **podium**: the leader's value large, its short name
    and reliability dots (`tiles/parts/ReliabilityDots.svelte`), then the
    second and the third. The whole panel is one `<button>`: a tap opens
    the **expanded ranking tile** (`TileRankingExpanded.svelte`, in
    `tiles/parts/TileExpanded.svelte`, shared with the solo tiles: the tile
    grows into the window, "?" and × top right): header with the image,
    the chosen place, title and time badge, leader and the KPI's sentence
    (`verdictOf`), swiped through the periods; below, the exact date and
    the whole ranking of the place (`TileRankingRow.svelte`: rank, name,
    dots, bar, value pill, then a small round glass arrow, `.glass-round`
    at 1.75rem with a `--line` ring, telling the row opens the station
    page; links to the station pages). A ski area is one row
    (`groupSkiAreas`): its name, "par La Mongie" under it (the resort whose
    value it shows), and a round button in place of the arrow that unfolds
    its resorts under it, unnumbered; the count above says resorts, an area
    counting its own (`stationCount`). "?" shows
    `TileBack`. Drawn by `App.svelte` outside the inert page.
  - Head badges (right, stacked): the time badge of the panel shown
    (`tiles/parts/BadgeTime.svelte`: a small rectangular ticket, short
    labels per language; the day cell in the dark colour of the day
    (`--when-*`: today, tonight, tomorrow), the moment cell soft in the
    colour of the period `tone` (`--tone-*`); a whole day shows the day
    alone ("Auj."), today's night "Cette nuit" alone; `TileTime` from
    `lib/periods.ts`), then the red LIVE webcam link
    (`tiles/parts/BadgeLive.svelte`, rule in `lib/webcams.ts`, see
    [Link a station webcam](#link-a-station-webcam)) or the Rewind badge;
    values of an earlier refresh put an orange clock left of the time badge
    (`BadgeStale.svelte` `iconOnly`; the expanded tile writes "data from
    HH:MM"). Titles never carry the period; it is
    written out in a visually hidden part of the title for screen readers.
- **One view for live and season KPIs**: every tile receives a `KpiView`
  (`lib/kpiView.ts`), built by `viewFor()` in `App.svelte`:
  - `live`: probabilities from the daily payload, with their reliability
    and details; `null` while it loads (the tile shows its placeholder);
  - `season`: Rewind values from `config/rewind/<id>/<massif>.json`,
    bundled at build time (`rewindPayload()` in `lib/config.ts`), so these
    tiles show even while live data loads or fails. Values use the KPI
    `value` unit ("4,43 m", "46 h", "51 %"); bars go up to `value.max` when
    set, else relative to the best value; no reliability dots; one panel.

  `tiles/tileModel.ts` turns a tile and its view into what the components
  show (the podium `top`, photo, scene, empty message, badge, theme).
  A new kind of data only needs a view builder.
- **Themes**: colours come from token overrides on the card
  (`[data-tile-theme]` in `styles/base.css`, set on the tile and its
  expanded window). A season tile takes the `theme` of its Rewind's filter
  (`rewind`: solid Christmas red podium rows, bars and pills) and a "REWIND 25/26" badge
  (`BadgeRewind.svelte`); the tile option `theme` overrides it. A new theme is
  one CSS block and one value in `TILE_THEMES`.
- **Explanation** ("?" of the expanded tile, `TileBack`): one section per
  topic: what the KPI measures, when (live tiles: the time badge, the period
  in words and its exact date, `slotDates` in `lib/periods.ts`: "Samedi 16
  janvier, de 06:00 à 12:00"), the time window, how it is computed
  (`method` with its params filled in), the reliability for its period, the
  last update, the sources of its KPI only (`source_ids` of the payload,
  `kpiSources` in `lib/kpiView.ts`) and the photo credit. "?" again or its
  back button returns to the ranking. Tiles no longer turn over.
- **Equal sizes**: a `compact` tile is as tall as a solo tile
  (`--tile-compact-h` = `--tile-solo-h`); `full` and `banner` tiles are two
  compact tiles plus `--tile-gap` (`--tile-front-h`, `styles/base.css`),
  heights including the card's border; the banner image band is
  `--tile-banner-h`, the card less `--tile-banner-rows-h` (7rem, the second
  and the third). Titles stay on one line (a smaller font when
  long, then an ellipsis). Stations show their full name (no station sets a
  `short_name`): a name wider than its box scrolls in a continuous loop
  (`tiles/parts/TileMarquee.svelte`, timing in `tileMarquee.ts`): still
  for 35 % of the cycle, then one eased slide (slow, fast, slow) by its
  width and a 2.5em gap until its copy takes its place, at about 60 px/s,
  the slide 2–8 s; the edges fade (the left one while it moves). It plays
  only on screen (from the start each time it comes into view), measures
  layout sizes (`offsetWidth`, never a transformed box), shares one
  `ResizeObserver` and one `IntersectionObserver` per page, hides the
  copy from screen readers and stays still with an ellipsis with reduced
  motion. Used by the names of the ranking tiles (leader and rows), the
  header of the expanded ranking, the Spot and station cards and the
  header's station island; the expanded ranking rows wrap on two lines
  instead.
- **Photos**: `lib/photos.ts` bundles `src/assets/photos/**` at build time.
  Tile option `photo`: `none` (default), `leader` (a random photo of the ski
  area ranked first, among `<massif>/<station_id>/<station_id>_<n>.*`, drawn
  once per station and page load), or a fixed path. Missing photos fall back
  to the illustration. Credits from `credits.yaml` are shown on the tile back
  and the legal notice page, never on the banner.

### Pages and service status

- **Legal notice** (`legal`): anonymous publisher (a private individual,
  non-professional, article 1-1, II of the LCEN: identification given to
  the host), contact by email (`bluebird.deferral125@passmail.com`, also in
  the privacy page's "Your rights"), GitHub issues and `SECURITY.md`; the
  host GitHub, Inc. with its address (no phone number published by
  GitHub). Keep it anonymous: no name, address or phone of the owner on
  the site (`test_legal_notice_is_anonymous_with_a_contact`).
- **Links to the pages**: the Menu view (see
  [Navigation bar and views](#navigation-bar-and-views)); there is no
  footer any more.
- **Sheets**: `components/AppSheet.svelte` is a generic full-window over-page
  with a strong Liquid Glass surface (`--sheet-bg`, `--sheet-blur`; opaque
  with reduced transparency), a round glass back button (`.glass-round`,
  `header.back`) then the title, and scrollable content.
  It rises from the bottom (`rise` in `lib/transitions.ts`); scroll is locked,
  the page behind is inert, Escape closes it and focus returns to its opener.
  `lib/router.svelte.ts` (`sheets`) keeps the open sheet in the address
  (`/legal/`), so pages can be linked to and the phone back gesture closes
  them.
  `components/PageInfo.svelte` renders each page of `config/pages.yaml` with
  its section links (`PageLinkUrl`: an `https://` address, opened in a new
  tab, or a `mailto:` link to one address, opened in the mail app) and
  the built-in blocks `data_sources`, `photo_credits`, `local_data`,
  `audience_choice` (the toggle refusing the audience measurement, see
  "Audience measurement") and `service_*`. The former page "Lire une tuile" is now a doc (see
  [Docs](#docs)). `local_data` (`components/PagePrivacyData.svelte`, on the privacy
  page) lists the settings kept in `localStorage` (`bluebird:locale`,
  `theme`, `geo`, `filter`, `recent`, `stations`, `view`, `start`, `spot`, `drive`, `favorites`, `intro`, `count`; `PREF_KEYS` and `storedPrefs` in `lib/prefs.ts`) and deletes
  them with `clearPrefs` (only the site's own `bluebird:` keys), then
  reloads the page so every setting goes back to its default. The privacy
  page also says how long browsers keep them (no expiry; Safari clears them
  after 7 days without a visit unless the site is on the home screen;
  private browsing clears them on close). Its other sections, written
  for GDPR art. 13: the data controller (the anonymous publisher, its
  email; the identity is known to the host), the audience measurement
  (where, how long, legal basis, the right to object), the host (GitHub
  logs every visitor's IP address for security; transfers to the United
  States under the EU–US Data Privacy Framework and the standard
  contractual clauses), "Around me" (the position stays on the device)
  and the rights (access, correction, erasure, restriction, objection; the
  publisher holds nothing that identifies a visitor; the CNIL).
- **Service status** (`/status/`): `components/PageStatus.svelte` renders
  `status.json` (`lib/status.ts`): overall state with the number of degraded
  items and the refresh time, then one line per data source, transformation,
  KPI and tile of the current massif (`--state-*` tokens). Periods already
  over are not listed. `App.svelte` passes the status, massif, timezone and
  clock to every `PageInfo` (`service` prop).

### Docs

Short illustrated guides, one screen at a time, swiped sideways (both
ways) or turned with the round "‹" button and "Suivant"; dots show the
position. Three today: **Premiers pas sur l'app** (`first-steps`, ten
screens: the aim of the site, the indicators, a ranking, the Spot page,
the alerts, the station pages, the Millésime, swiping a tile, favourites,
privacy) and **Lire une tuile** (`guide`, eleven screens: a tile's
question, the front with its numbered marks, the three sizes, the time
badge, swiping, the full ranking, the explanation "?", station tiles, an
opened station tile, certified tiles, the small signs) and **Installer
l'app** (`install`: how to put the site on the home screen as a web app,
numbered steps per phone and browser: iPhone with Safari, Chrome, Firefox,
Edge; Android with Chrome, Samsung Internet, Firefox, Edge).

- **Config.** `docs` of `config/pages.yaml` (`Doc` / `DocPage` in
  `config.py`): `id` (its address `/<id>/`, never a page id or a reserved
  path), `title`, `first_visit` (at most one doc), `pages[]` (1–12): `id`,
  `visual`, `tiles` / `kpis` (what the visual draws), `title`, then `text`
  or numbered `steps` (exactly one). `menu.docs` lists them in the Menu
  view's section "Docs" (between "Favoris" and the settings: a doc icon,
  the title and a chevron). `_doc_errors` checks ids, the first visit, the
  menu, and each visual's needs (`DOC_VISUAL_NEEDS`: how many tiles or KPIs,
  of which scope); a test checks that the steps match the numbered marks
  of `tile_front` (8), `tile_signs` (6) and `privacy` (4).
- **Per phone and browser** (`platforms` instead of `pages`, the install
  doc): `platforms[]` (`ios`, `android`, a `{fr, en, es}` name) hold
  `browsers[]` (`safari`, `chrome`, `firefox`, `edge`, `samsung`, a brand
  name), each with its pages; `numbered: true` starts every title but the
  last with its step number. The visual `install` draws a phone screen
  from the page's `screen` (`InstallScreen`, `DocInstall.svelte`, tokens
  `--install-*`, a drawing so it reads in every language and mode): `bar`
  (the toolbar at its `edge`, its `items`, the `target` ringed), `sheet` /
  `popup` (a menu, its `rows` with one `target`, labels as each browser
  writes them), `ios_add`, `android_add` (`title`, `button`), `home`. Under
  the doc's title a toggle of the platforms and one of their browsers, set
  at opening to the visitor's own (`detectDevice` on the user agent,
  `docChoice`; a green dot marks it), then a line ("Ouvert sur ton iPhone,
  dans Safari…", "Sur ordinateur : choisis…", or "déjà installée" when
  opened from the home screen, `display-mode: standalone`).
- **Visuals** (`web/src/docs/DocVisual.svelte`): the real parts of the
  site drawn with today's payload, so a doc follows the visitor's theme,
  language and data: ranking tiles (`TILE_COMPONENTS`, scaled to fit),
  solo tiles, the Spot hero and the alert capsule, ranking rows, the time
  badges, the explanation (`DocTileParts.svelte`, the former guide page's
  example front and back), the Millésime's crus. `lib/docs.ts` (pure,
  tested) builds them: `rankingDeck`, `soloTileOf`, `kpiLeader`,
  `spotSample` (first starting city of `spot.origins`).
- **Window** (`web/src/docs/PageDoc.svelte`): full window over the page
  (opened like a page: `sheets`, address `/<doc id>/`, prerendered), the
  title centred in the head with a round back button on its left; a
  horizontal scroll-snap track of pages (each scrolls vertically, the
  others inert), the visual in a box of `--doc-visual-h` (25rem;
  `--doc-visual-short-h` 14rem for a few icons above long steps), keys ←
  → and Escape, focus back to the opener. The first-visit doc has
  "Passer" in the head and ends with "C'est parti"; the others end with
  "Fermer". The search finds every doc and every page of a doc (it opens
  on that page, `docPageIndex`).
- **First visit** (`web/src/docs/DocPrompt.svelte`): 1.2 s after the
  first load, a discreet card above the bottom bar ("Premiers pas ? Une
  présentation rapide de Bluebird ?", "Tu peux la retrouver dans Menu ›
  Docs › Premiers pas sur l'app", "Non merci" / "Oui, montre-moi") offers
  the `first_visit` doc. A ring draws itself around "Non merci" for 10 s
  (`CLOSE_AFTER_S`, a CSS animation paused while the card is hovered or
  focused), then the card answers no by itself. Every answer stores
  `intro = done` (`offersIntro` of `lib/docs.ts`); never over a page,
  a doc or an expanded tile. The doc stays in Menu › Docs.

### Design and accessibility

- **Look**: design "Nuit étoilée" (chosen in November 2026 among 40
  explored designs), fully specified in [TILES.md §9](TILES.md): betting-app
  layout in midnight blue and electric blue on a plain page background with
  no animation. Colours are role tokens in `styles/tokens.css` (light and
  dark mode). Cards (`.card-body`), podium rows on images and chips are frosted
  "Liquid Glass" surfaces (surface at 78 %, light edge, top highlight, blur)
  with an opaque fallback for reduced transparency; the header has no
  surface of its own (the page fades under the logo, a glass island when
  shrunk). Radius 24px, no stripes. `full` tiles show their image
  behind the whole card.
- **Fonts**: Sora (variable font `@fontsource-variable/sora`, one file for
  every weight: titles and values 700 with −0.02em tracking, text 400–600)
  and Barlow Semi Condensed ExtraBold Italic for the logo wordmark only
  (`@fontsource/barlow-semi-condensed`), both OFL and self-hosted: no font
  CDN. Imported in `src/main.ts`; tokens `--font-sans`, `--font-display`,
  `--font-logo`, `--display-weight`, `--display-tracking`. A static
  `@fontsource` package needs one CSS import per weight. The OFL lets the
  site ship the fonts only with their copyright notice and licence: the
  built site serves each package's `LICENSE` under `licenses/`
  (`web/public/licenses/sora-OFL.txt`, `barlow-semi-condensed-OFL.txt`),
  kept byte for byte with the installed package by `fontLicenses.test.ts`,
  which also fails when `main.ts` imports a font without its licence there.
  A new font, or a font update that changes its `LICENSE`: copy the
  package's `LICENSE` there and add it to `FONTS` in the test. The legal
  notice (`property` section) names the fonts, their authors and the OFL.
- **Styled titles** (`title_style` on `full` and `banner` tiles, TILES.md §3):
  `TileTitleStyled.svelte` draws a title proper to one KPI, in Sora (no
  extra font). On `full`, the editorial title: `danger_sign` splits the
  title (`splitSignTitle`: "RISQUE D'" in small capitals after a small
  yellow danger sign, then "Avalanche" in Sora 800, 2.125rem); `sunrise`
  shows its word large, white warming to gold. On `banner`, the standard
  title led by the emblem (danger sign, rising sun) and a 6 px edge under
  the image band (`.edge-line` in `TileRanking.svelte`: hazard stripes or a
  dawn gradient). No animation; the text stays a real `<h2>` text node.
  **Turned off** since 2026-12-19: no tile sets `title_style`, so every
  tile shows its icon and plain title, as on `compact` tiles; the code and
  the validation stay for a later design proper to each KPI.
- **Motion**: changing filter makes tiles arrive "from the back" (scale, fade
  and rise, staggered), leaving tiles fade out and the others glide into place
  (`lib/transitions.ts`, `animate:flip`). Durations drop to 0 with "reduce
  motion". The filter row scrolls horizontally with fading edges. The Mood
  chip is the only moving chip: its text and border slide through the
  `--mood-*` colours from left to right (`ChipBar.svelte`, 4 s loop; filled
  with `--mood-fill-*` when chosen), static with
  "reduce motion"; the page background never moves.
- **Accessibility**: text keeps ≥ 4.5:1 contrast (value pills use one fixed
  colour pair; magnitude is shown by the bars). Each panel of a ranking
  tile is one button whose name reads the period and the podium. Reduced transparency and
  missing `backdrop-filter` fall back to opaque surfaces. Buttons expose their
  state with `aria-pressed` / `aria-expanded`.
- **Responsive**: mobile first; one column, two from 768 px, three from
  1100 px. From 768 px, `full` and `banner` tiles span two grid rows
  (`tileRows` in `tiles/registry.ts`), so two compact tiles stack beside a
  banner tile with their edges aligned.

---

## Tiles on the site

Configured in `config/tiles.yaml`, in the order of `config/layout.yaml`.
**Keep this table in sync** when a tile is added, removed or changed, and
[TILES.md](TILES.md) too: it explains the tile axes (scope, format, visual,
kind) with one picture per value and lists every tile by axis (checked by
`web/src/lib/tilesDoc.test.ts`). Titles never carry the period: each tile
of live KPIs shows it on its time badge ("Auj.", "Dem. | Matin", "Cette nuit", see TILES.md §5)
and swipes through the periods listed here (one tile per row; the filters
choose the period it opens on).

The cards of the [Spot page](#spot-page) are not configured tiles: they
come from `spot` in `config/layout.yaml` (one row per section, a card per
resort) and reuse the KPI views of the tiles.

| Tile id | Format | KPI (kind: periods) | Filter | Title (fr / en / es) | Visual and options |
|---|---|---|---|---|---|
| `millesime` | `full` | `millesime` (live: day) | — (home page, pinned first) | Millésime / Vintage / Añada | `visual: photo`, `scene: mountain`, icon `glass`; the leader's cru under its value |
| `bluebird_day` | `full` | `bluebird_day_chance` (live: day) | Sky (home page, pinned second) | Bluebird / Bluebird / Bluebird | `visual: photo`, `scene: mountain`, icon `sun`, `webcam` (summit, ≥ 60 %) |
| `avalanche_risk` | `full` | `avalanche_risk` (live: day) | Safety (home page, pinned third) | Risque d'avalanche / Avalanche danger / Peligro de aludes | `visual: photo`, `scene: mountain`, icon `alert`; certified rosette |
| `snowfall_today` | `full` | `snowfall_chance` (live: day, morning, midday, afternoon, evening, night) | Snow | Chutes de neige / Snowfall / Nevadas | `visual: photo`, `scene: snowfall` |
| `powder_alert` | `compact` | `powder_alert_chance` (live: day) | Snow | Alerte neige / Snow alert / Alerta de nieve | — |
| `snowmaking` | `compact` | `snowmaking_chance` (live: overnight, night) | Snow | Canons à neige / Snow cannons / Cañones de nieve | — |
| `snow_depth_base` | `compact` | `snow_depth_base` (live: day) | Snow | Neige en bas des pistes / Snow at the base / Nieve en la base | icon `mountain`; not certified (bulletin + ensemble estimate) |
| `snow_depth_summit` | `compact` | `snow_depth_summit` (live: day) | Snow | Neige en haut des pistes / Snow at the top / Nieve en la cima | icon `mountain`; not certified |
| `onpiste_powder` | `banner` | `onpiste_powder_chance` (live: day, morning, midday, afternoon) | Snow quality | Poudreuse sur piste / On-piste powder / Nieve polvo en pista | `visual: photo`, `scene: piste` |
| `offpiste_powder` | `compact` | `offpiste_powder_chance` (live: day, morning, midday, afternoon) | Snow quality | Poudreuse hors-piste / Off-piste powder / Nieve polvo fuera de pista | — |
| `spring_snow` | `compact` | `spring_snow_chance` (live: day, morning, midday, afternoon) | Snow quality | Neige de printemps / Spring snow / Nieve primavera | — |
| `hard_snow` | `compact` | `hard_snow_chance` (live: day, morning) | Snow quality | Neige dure / Hard snow / Nieve dura | — |
| `heavy_snow` | `compact` | `heavy_snow_chance` (live: day, midday, afternoon) | Snow quality | Neige lourde / Heavy snow / Nieve pesada | — |
| `easy_conditions` | `compact` | `easy_conditions_chance` (live: day, morning, midday, afternoon) | Snow quality | Conditions faciles / Easy conditions / Condiciones fáciles | — |
| `whiteout` | `compact` | `whiteout_chance` (live: day) | Sky | Jour blanc / White day / Día blanco | — |
| `sunset` | `banner` | `sunset_chance` (live: sunset) | Sky | Coucher de soleil / Sunset / Puesta de sol | `visual: photo`, `scene: mountain`, icon `sunset` |
| `starry_night` | `compact` | `starry_night_chance` (live: sunset, evening) | Sky | Nuit étoilée / Starry night / Noche estrellada | — |
| `sunny_slot` | `compact` | `sunny_slot_chance` (live: day, morning, midday, afternoon) | Sky | Grand soleil / Full sun / Pleno sol | — |
| `wind_chill` | `compact` | `wind_chill_chance` (live: day, morning, midday, afternoon) | Comfort | Froid ressenti / Wind chill / Sensación térmica | — |
| `mild_day` | `compact` | `mild_day_chance` (live: day) | Comfort | Journée douce / Mild day / Día templado | — |
| `chains` | `compact` | `chains_chance` (live: day) | Getting there | Chaînes nécessaires / Chains needed / Cadenas necesarias | — |
| `lift_wind` | `compact` | `lift_wind_chance` (live: day, morning, midday, afternoon) | Getting there | Remontées au vent / Lifts in the wind / Remontes y viento | — |
| `wind_slab` | `compact` | `wind_slab_chance` (live: day) | Safety | Neige ventée / Wind-blown snow / Nieve venteada | — |
| `rewind_2025_26_total_snowfall` | `full` | `season_total_snowfall` (season, m) | Rewind 25/26 | Le plus de neige / Most snow / Más nieve | `visual: photo`, `scene: snowfall` |
| `rewind_2025_26_longest_snowfall` | `banner` | `season_longest_snowfall` (season, h) | Rewind 25/26 | La plus longue chute de neige / Longest snowfall / Nevada más larga | `visual: photo`, `scene: snowfall` |
| `rewind_2025_26_domain_snowfall` | `banner` | `season_domain_snowfall` (season, m) | Rewind 25/26 | Le plus de neige sur le domaine / Most snow on the slopes / Más nieve en el dominio | `visual: photo`, `scene: piste` |
| `rewind_2025_26_offpiste_snowfall` | `banner` | `season_offpiste_snowfall` (season, m) | Rewind 25/26 | Le plus de neige hors-piste / Most off-piste snow / Más nieve fuera de pista | `visual: photo`, `scene: offpiste` |
| `rewind_2025_26_deep_snow_days` | `banner` | `season_deep_snow_days` (season, %, bars 0–100 %) | Rewind 25/26 | L'enneigement idéal / Ideal snow cover / Innivación ideal | `visual: photo`, `scene: piste` |
| `rewind_2025_26_white_days` | `banner` | `season_white_days` (season, days, fewest first) | Rewind 25/26 | Le moins de jours blancs / Fewest white days / Menos días blancos | `visual: photo`, `scene: mountain` |

Station page tiles (`scope: station`, `format: solo`, order `station` of
`config/layout.yaml`, the same as the home page: Millésime, bluebird,
avalanche danger, then Snow, Snow quality, Sky, Comfort, Access, Safety; every period of their KPI, never on the home page or
under a filter; each has the share button, see [Station page](#station-page)).
Thirteen of them draw a **painted scene** (`tiles/solo/tileSoloStage*.ts`), a
realistic picture with its own light, dark in both modes; their sentences
carry a number of the KPI (`{note}`), and every text of a painted tile takes
the ink that reads on the pixels under it (`tileSoloInk.ts`, TILES.md §9):

| Tile id | KPI | Title (fr / en / es) | Options |
|---|---|---|---|
| `station_millesime` | `millesime` | Millésime / Vintage / Añada | `effect: bubbles` (champagne bubbles in the colour of the cru, more, faster and brighter cru by cru; the value in the metal of its cru, as on the ranking tile, its "/100" far smaller (`TileValue`), the cru's name on a medal beside it (`BadgeMedal`, also in the expanded header), on a wash of the cru's tint), `breakdown` (in the expanded tile: the five pillars out of 100 with their weights, the weighted total, the cap applied if any, the median rating), `chart: range` (not shown), icon `glass` |
| `station_bluebird` | `bluebird_day_chance` | Bluebird / Bluebird / Bluebird | `effect: bluebird`, icon `sparkle` |
| `station_avalanche` | `avalanche_risk` | Risque d'avalanche / Avalanche danger / Peligro de aludes | `effect: none` (the level colour fills the tile), icon `alert`; certified rosette |
| `station_snow_depth_base` | `snow_depth_base` | Neige en bas des pistes / Snow at the base / Nieve en la base | `effect: stake` (a snow stake buried by the depth), `chart: columns` (today and tomorrow), icon `mountain` |
| `station_snow_depth_summit` | `snow_depth_summit` | Neige en haut des pistes / Snow at the top / Nieve en la cima | `effect: summit_stake` (the same stake, rimed with ice, before a crest), `chart: columns`, icon `mountain` |
| `station_sun` | `sunny_slot_chance` | Soleil / Sunshine / Sol | `effect: sun`, icon `sun` |
| `station_powder_alert` | `powder_alert_chance` | Alerte neige / Snow alert / Alerta de nieve | `effect: spruce` (a spruce loaded with snow, heavier band by band), the high scenario in the sentence (`{note}` = `snow_cm_p90`), `chart: columns`, icon `snowflake` |
| `station_snowmaking` | `snowmaking_chance` | Canons à neige / Snow cannons / Cañones de nieve | `effect: snow_gun` (a French fan gun on its orange-padded mast, its plume longer and denser), lowest wet-bulb temperature in the sentence, `chart: columns`, icon `snowflake` |
| `station_onpiste_powder` | `onpiste_powder_chance` | Poudreuse sur piste / On-piste powder / Nieve polvo en pista | `effect: corduroy` (groomed corduroy under fresh snow), hours since grooming in the sentence, `chart: columns`, icon `piste` |
| `station_offpiste_powder` | `offpiste_powder_chance` | Poudreuse hors-piste / Off-piste powder / Nieve polvo fuera de pista | `effect: fresh_tracks` (a face with fresh tracks), fresh snow in the sentence, `chart: rings`, icon `mountain` |
| `station_spring_snow` | `spring_snow_chance` | Neige de printemps / Spring snow / Nieve primavera | `effect: corn` (corn snow softening in the sun), night minimum in the sentence, `chart: rings`, icon `piste` |
| `station_hard_snow` | `hard_snow_chance` | Neige dure / Hard snow / Nieve dura | `effect: hoarfrost` (frost over the whole scene, 3 levels), night minimum in the sentence, icon `piste` (a `levels` display: no chart) |
| `station_heavy_snow` | `heavy_snow_chance` | Neige lourde / Heavy snow / Nieve pesada | `effect: wet_snow` (wet snow, drops on the lens), the maximum in the sentence, `chart: rings`, icon `piste` |
| `station_easy_conditions` | `easy_conditions_chance` | Conditions faciles / Easy conditions / Condiciones fáciles | `effect: piste_totem` (a piste sign: green, blue, red, black); the display is the piste colour (Verte ≥ 75 %, Bleue ≥ 50 %, Rouge ≥ 25 %, Noire), the minimum in the sentence, icon `piste` |
| `station_whiteout` | `whiteout_chance` | Jour blanc / White day / Día blanco | `effect: whiteout` (mountains fading into the white), white hours in the sentence, `chart: rings`, icon `fog` |
| `station_starry_night` | `starry_night_chance` | Nuit étoilée / Starry night / Noche estrellada | `effect: milky_way` (the Milky Way over the ridges), clear hours in the sentence, `chart: rings`, icon `moon` |
| `station_mild_day` | `mild_day_chance` | Journée douce / Mild day / Día templado | `effect: deckchair` (a deckchair on a sunny terrace), the maximum in the sentence, `chart: rings`, icon `sun` |
| `station_chains` | `chains_chance` | Chaînes nécessaires / Chains needed / Cadenas necesarias | `effect: chains` (a car's front wheel on a scrolling road, wet, slushy or snowy, slipping now and then), snow on the road in the sentence, icon `car` |
| `station_wind_slab` | `wind_slab_chance` | Neige ventée / Wind-blown snow / Nieve venteada | `effect: spindrift` (snow blown off a ridge), the wind in the sentence, icon `alert` |
| `station_sunset` | `sunset_chance` | Coucher de soleil / Sunset / Puesta de sol | `effect: sunset` (the sun setting in a col, from a grey deck to a clear sky on fire, band by band), the sunset time in the sentence (`{note}`), `chart: rings` (not shown), icon `sunset` |
| `station_wind_chill` | `wind_chill_chance` | Froid ressenti / Wind chill / Sensación térmica | `effect: cold`, icon `thermometer` |
| `station_lift_wind` | `lift_wind_chance` | Vent en altitude / Summit wind / Viento en altura | `effect: wind`, icon `wind` |
| `station_snow` | `snowfall_chance` | Chutes de neige / Snowfall / Nevadas | `effect: snow`, icon `snowflake`; **not shown**: defined but left out of `station` (the snow alert, `station_powder_alert`, takes its place) |

The home page (no filter) shows `millesime`, `bluebird_day` and
`avalanche_risk` first (pinned), then every other live tile in the order of
the table above (`home.mode: layout`: Snow, Snow quality, Sky, Comfort,
Access, Safety), each on its first day-grain period not over. Under a filter, live tiles show once
per configured tile, on its day-grain period ("aujourd'hui", "cette nuit",
"ce soir") of the day of the date menu, narrowed by the sub-category chips;
the time slots ("ce matin", "demain midi"…) are swiped through on the
tile. Under the Mood filter, every tile of the chosen mood shows once (its
best period), ordered by the visibility score (see [Moods](#moods)). Rewind
tiles only show under their Rewind filter, once, in the Rewind theme with a
"REWIND 25/26" badge.

---

## Home page visibility score

"Home page" here means the KPI view (`/kpi/`) with no filter chosen, its
home feed (`lib/homeFeed.ts`); the site's home is the [Spot page](#spot-page).
**Today the KPI view does not use it** (`home.mode: layout` since
2026-12-20): it shows the Millésime, the bluebird day and the avalanche
danger, then every other live tile in the order of `default` in
`config/layout.yaml`, grouped by category (Snow, Snow quality, Sky,
Comfort, Access, Safety), each on its first day-grain period not over. The
score still orders the mood pages (hidden for now) and comes back with
`home.mode: scored`, described below.

In `scored` mode the home page is not a fixed list: every live tile
and period of today and tomorrow competes, and the page shows the most
useful ones first. The score is computed in the browser
(`web/src/lib/homeFeed.ts`, pure and unit-tested in `homeFeed.test.ts`)
from the published payload, for the **chosen place** (massif or ski
area). It is **never shown** to visitors, on the front or on the back of a
tile: it only orders the page.

Settings: the `visibility` block of each live KPI in `config/kpis.yaml`
(priority and thresholds) and `home` in `config/layout.yaml` (pinned tiles,
relevance by time of day, reliability, order rules). Both are validated by
`bluebird validate`.

### Formula

```
visibility = priority × impact × relevance × reliability      (each 0..1)
```

| Factor | Meaning | Source |
|---|---|---|
| **priority** | What matters most to a skier (editorial weight) | `visibility.priority` (kpis.yaml) |
| **impact** | How significant the data is | top 3 of the place vs `floor` / `strong` |
| **relevance** | Whether it is the right moment | time of day, `home.relevance` (layout.yaml) |
| **reliability** | How much the data can be trusted | confidence, freshness, coverage, `home.reliability` |

A candidate is **hidden** when its measure does not reach its `floor` (not
significant), when its relevance is 0 (for example tomorrow before 17:00) or
when it has no value. Only the best period of each KPI is kept (an alert
period first, then the highest score).

### Impact: significant data

The **measure** is the mean of the `top` (3) best stations of the chosen
place, the same ones as the podium of the tile:

- KPIs shown as a **value** (cm, h, km/h, °C): the median value of the
  display `driver`;
- KPIs shown as a **percentage** or as **levels** (Oui / Possible / Non):
  the probability (Possible from 25 %, Oui from 60 %);
- KPIs shown on a **scale**: the level (avalanche danger 1 to 5);
- `measure: probability` forces the probability (full sun, whose hours
  depend on the length of the slot).

```
impact = (measure − floor) / (strong − floor), clamped to 0..1
```

Below `floor` the tile is not significant and hidden; from `strong` the
impact is full. When `strong` is below `floor`, lower is stronger (a colder
wind chill). Time slots (morning, midday…) can have their own `slots`
thresholds (snow: less falls in a slot than in a day). Example: snow with a
top 3 at 50 cm has impact 1; a bluebird day with a top 3 at 12 % is not
significant (but stays pinned, see below).

### Priorities and thresholds per KPI

| Rank | KPI | Tile | Priority | Measure | Floor | Strong | Alert |
|---|---|---|---|---|---|---|---|
| 0 | `millesime` | Millésime | 1.0 (pinned first) | rating /100 | 75 | 93 | — |
| 1 | `bluebird_day_chance` | Bluebird | 1.0 (pinned second) | probability | 25 % | 70 % | — |
| 2 | `powder_alert_chance` | Snow alert | 1.0 | cm over 36 h (median) | 20 cm | 50 cm | — |
| 3 | `snowfall_chance` | Snow | 1.0 | cm (median) | 5 cm (slots: 2 cm) | 30 cm (slots: 15 cm) | — |
| 4 | `onpiste_powder_chance` | On-piste powder | 0.95 | cm after grooming (median) | 5 cm | 20 cm | — |
| 5 | `offpiste_powder_chance` | Off-piste powder | 0.9 | probability | 30 % | 70 % | — |
| 6 | `avalanche_risk` | Avalanche danger | 0.9 | danger level 1–5 of the bulletin (scale) | 3 (considerable) | 4 (high) | ≥ 4 (high) |
| 7 | `lift_wind_chance` | Lifts in the wind | 0.85 | km/h, max wind (median) | 45 km/h | 70 km/h | ≥ 60 km/h |
| 8 | `chains_chance` | Chains needed | 0.85 | probability (levels) | 25 % (Possible) | 60 % (Oui) | ≥ 60 % (Oui) |
| 9 | `wind_slab_chance` | Wind-blown snow | 0.85 | probability (levels) | 25 % (Possible) | 60 % (Oui) | ≥ 60 % (Oui) |
| 10 | `sunny_slot_chance` | Full sun | 0.75 | probability | 50 % | 90 % | — |
| 11 | `whiteout_chance` | White day | 0.75 | probability | 40 % | 80 % | — |
| 12 | `spring_snow_chance` | Spring snow | 0.7 | probability | 40 % | 80 % | — |
| 13 | `hard_snow_chance` | Hard snow | 0.7 | probability (levels) | 25 % (Possible) | 60 % (Oui) | — |
| 14 | `wind_chill_chance` | Wind chill | 0.7 | °C felt (median), lower is stronger | −15 °C | −30 °C | ≤ −28 °C |
| 15 | `heavy_snow_chance` | Heavy snow | 0.6 | probability | 40 % | 80 % | — |
| 16 | `snow_depth_base` | Snow at the base | 0.6 | cm at the bottom of the slopes (median) | 30 cm | 100 cm | — |
| 17 | `easy_conditions_chance` | Easy conditions | 0.55 | probability | 50 % | 90 % | — |
| 18 | `mild_day_chance` | Mild day | 0.55 | probability | 50 % | 90 % | — |
| 19 | `snow_depth_summit` | Snow at the top | 0.55 | cm at the top of the slopes (median) | 60 cm | 180 cm | — |
| 20 | `sunset_chance` | Sunset | 0.5 | probability | 50 % | 90 % | — |
| 21 | `snowmaking_chance` | Snow cannons | 0.45 | cold hours (median) | 3 h | 8 h | — |
| 22 | `starry_night_chance` | Starry night | 0.4 | probability | 50 % | 90 % | — |

In `kpis.yaml` probabilities are written between 0 and 1 (`floor: 0.25`).
These are starting values, to be tuned with experience of the field.

### Relevance: the time of day

Times are local times of the massif on the **ski day clock** (06:00 to
06:00 the next morning, so 01:00 comes after 23:00). A list of steps gives
the factor of the last step reached, 0 before the first one.

| Candidate | Factor |
|---|---|
| Today, time slot in progress | 1.0 |
| Today, the next time slot | 0.9 |
| Today, later time slots | 0.7 |
| Today, whole day (`day`) | 1.0 from 06:00, 0.8 from 12:00, 0.6 from 14:00 |
| Today, `sunset` (sunset, starry night) | 0.6 from 06:00, 1.0 from 14:00, 0.4 from 20:00 |
| Today, `overnight` (snow cannons tonight) | 0.5 from 06:00, 0.75 from 14:00, 1.0 from 17:00 |
| Tomorrow, before 17:00 | 0 (hidden) |
| Tomorrow, whole-day periods | 0.8 from 17:00, 1.0 from 20:00 |
| Tomorrow, first time slot (morning) | the step above × 0.9 |
| Tomorrow, other time slots | the step above × 0.6 |
| Tomorrow, **alert of an Access KPI** (chains, lift wind), 12:00 → 17:00 | 0.7 (× the slot factor) |

The sunset step at 20:00 is a compromise: the period runs to 22:00 for the
starry night, while the sun sets around 17:20 in December and 21:00 at the
end of May.

### Reliability

```
reliability = mean confidence of the top 3 (high 1.0, medium 0.85, low 0.65)
              × 0.7 if the values are stale (from an earlier refresh)
              × 0.8 if fewer than 50 % of the place's stations have a value
```

### Order of the page

1. **Pinned** tiles (`home.pinned`), whatever their score, even when not
   significant: the Millésime (the rating of the day), then the bluebird
   day, the base of the site (today's, or tomorrow's once today's day is
   over). Their KPIs are not ranked again.
2. **Alerts**: a measure at or beyond the KPI's `alert` threshold, by score.
3. **The other tiles** by score. Among the first `diversity.first` (6)
   ranked tiles, at most `per_category` (2) of one category (the KPI's first
   filter: Snow, Snow quality, Sky, Comfort, Getting there, Safety); alerts
   count but are never pushed down.
4. At most **`limit` (50) tiles** in all, pinned included, so the page
   stays short.
5. When no tile is significant: the pinned tiles then `home.fallback` (snow,
   on-piste powder, white day). `mode: fixed` always shows pinned + fallback.
6. **Stability**: the ranking uses its own clock (`rankAt` in `App.svelte`),
   moved when new data arrives, when a period ends and when the tab comes
   back to the foreground, never every minute, so the page does not
   reshuffle under the visitor's eyes.

### Mood pages

The same score orders the pages of the [Moods](#moods) (`moodFeed`), with
three differences: **nothing is hidden** (tiles below their floor come last,
by KPI priority, then relevance), **nothing is pinned** (the bluebird day is
ranked like the others) and **no category rule**. Alerts still come first and
the time of day still counts; a `tomorrow_only` sub-mood (En route) keeps
tomorrow's periods alone, with a relevance of 1 at any hour (× the slot
factors). `limit` does not apply (a mood has fewer than 10 KPIs).

### Tuning

Change the `visibility` block of a KPI or `home` in `config/layout.yaml`,
then `uv run bluebird validate` and `npm test`. `bluebird validate` checks
that every enabled live KPI has a `visibility` block, that probability
thresholds are within 0..1, that a `value` measure has a `value` display,
that `floor` and `strong` differ (and `slots` go the same way), that steps
follow the ski day clock, that `early_alerts` starts before tomorrow's first
step, and that every day-grain period of a KPI has steps in
`relevance.today`. Keep the table above in sync.

---

## Testing and quality

| Area | Tooling | Run |
|---|---|---|
| Python format and lint | ruff | `uv run ruff format --check . && uv run ruff check .` |
| Python tests | pytest (no network: HTTP is mocked) | `uv run pytest` |
| Config | pydantic + cross-checks | `uv run bluebird validate` |
| Schema drift | generated vs committed | `uv run bluebird schemas --check`, `npm run gen:types && git diff --exit-code` |
| Types | svelte-check (TypeScript 6) | `npm run check` (0 errors, 0 warnings) |
| Frontend tests | Vitest | `npm test` |
| Workflows | actionlint | runs in CI |
| Dependency audit | pip-audit (PyPI advisories, from `uv.lock`), npm audit | runs in CI (job `audit`); locally `cd web && npm audit` |

The full definition of done, as one command block:

```bash
cd pipeline && uv run ruff format --check . && uv run ruff check . \
  && uv run bluebird validate && uv run bluebird schemas --check && uv run pytest
cd ../web && npm run gen:types && git diff --exit-code -- src/lib/generated \
  && npm run check && npm test && npm run build
```

UI changes are also checked on a 390 px wide viewport, in light and dark
mode, in French, English and Spanish.

Notable tests: KPI models on synthetic data with known answers (per period),
Open-Meteo key parsing on the real naming scheme, one grouped request per
source, rate-limit handling, ski-day and period boundaries (including summer
time), the gold fallback (stale values), the status builder, a full bronze →
diamond run, a simulated CI chain (`plan`, one gold job per KPI, `status` with
a missing report), the plugin naming convention, i18n key and placeholder
parity across the three languages, the logo copies (favicon, home-screen
icon), tile expansion and hiding of ended periods, and a check that every tile
type in the config has a component.

---

## CI/CD and deployment

### Branches

`main` is the only long-lived branch and the default branch. Work happens on
short-lived branches created from `main` and merged back through a pull request.

| Branch | Who writes | How | Protection (rulesets) |
|---|---|---|---|
| `main` | nobody directly | pull request, "CI result" must pass | no push, no force push, no deletion |
| `feat/…`, `fix/…`, `docs/…` | developers and agents | one branch per change, deleted after merge | none |
| `reference/refresh-…` | the *Refresh reference data* workflow | one branch per refresh, then a pull request | none |
| `rewind/<id>-…` | the *Build a Rewind* workflow | one branch per build, then a pull request | none |
| `dependabot/…` | Dependabot | one grouped pull request per ecosystem and week, or a security update | none |
| `gh-pages` | GitHub Actions only | built site + refreshed data | no push, no PR merge, no deletion; only the deploy key bypasses |

### Workflows

| Workflow | Trigger | Job |
|---|---|---|
| `ci.yml` | PR to `main`, push to `main` (after merge), manual | Python + web checks, dependency audit, actionlint; `CI result` is the required check |
| `deploy.yml` | push to `main` (= merged PR), manual | job `build`: build `web/` with `BASE_PATH=/<repository>/`, no credential; job `publish`: the built files only, pushed to `gh-pages` with the deploy key, `data/` kept |
| `refresh.yml` | 00:07, 06:07, 12:07 and 18:07 Paris time, 1 November – 31 May, manual | one pipeline per layer from `main` (below), publish gold + diamond + status to `gh-pages/data/` |
| `reference.yml` | manual, once a season | refresh `config/reference/` from reference sources, open a PR to `main` |
| `rewind.yml` | manual, the day after a season ends | build `config/rewind/<id>/` (input `rewind`, optional `no_fetch`), open a PR to `main` |
| `guard-gh-pages.yml` | PR opened against `gh-pages` | close it with an explanation |

`deploy.yml` and `refresh.yml` share a concurrency group, so they never push to
`gh-pages` at the same time. Both push with the `GH_PAGES_DEPLOY_KEY` deploy
key and fail early with a clear message if it is missing.

### Reporting a vulnerability

[SECURITY.md](SECURITY.md) asks for private reports through GitHub's
private vulnerability reporting (on, Security tab → *Report a
vulnerability*), never a public issue, and sets the scope (site, pipeline,
workflows; not the third-party services), the testing rules and the aimed
delays (acknowledgement in 7 days, assessment in 14). Reports arrive as
draft security advisories; fix them on a `fix/…` branch, then publish the
advisory once the fix is deployed.

### Dependency updates and audits

- **Dependabot alerts** are on (Settings → Code security): GitHub warns the
  owner when a locked dependency gets a known vulnerability.
- **Version updates** (`.github/dependabot.yml`): every Monday at 06:00
  Paris, one grouped pull request per ecosystem (npm in `web/`, uv in
  `pipeline/`, GitHub Actions of the workflows and of
  `.github/actions/setup-pipeline/`), prefix `chore(deps)`. A release must
  be 7 days old before it is proposed (`cooldown`), so a hijacked package is
  usually withdrawn before it reaches the site. These pull requests go
  through `CI result` like any other; nothing is merged automatically.
- **Audit job** (`audit` in `ci.yml`, part of `CI result`): `uv export
  --frozen` of `pipeline/uv.lock` checked by `pip-audit` (pinned version,
  hashes required), and `npm audit --audit-level=moderate` on
  `web/package-lock.json`. A new advisory fails CI even on an unrelated
  pull request: update the package first (`uv lock --upgrade-package <name>`,
  `npm audit fix`), in its own `fix/…` branch.
- **Self-hosted script.** GoatCounter's `count.js` is a copy in
  `web/public/vendor/goatcounter/` that Dependabot does not see: refresh it
  by hand with `web/scripts/update-goatcounter.sh` (see "Audience
  measurement").
- **Actions pinned by commit.** Every third-party action is written
  `owner/action@<40-character SHA> # vX.Y.Z`: a moved or hijacked tag
  cannot change what runs. Dependabot updates the SHA and the comment
  together. The actionlint download script and binary are pinned to a
  release too (`ci.yml`, bump both numbers together).
- **No credential next to third-party code.** Checkouts that never push set
  `persist-credentials: false`. The write deploy key only exists in jobs
  that push to `gh-pages` without installing anything (`publish` of
  `deploy.yml` and of `refresh.yml`); `reference.yml` and `rewind.yml`
  hand git the token (`gh auth setup-git`) only in their last step, after
  the pipeline has run.

### The refresh workflow

```mermaid
flowchart LR
    plan --> bronze["bronze<br/>(one per source)"] --> silver["silver<br/>(one per source)"] --> gold["gold<br/>(one per KPI)"] --> diamond["diamond<br/>(one per massif)"] --> status --> publish
```

| Job | One per | What it does |
|---|---|---|
| `plan` | — | Gate on Paris time and season, then `bluebird plan --json`: run id, sources, datasets, KPIs, massifs (the matrices). |
| `bronze` | source | `run --layer bronze --source S`: one grouped API request. |
| `silver` | source | Downloads its bronze artifact, `run --layer silver --source S`. |
| `gold` | KPI | Restores published data, downloads every silver dataset, `run --layer gold --kpi K`. |
| `diamond` | massif | Restores published data, downloads the gold files, `run --layer diamond --massif M`. |
| `status` | — | Always runs: `bluebird status` writes `status.json`, the manifest and the job summary. |
| `publish` | — | The only job with the deploy key: publishes gold, diamond and status in one commit. |

- **Schedule.** The season runs from 1 November to 31 May (Paris months 11 to
  5). GitHub cron is in UTC, so there is one cron line per Paris offset
  (`7 23,5,11,17 * 1-3,10-12 *` for UTC+1, `7 22,4,10,16 * 3-5 *` for UTC+2).
  The `plan` job compares `github.event.schedule` with the current offset of
  Europe/Paris and the local month: the other line and out-of-season runs stop
  there, without any API call.
- **Isolation.** Matrices use `fail-fast: false` and later jobs run with
  `if: always()`, so a failing source only affects the KPIs that need it,
  which fall back to their last valid values. Every job passes `--run-id` from
  `plan`, so they agree on the ski day and the visible periods.
- **Artifacts.** Files move between jobs as artifacts (`--export`): bronze,
  silver and reports are kept 7 days for debugging.
- **Setup.** `.github/actions/setup-pipeline` installs uv and the pipeline
  (without dev tools, `UV_NO_SYNC=1`) and sets `BLUEBIRD_DATA_DIR`.
- **Cost.** About ten short jobs per refresh (4–5 minutes wall time); free on
  a public repository.

### First-time GitHub setup

```bash
git remote add origin git@github.com:<you>/bluebird.git
git push -u origin main               # the first deploy run fails: no key yet, that's expected
scripts/setup-github.sh               # needs `gh auth login` with admin rights
```

The script is idempotent. It makes `main` the default branch (and deletes a
leftover `dev` branch if it is fully merged), creates the deploy key and
secret, creates or updates the two rulesets, allows workflows to open pull
requests, triggers the first site build, configures Pages to serve
`gh-pages`, and runs the data refresh workflow once. Options: `--rotate-key`,
`--no-runs`. Rulesets and Pages are free on public repositories; private
repositories need GitHub Pro or higher.

The avalanche bulletins need one more secret, added by hand (Settings →
Secrets and variables → Actions): `METEOFRANCE_BRA_API_KEY`, a key of type
API Key generated on the Météo-France API portal (page
DonneesPubliquesBRA), valid one year (31,536,000 s). Without it only the
avalanche source and its tile are down.

### Day-to-day

```bash
git switch main && git pull
git switch -c feat/my-change
# …work, commit…
git push -u origin feat/my-change
gh pr create --base main              # CI runs; merge when green
git switch main && git pull && git branch -d feat/my-change
```

Merging into `main` deploys the site.

> [!TIP]
> Scheduled workflows only run on the default branch and can start several
> minutes late. GitHub disables schedules in public repositories after 60
> days without activity: re-enable `Data refresh` in the Actions tab at the
> start of a season if needed.

> [!CAUTION]
> After a change of the diamond `schema_version` (3 since `confidence`
> became `reliability`, 2 since periods), the site
> deployed on merge cannot read the data published before: run the `Data
> refresh` workflow manually right after the merge (outside the season too).

---

## Data sources, limits and licences

| Source | Used for | Licence / terms |
|---|---|---|
| Open-Meteo Ensemble API (ECMWF IFS ENS 51 members, DWD ICON-EPS 40 members) | All KPI probabilities | CC BY 4.0; free API for non-commercial use |
| Open-Meteo Forecast API (Météo-France AROME/ARPEGE) | Deterministic drivers | CC BY 4.0; free API for non-commercial use |
| OpenStreetMap Overpass (reference, once a season) | Pistes and lifts per station, with geometry; Rewind domain and off-piste points | ODbL |
| Open-Meteo Historical Forecast API (Météo-France AROME HD 1.5 km, archived since late 2022) | Rewind season KPIs (season snowfall, longest snowfall; sunshine, cloud cover and weather code kept for future KPIs) | CC BY 4.0; free API for non-commercial use |
| Open-Meteo Historical Forecast API (Météo-France AROME: humidity, low cloud, radiation) | Rewind white days (`open_meteo_historical_light`, station and domain points) | CC BY 4.0; free API for non-commercial use |
| Open-Meteo Historical Forecast API (DWD ICON, `icon_seamless`, ~7 km over the Pyrenees) | Rewind snow depth on the ground (AROME has none in the archive): ideal snow cover days | CC BY 4.0; free API for non-commercial use |
| Météo-France API DonneesPubliquesBRA (avalanche bulletins, BRA XML) | Avalanche danger (`avalanche_risk`) and the starting depth of the snow on the ground (`snow_depth_base`, `snow_depth_summit`, from the same answer): one request per avalanche massif of the stations (10 in the Pyrenees) | Licence Ouverte Etalab 2.0, source "Météo-France"; free API key from the Météo-France portal |

- **Quota.** Open-Meteo weighs ensemble requests by member count and counts
  every location of a grouped request. The free tier allows roughly 600
  weighted calls per minute and 10,000 per day. Bluebird sends one grouped
  request per source and refresh (2 HTTP requests, 4 times a day); a full
  Pyrenees ensemble response (56 locations: 28 resorts × 2 bands, 8 days
  since the 7-day horizon, 91 members) is about 4 MB gzipped (1.5 MB at
  3 days). ICON's ensemble stops after about 7.5 days: the last hours of
  the seventh day only keep ECMWF's 51 members (fewer scenarios, a lower
  reliability). The diamond payload doubled with the horizon (demo:
  0.83 → 1.66 MB raw, 56 kB gzipped). Watch the daily quota when adding massifs or forecast days.
  Extractors wait out HTTP 429 and can split requests
  (`max_locations_per_request`). Request only the bands and days the KPIs need.
- **Long ranges.** Open-Meteo counts a request covering more than two weeks
  per location as several calls (a five-month season ≈ 11 calls per point). A
  Pyrenees Rewind (18 stations × up to 17 points) weighs about 3,400 calls: the
  season source spaces its requests (`min_interval_s: 20`), so a build takes
  10–15 minutes.
- **Forecasts, not measurements.** Rewind values come from archived
  *forecasts* of a model (AROME HD, 1.5 km): compare resorts with them, do not
  read them as official snow reports.
- **Avalanche bulletins.** Météo-France publishes one bulletin per massif
  every day around 16:00 local, from early November to late May, for the
  next day, with a trend for the day after. Dates in the XML are in UTC.
  The extractor reads the key from `METEOFRANCE_BRA_API_KEY` (GitHub
  secret, passed to the bronze job of this source only) and sends it in the
  `apikey` header; it is never stored. No bulletin (HTTP 404 or an empty
  body, out of season) is a normal state: the KPI is reported `ok` with no
  tile (`empty_ok` in `gold/base.py`). The field reference is Météo-France's
  "Descriptif technique des informations du bulletin avalanche"
  (data.gouv.fr); a real answer is kept in
  `pipeline/tests/silver/fixtures/meteofrance_bra_66.xml`. The same XML
  carries the observed snow depth (`ENNEIGEMENT`: 1500/2000/2500 m, north
  and south, snow limits, the last seven mornings), written by the same
  silver step as a second dataset, `snow_cover`.
- **Commercial use** requires an Open-Meteo API subscription.
- **Attribution** from `sources.yaml` is shown on each tile back (only the
  sources that feed its KPI: the avalanche tile cites Météo-France alone, the
  weather tiles the Open-Meteo ensemble, Snow also the AROME forecast) and on
  the "About" page (every enabled source).
- **Overpass** is slow and often returns 429/504; the extractor retries. It is
  a reference source: refreshed once a season, never daily.
- **Piste totals are approximate.** Pistes and lifts are selected within
  `radius_m` (4 km) of each station, so neighbouring resorts share some
  features (Peyragudes/Val Louron, Font-Romeu/Les Angles) and large domains
  are under-counted (Saint-Lary, Grand Tourmalet). Selecting by the OSM
  `landuse=winter_sports` area is the planned improvement; until then, do not
  display these totals as official figures.

---

## Troubleshooting

| Symptom | Cause and fix |
|---|---|
| `ModuleNotFoundError: bluebird_pipeline` | Virtualenv inside iCloud (hidden `.pth`). Set `UV_PROJECT_ENVIRONMENT` outside iCloud and `uv sync` again. |
| `Configuration error: … Extra inputs are not permitted` | Typo or unknown key in YAML. A comma inside an unquoted flow-mapping value (`{ fr: a, b }`) also splits it: quote the value. |
| `Configuration error: … Field required` on `es` | A label lacks one of the three languages: every `{fr, en, es}` object needs all of them. |
| `rate limited (HTTP 429), waiting 65s` | Normal with Open-Meteo bursts; the run continues. Many in a row: lower the request weight (bands, days, models). |
| `Météo-France refused the API key (HTTP 401)` | The avalanche bulletin key expired or is wrong: generate a new one (type API Key) on the Météo-France API portal, page DonneesPubliquesBRA, and update the GitHub secret `METEOFRANCE_BRA_API_KEY`. Only the avalanche tile is affected. |
| `METEOFRANCE_BRA_API_KEY is not set` | Locally: `export METEOFRANCE_BRA_API_KEY=…` before `bluebird run --source meteofrance_bra`. In CI: the secret is missing. |
| `Stale schemas` in CI | Run `uv run bluebird schemas` and `npm run gen:types`, commit both. |
| `svelte-check` complains about TypeScript 7 | The project pins TypeScript 6 until svelte-check supports TypeScript 7 alone. |
| Site shows "No forecast yet" | No `latest.json` on `gh-pages` yet: run the `Data refresh` workflow. |
| Site cannot load the forecasts after a merge | The published data has an older `schema_version`: run the `Data refresh` workflow manually. |
| Service status shows degraded items, or tiles show "data from 06:00" | A source, KPI or job failed during the last refresh. Open the run in the Actions tab: its summary lists every unit with the error message; bronze/silver artifacts help debugging. |
| Site shows an old date | The refreshes failed or the season is over (refreshes run 1 November – 31 May). Check the Actions tab. |
| Deploy fails with "GH_PAGES_DEPLOY_KEY is missing" | Run `scripts/setup-github.sh`. |
| `warning: config/reference/… is missing` | A new massif or reference source has no reference file yet: run `uv run bluebird reference --massif <id>` (or the *Refresh reference data* workflow). |
| *Refresh reference data* cannot open its pull request | Run `scripts/setup-github.sh` again: it allows workflows to create pull requests. |

More pitfalls already met, with their fixes, are listed in
[CONTEXT.md §8](CONTEXT.md#8-pitfalls-already-met).

---

## Roadmap

The state of every feature is kept in [docs/features/](docs/features/README.md),
one folder and one page per feature:
[current.md](docs/features/current.md) indexes the features in the code
(published, in test, in development), each page saying how it works from
config to screen with screenshots and a code map;
[future.md](docs/features/future.md) indexes the features to come
(specification, framing, idea), each page with its data, approach,
feasibility (🟢 🟡 🔴), dependencies, open questions and next step.
`pipeline/tests/test_feature_docs.py` checks the folders, the index rows and
their pills, and the pictures. Future KPIs are listed in PROJECT.md ("Future
indicators").

**Constraints.** No push notifications (no server: hosting stays on GitHub);
no tracking beyond the anonymous GoatCounter visit counter (see the Privacy
page); every new source declares its
attribution in `config/sources.yaml` and stays within its rate limits.

---

## Contributing

1. Outside contributions are accepted only after agreement: open an issue
   first. A contribution is licensed to the copyright holder as LICENSE §5
   says. Read [CONTEXT.md](CONTEXT.md) (architecture, invariants, pitfalls)
   before your first change; AI agents also follow [AGENTS.md](AGENTS.md).
2. Branch from `main` (`feat/<topic>`, `fix/<topic>`, `docs/<topic>`); never
   push to `main` or `gh-pages`.
3. Keep code, comments, docs and commit messages in **English**, and every
   user-facing string in **French, English and Spanish**.
4. Add or update tests with every behaviour change, and run the
   [definition of done](#testing-and-quality).
5. **Documentation is part of the change**: update this README (developers),
   [CONTEXT.md](CONTEXT.md) (AI agents) and [PROJECT.md](PROJECT.md) (site
   users) in the same pull request.
6. Open a pull request to `main`; it merges once `CI result` is green.

## License

**All rights reserved** (owner's choice, 2026-12-23): see [LICENSE](LICENSE).
The repository is public so that anyone can read how the site works, check
the maths and report problems, but it is not open source: copying,
modifying, hosting or republishing the code, the texts, the logo or the
design needs the written permission of the copyright holder, **oreLINK**
(the GitHub account; no civil name, like the legal notice). Allowed
without asking: reading, forking on GitHub (GitHub's Terms of Service),
running the code on your own computer to evaluate it or to report a
security issue (SECURITY.md), and quoting short extracts with the source.
Third-party parts keep their own licences, listed in LICENSE §4: photos
(`credits.yaml`), fonts (SIL OFL 1.1, their licence served under
`licenses/`, see "Fonts"), GoatCounter's `count.js` (ISC),
data and the values computed from them (`config/sources.yaml`), pistes and
lifts in `config/reference/` (ODbL), the Rewind archives (CC BY 4.0), npm
and uv packages. The packages say so too: `"license": "UNLICENSED"` in
`web/package.json`, `license = "LicenseRef-Proprietary"` and the classifier
`Private :: Do Not Upload` in `pipeline/pyproject.toml`. The legal notice
(`property` section of `config/pages.yaml`) states it on the site and links
the LICENSE file (`test_licence_is_all_rights_reserved_and_linked`).

**The name.** "Bluebird" is not a registered trademark of the project. The
trademark registers (INPI, EUIPO eSearch, TMview, WIPO Global Brand
Database) only answer in a browser, so no automated check was possible on
2026-12-23; searching them by hand for "bluebird" in classes 9, 38, 41 and
42 is left to the owner before any wider launch (other "Bluebird" marks
exist in skiing for clothing, goggles and a ski area, in classes 25, 9 and
41).
