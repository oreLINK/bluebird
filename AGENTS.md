# AGENTS.md — rules for AI coding agents

These rules apply to **every prompt** in this repository, for any agent
(Claude Code, Codex, others). They are mandatory, not suggestions.

- **This file** says *what you must always do*.
- [CONTEXT.md](CONTEXT.md) says *how the project works*: architecture, file
  map, invariants, recipes and pitfalls. Read it before your first change in
  a session.

If a rule here conflicts with a request from the user, follow the user and
say which rule you departed from. If the user changes a rule durably, update
this file in the same task.

---

## 1. Documentation is part of every change

After **any** change to the project (code, configuration, workflows, scripts,
dependencies, data layout), update the documentation **in the same task**,
before you report the work as done.

| File | Audience | Update it when the change affects… |
|---|---|---|
| [README.md](README.md) | Developers | setup, commands, architecture, configuration, data layers or storage, extension guides, CI/CD, troubleshooting, **the list of tiles** ("Tiles on the site") |
| [CONTEXT.md](CONTEXT.md) | AI agents | file map, invariants, recipes, commands, pitfalls met, roadmap context |
| [PROJECT.md](PROJECT.md) | Site users | what users see or can do, how numbers are computed, data sources, schedule, features (now and next), limits, **the list of KPIs** ("Available indicators") |
| [TILES.md](TILES.md) | Developers, AI agents | anything about tiles: an axis (`scope`, `format`, `visual`, kind), a value, a format component, an option, a corner badge, the tile design (§9: palette, type scale, sizes, glass recipes; a new axis, value or format follows it), a tile added, removed or changed in `config/tiles.yaml` (its inventory is checked by `web/src/lib/tilesDoc.test.ts`); regenerate its pictures with `node docs/tiles/render.mjs` when the look of a tile changes |
| `docs/kpi/current/<kpi_id>/<kpi_id>.md`, `docs/kpi/future/<kpi_id>/<kpi_id>.md`, their indexes `docs/kpi/current.md` and `future.md` | Developers, AI agents | anything about that KPI, from its source to its tile: source, request, parsing, maths, periods, display, tile, back, home page, visuals in `docs/kpi/current/<kpi_id>/screenshots/` (the tile formats able to show it, by size, a format that cannot in grey and struck through; front and back) (one folder per KPI of `config/kpis.yaml` in `current/`, its row and state pill in `current.md`: published, or in test while its tiles are hidden); a future indicator (PROJECT.md "Future indicators") has its page in `future/` and its row in `future.md` (specification, framing, idea), and its folder moves to `current/` when it is built; templates in `docs/kpi/README.md`; checked by `pipeline/tests/test_kpi_docs.py` |
| `docs/features/current/<feature-id>/<feature-id>.md`, `docs/features/future/<feature-id>/<feature-id>.md`, their indexes `current.md` and `future.md` | Developers, AI agents, the owner | anything about a feature (the reference for its **state** and how it works): one folder per feature, `current/` for the features in the code (published first, then in test: on `main` but hidden or turned off, then in development: a branch open), with its screenshots in `screenshots/`; `future/` for the features to come (specification first, then framing, then idea). The page follows the template of `docs/features/README.md`; a feature built, changed, shipped, hidden, dropped or studied further changes its page, its row and pill in the index in the same task (its folder moves from `future/` to `current/` when its branch starts); indicators stay in `docs/kpi/`; checked by `pipeline/tests/test_feature_docs.py` |
| [SECURITY.md](SECURITY.md) | Security reporters | how to report a vulnerability, the scope (a new third-party service or a new kind of code), the measures listed under "What is already in place" (CSP, dependency audit, pinned actions, credentials) |
| AGENTS.md | AI agents | the rules themselves |

- Check all four documents each time, the KPI page in `docs/kpi/current/` of
  every KPI the change touches, and the page of every feature it
  touches in `docs/features/`. Most changes touch README and
  CONTEXT; PROJECT changes whenever user-visible behaviour, data sources or
  the roadmap change; TILES.md changes with every tile-related change.
- Keep the documents true: remove or rewrite statements your change made
  wrong. Never leave a known inaccuracy.
- Write each document for its audience. PROJECT.md uses no code names; README
  and CONTEXT name files and commands.
- When you hit a new pitfall (a non-obvious failure and its fix), add it to
  CONTEXT.md §8.
- In your final reply, list which documents you updated, or say explicitly
  why none needed a change.

## 2. Languages

- **English** for code, comments, docstrings, documentation files, commit
  messages, pull request texts and log messages.
