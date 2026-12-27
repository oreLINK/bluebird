# Feature `filter-levels-v2` — Planned filter levels

> ![Framing](../../badges/framing.svg) &nbsp; Added **2026-10-07** · Feasibility 🟢/🟡 · [All future features](../../future.md)

Activity, category and terrain as [filter levels](../../current/filter-levels/filter-levels.md),
one at a time, at most five.

## At a glance

| | |
|---|---|
| State | framing: the need is clear, the approach is being chosen |
| Feasibility | 🟢 for category, 🟡 for nordic sites and terrain sampling |
| Builds on | [Filter levels](../../current/filter-levels/filter-levels.md), [Day toggle](../../current/day-toggle/day-toggle.md) |
| Next step | the category level first |

## Why

The weather is the same for every skier, but not for every terrain or
activity.

## What it would do

1. **Activity** (level 1): alpine skiing, snowshoeing, cross-country,
   village (non-skiers), next to the Rewind filter;
2. **Category** (level 2): the six categories, today the level-1 filters;
3. **Terrain**, for alpine skiing: easy pistes (green, blue), steeper
   pistes (red, black), off-piste; no skier level;
The day (date menu) and the time slot (the swipe of each tile) stay out of
the filter levels.

A level with a single choice is applied on its own and skipped (built).

## How it would work

- Activity tags on KPIs; nordic and snowshoe sites (OSM
  `piste:type=nordic` / `hike`; only `downhill` is fetched today) as a new
  kind of station (🟡).
- A `category` level kind in `LEVEL_KINDS` (`lib/filterLevels.ts`) and
  `FilterLevel` (`config.py`).
- Piste difficulty is already in `domain_features`
  (`piste_km_by_difficulty`): KPIs sampled along the pistes of each
  difficulty, a `terrain` level kind, `MAX_FILTER_LEVELS` 3 → 4.

## Open questions

- Time stays out of the filters: the day moved to the date menu
  (2026-12-22) and the time slot to the swipe of each tile (2026-12-27).

## Next step

The category level first.
