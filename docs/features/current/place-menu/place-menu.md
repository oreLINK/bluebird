# Feature `place-menu` — Place menu

> ![Published](../../badges/published.svg) &nbsp; Added **2026-10-07** · PR #8 · [All current features](../../current.md)

The first pill of the KPI view's floating row names the place shown, a
massif. A tap opens a glass menu of the massifs, grouped by continent when
there are two or more, each with the flags of its resorts' countries and
its number of resorts.

## At a glance

| | |
|---|---|
| Where | KPI view, first pill of the floating row |
| Components | `PickerPlace.svelte` on `AppMenu.svelte` (a native popover) |
| Logic | `web/src/lib/geoLevels.ts` (`placeGroups`, `massifCountries`, `readGeoMassif`, `flagOf`), pure and tested |
| Configuration | `massifs.yaml` (`continents`), stations files |
| Stored on the device | `geo` (the massif) |
| Tests | `web/src/lib/geoLevels.test.ts` |

## What the visitor sees

| The menu open (fr, dark) | The same in Spanish (light) |
|---|---|
| <img src="screenshots/place-menu-dark-fr.jpg" width="260" alt="Glass menu under the Pyrénées pill: Choisir un massif, Pyrénées with the French flag, 28 stations, checked, D'autres massifs arriveront bientôt"> | <img src="screenshots/place-menu-light-es.jpg" width="260" alt="The place menu in Spanish: Pirineos with the French flag, 28 estaciones"> |

- The menu grows out of the pill (a spring, a fade with reduced motion);
  one tap chooses and closes; a tap outside, Escape, a scroll or a resize
  close it.
- After each massif's name, the flags of the countries of its resorts,
  the country with the most resorts first (France alone today; France,
  Spain and Andorra once Spanish and Andorran resorts join the Pyrenees).
  Each flag is named for screen readers.
- "D'autres massifs arriveront bientôt" while there is one massif.

## How it works

1. `placeGroups(massifs, siteStations, continents, chosen)` groups the
   massifs by continent (no heading below two continents), counts their
   resorts, marks the chosen one, and lists their countries
   (`massifCountries`: each resort's `country`, FR by default, and the
   other `countries` of a cross-border area, by number of resorts then
   order of the stations file), drawn by `FlagCountry` in the `badges`
   snippet of `AppMenuOption`.
2. A choice calls App's `choosePlace`, which loads that massif's payload
   and stores the pref `geo`.
3. `readGeoMassif` keeps the massif of a former path
   (`pyrenees/grand-tourmalet`) and reads the older `massif` pref.

## Rules to keep

- The place stops at the massif (since 2026-12-21); ski areas stay in the
  rankings and on their pages.
- Places restrict views, never data (invariant 24).
- The menu positions from `offsetWidth` / `offsetHeight` (CONTEXT.md §8).

## History

| Date | Change |
|---|---|
| 2026-10-07 | Places in levels: massif, then ski area (PR #8) |
| 2026-12-21 | One glass menu of massifs; no ski area or zone level (PR #36) |
| 2026-12-27 | The flags of each massif's countries after its name (branch `feat/weekend-periods`) |

## Limits and next

- One massif today →
  [Alps and cross-border resorts](../../future/alps-and-cross-border/alps-and-cross-border.md).
- [Around me on the KPI page](../../future/around-me-kpi/around-me-kpi.md).

## Code map

| Part | File |
|---|---|
| Pill and menu | `web/src/components/PickerPlace.svelte`, `AppMenu.svelte`, `AppMenuOption.svelte` |
| Logic | `web/src/lib/geoLevels.ts` |
| Host | `web/src/components/AppHeader.svelte`, `App.svelte` (`choosePlace`) |
| Docs | README.md "Navigation: places and filters", PROJECT.md "Places" |