- **French** for replies to the user in the conversation.
- User-facing site text exists in **French, English and Spanish**: UI
  strings in `web/src/lib/i18n/fr.json`, `en.json` and `es.json` (same keys
  and placeholders), content labels as `{fr, en, es}` objects in `config/`.
  Never add a string without all three languages.
- **Vocabulary: "Tile".** Say *Tile* (tile, tiles) in code, configuration,
  documentation and commit messages. The French word *tuile* only appears
  in the French texts shown on the site (`fr` labels, `fr.json`).

## 3. Git and GitHub

- `main` is the only long-lived branch. Work on a short-lived branch created
  from `main` (`feat/<topic>`, `fix/<topic>`, `docs/<topic>`), deleted after
  merge. There is no `dev` branch.
- Never push to `main` or `gh-pages`, never force-push, never open a pull
  request against `gh-pages`.
- `main` changes only through a pull request with CI green.
- Dependabot opens `dependabot/…` branches and pull requests
  (`.github/dependabot.yml`); never merge them yourself, the owner does.
- In workflows, pin every third-party action to its full commit SHA with
  the version as a comment (`actions/checkout@<sha> # v5.1.0`), set
  `persist-credentials: false` on checkouts that do not push, and never give
  a secret or a write token to a step that installs or runs third-party
  packages.
- Commit, push, open pull requests, change GitHub settings or run
  `scripts/setup-github.sh` **only when the user asks**.
- Never commit `/data`, virtualenvs, `node_modules`, `web/dist`, secrets or
  tokens.

## 4. Architecture rules

- **Medallion layers.** Code goes in the layer it belongs to:
  `bronze/` (`Extractor*`, raw data only), `silver/` (`Transformer*`, clean and
  typed), `gold/` (`Aggregator*`, KPIs), `diamond/` (`Displayer*`, site JSON).
  File `{prefix}_{name}.py` holds class `{Prefix}{Name}`, registered with its
  decorator.
- **Configuration first.** Massifs, stations, KPIs, labels, tiles, layout and
  sources live in `config/`. Never hard-code them in Python or Svelte.
- **Four kinds of data.** Hand-written facts in `config/*.yaml`; slow-changing
  fetched facts as reference data in `config/reference/` (refreshed with
  `bluebird reference`, never by the daily run); weather as daily data;
  archives of closed seasons for the Rewinds in `config/rewind/` (built once
  with `bluebird rewind` after the season, never by the daily run). Live and
  season KPIs never mix (`kind` in `config/kpis.yaml`).
- **One contract.** After changing `config.py` models or `diamond/models.py`,
  run `uv run bluebird schemas` and `npm run gen:types`, and bump
  `schema_version` for breaking diamond changes.
- **Generated files** (`config/schemas/`, `web/src/lib/generated/`,
  `config/reference/`, `config/rewind/`, `web/public/data/diamond/`,
  `docs/tiles/*.svg`) are regenerated by their command, never edited by hand.
- **Hosting and storage stay on GitHub.** Adding an external service, API key
  or paid dependency needs the user's approval first.
- **Content-Security-Policy.** The built site only runs its own scripts and
  talks to its own files and the GoatCounter endpoint
  (`web/src/lib/csp.ts`, CONTEXT.md invariant 28). A new origin is added
  there with the owner's approval, never by loosening `script-src`.
- **Respect data sources.** Keep requests within rate limits, declare every
  source's `attribution` in `config/sources.yaml`, and never fetch live data
  under a past date.

## 5. Quality bar

- Add or update tests with every behaviour change (pytest for the pipeline,
  Vitest for the site).
- A task is done only when the checks of CONTEXT.md §9 pass:
  ruff format and lint, `bluebird validate`, `bluebird schemas --check`,
  pytest, `npm run gen:types` with no diff, `npm run check` with
  0 errors and 0 warnings, `npm test`, `npm run build`, and actionlint for
  workflow changes. CI also audits the locked dependencies (`audit` job of
  `ci.yml`): a known vulnerability is fixed by updating the package.
- UI changes are checked on a 390 px wide viewport, in light and dark mode,
  in French, English and Spanish.
- Report failures honestly: if a check fails or was skipped, say so.

## 6. End-of-task checklist

Before your final reply, confirm each line:

- [ ] README.md, CONTEXT.md, PROJECT.md and TILES.md reviewed and updated where needed.
- [ ] The page and the state of every feature touched are right in `docs/features/`.
- [ ] New pitfalls added to CONTEXT.md §8.
- [ ] Tests added or updated; all checks of CONTEXT.md §9 pass.
- [ ] Generated files regenerated, not hand-edited.
- [ ] Every new string exists in French, English and Spanish.
- [ ] Nothing committed or pushed unless the user asked.
- [ ] Final reply, in French, says what changed, which documents were
      updated, and what is left to do.
