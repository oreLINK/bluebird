# Feature `filter-levels` — Filter levels

> ![Published](../../badges/published.svg) &nbsp; Added **2026-10-07** · PR #6 · [All current features](../../current.md)

Filter chips in levels, like a music app: tap a category (Neige, Glisse,
Ciel, Confort, Accès, Sécurité), then a sub-category, then a time slot of
the chosen day. A chosen chip fills, shows a × and hides its siblings; a
second tap goes back.

## At a glance

| | |
|---|---|
| Where | KPI view, floating row after the place pill and the day toggle |
| Configuration | `config/filters.yaml` (chips, `levels`, `subcategories`, `enabled`); `filters: [id]` on KPIs in `config/kpis.yaml`; slot chips from `config/periods.yaml` |
| Logic | `web/src/lib/filterLevels.ts` (pure, tested) |
| Component | `web/src/components/ChipBar.svelte` (`floating`) |
| Stored on the device | `filter` (the whole path, up to 4 levels) |
| Tests | `web/src/lib/filterLevels.test.ts` |

## What the visitor sees

| "Neige" chosen (fr, dark) |
|---|
| <img src="screenshots/filters-dark-fr.jpg" width="260" alt="KPI view with the Neige chip chosen: Chutes de neige and Alerte neige tiles"> |

- Level 1: the categories, each with an icon.
- Then the sub-categories (skipped when there is only one), then the slots
  (Matin… Nuit) of the day chosen with the day toggle.
- Above the slot level only day-grain tiles are shown; time-slot tiles only
  once a slot is chosen.
- With nothing chosen: the [KPI view's home feed](../kpi-view/kpi-view.md).

## How it works

```mermaid
flowchart LR
  F["filters.yaml"] --> S["filterState(path, …, day)"]
  K["kpis.yaml filters"] --> S
  S --> C["chips of each level"]
  S --> I["tile instances<br>isDayGrain until a slot"]
  I --> D["stackTiles → decks"]
```

1. `nextPath`: a tap chooses; a tap on a chosen chip removes it and the
   levels after it.
2. `LEVEL_KINDS` gives the options and match of each level kind
   (`subcategory`, `day`, `slot`).
3. `filterState` returns the chips, the instances and the `decks`
   (`stackTiles`, `exact` once a slot is chosen).
4. `readFilterPath` / `writeFilterPath` keep the path (`/`-joined).

## Rules to keep

- Every KPI of a filter is in exactly one sub-category (validated).
- At most 4 levels (`MAX_FILTER_LEVELS`).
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
