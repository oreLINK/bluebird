# Feature `kpi-view` — KPI view and its home feed

> ![Published](../../badges/published.svg) &nbsp; Added **2026-10-03** · [All current features](../../current.md)

The betting-style page of rankings: one tile per indicator of the place.
With no filter chosen it shows its **home feed**: the Millésime, the
bluebird day and the avalanche danger pinned first, then every other live
tile in the layout order, grouped by category.

## At a glance

| | |
|---|---|
| Where | `/kpi/` (tab KPI); the site's home until 2026-12-20 |
| Configuration | `home` of `config/layout.yaml` (`mode: layout`, `pinned`, `limit` 50), `default` (order) and `overrides` |
| Logic | `web/src/lib/homeFeed.ts` (`homeFeed`), `web/src/lib/filterLevels.ts`, `web/src/lib/periods.ts` |
| Header | the floating row: [place](../place-menu/place-menu.md), [day](../day-toggle/day-toggle.md), [filters](../filter-levels/filter-levels.md) |
| Tests | `web/src/lib/homeFeed.test.ts`, `filterLevels.test.ts` |

## What the visitor sees

| Home feed (fr, light) | Home feed (en, dark) |
|---|---|
| <img src="screenshots/kpi-home-light-fr.jpg" width="260" alt="KPI view: Pyrénées, Auj. Dem., Neige chips, then the Millésime tile and the Bluebird tile"> | <img src="screenshots/kpi-home-dark-en.jpg" width="260" alt="The same view in English, dark mode"> |

- The floating row of glass pills under the logo, always shown.
- Placeholders while the payload loads, shaped like each format.
- No date line above the live tiles.

## How it works

1. `homeFeed(resolved, payload, now, { config: layout.home, … })` returns
   the pinned instances, then (`mode: layout`) every other live tile of the
   layout on its first day-grain period not over, at most 50.
2. A chosen filter replaces the home feed by `filterState`.
3. The ranking clock (`rankAt`) moves only on new data, period ends and
   tab return, never every minute.
4. App's reactive clock removes a tile when its period ends
   (`boundaryDelay` caps the timer, CONTEXT.md §8).

## Rules to keep

- The Millésime, the bluebird day and the avalanche danger stay pinned
  first; at most `home.limit` tiles.
- Config defaults are repeated in `DEFAULTS` of `homeFeed.ts` (the site
  reads the raw YAML, CONTEXT.md §8).
- Rewind tiles never show on the home feed.

## History

| Date | Change |
|---|---|
| 2026-10-03 | Rankings page, the site's home |
| 2026-11-06 | Home ordered by the visibility score |
| 2026-12-20 | Moved to `/kpi/` (the Spot page became home, PR #32); `home.mode: layout` |

## Limits and next

- The scored order is kept but not used
  ([Visibility score](../visibility-score/visibility-score.md), in test).

## Code map

| Part | File |
|---|---|
| Feed | `web/src/lib/homeFeed.ts` (`homeFeed`, `DEFAULTS`) |
| Filters and decks | `web/src/lib/filterLevels.ts`, `web/src/lib/periods.ts` (`stackTiles`, `nextBoundary`, `boundaryDelay`) |
| View | `web/src/App.svelte`, `web/src/tiles/registry.ts`, `tiles/parts/TileSkeleton.svelte` |
| Config | `config/layout.yaml` (`home`, `default`, `overrides`), `config.py` (`HomePage`) |
| Docs | README.md "Tiles on the site", "Home page visibility score"; PROJECT.md "How the home page is chosen" |
