# Feature `filter-levels` — Filter levels

> ![Published](../../badges/published.svg) &nbsp; Added **2026-10-07** · PR #6 · [All current features](../../current.md)

Filter chips in levels, like a music app: tap a category (Neige, Glisse,
Ciel, Confort, Accès, Sécurité), then a sub-category. A chosen chip fills,
shows a × and hides its siblings; a second tap goes back. Time is not a
filter: the date menu chooses the day and each tile swipes through its
time slots.

## At a glance

| | |
|---|---|
| Where | KPI view, floating row after the place pill and the date menu; station and ski area pages, after the date menu, narrowing the solo tiles (`lib/stationFilter.ts`) |
| Configuration | `config/filters.yaml` (chips, `levels`, `subcategories`, `enabled`); `filters: [id]` on KPIs in `config/kpis.yaml` |
| Logic | `web/src/lib/filterLevels.ts` (pure, tested) |
| Component | `web/src/components/ChipBar.svelte` (`floating`) |
| Stored on the device | `filter` (the whole path, up to 3 levels) |
| Tests | `web/src/lib/filterLevels.test.ts` |

## What the visitor sees

| "Neige" chosen (fr, dark) | "Glisse › Poudreuse" (es, light) |
|---|---|
| <img src="screenshots/filters-dark-fr.jpg" width="260" alt="KPI view with the Neige chip chosen and its sub-categories Chutes, Canons, Au sol; no time chips"> | <img src="screenshots/filters-subcategory-light-es.jpg" width="260" alt="KPI view in Spanish with Calidad de nieve and Nieve polvo chosen, the last level: the powder tiles"> |

- Level 1: the categories, each with an icon.
- Then the sub-categories (skipped when there is only one): the last level.
- Every tile opens on the whole day (or tonight) of the day chosen in the
  [date menu](../day-toggle/day-toggle.md); its time slots (Matin… Nuit)
  are a swipe away on the tile itself.
- With nothing chosen: the [KPI view's home feed](../kpi-view/kpi-view.md).

## How it works

```mermaid
flowchart LR
  F["filters.yaml"] --> S["filterState(path, …, day)"]
  K["kpis.yaml filters"] --> S
  S --> C["chips of each level"]
  S --> I["tile instances<br>day-grain only"]
  I --> D["stackTiles → decks"]
```

1. `nextPath`: a tap chooses; a tap on a chosen chip removes it and the
   levels after it.
2. `LEVEL_KINDS` gives the options and match of each level kind
   (`subcategory`; the Mood filter's two levels are `moodState`).
3. `filterState` returns the chips, the day-grain instances and the
   `decks` (`stackTiles`, by the clock unless a later day is chosen).
4. `readFilterPath` / `writeFilterPath` keep the path (`/`-joined).

## Rules to keep

- Every KPI of a filter is in exactly one sub-category (validated).
- At most 3 levels with the topic (`MAX_FILTER_LEVELS`).
- Time is never a filter level: the date menu and the swipe of the tiles.
- Every live KPI needs a day-grain period (the grain rule, invariant 21).
- `enabled: false` hides a filter; its tiles still take its theme
  (`allFilters`).

## History

| Date | Change |
|---|---|
| 2026-10-07 | Filters in levels (PR #6) |
| 2026-11-06 | The Mood filter with its own levels ([in test](../moods/moods.md)) |
| 2026-12-19 | Rewind and Mood hidden |
| 2026-12-22 | The day level replaced by the day toggle |
| 2026-12-27 | The same chips on the station and ski area pages, narrowing the solo tiles ([Station page](../station-page/station-page.md)) |
| 2026-12-27 | The time slot level removed: the date menu chooses the day, the tiles swipe through the slots (period `chip` renamed `name`, `MAX_FILTER_LEVELS` 3) |

## Limits and next

- [Planned filter levels](../../future/filter-levels-v2/filter-levels-v2.md):
  activity, category, terrain.

## Code map

| Part | File |
|---|---|
| Config | `config/filters.yaml`, `config.py` (`FilterLevel`, `MAX_FILTER_LEVELS`) |
| Logic | `web/src/lib/filterLevels.ts` (`filterState`, `LEVEL_KINDS`, `isDayGrain`, `nextPath`, `readFilterPath`, `writeFilterPath`) |
| Chips | `web/src/components/ChipBar.svelte` |
| Docs | README.md "Navigation: places and filters", "Add a filter"; PROJECT.md "Filters" |
