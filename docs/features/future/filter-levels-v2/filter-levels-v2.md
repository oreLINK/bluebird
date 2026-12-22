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
4. **Day**; 5. **Time slot**.

A level with a single choice is applied on its own and skipped (built).

## How it would work

- Activity tags on KPIs; nordic and snowshoe sites (OSM
  `piste:type=nordic` / `hike`; only `downhill` is fetched today) as a new
  kind of station (🟡).
- A `category` level kind in `LEVEL_KINDS` (`lib/filterLevels.ts`) and
  `FilterLevel` (`config.py`).
- Piste difficulty is already in `domain_features`
  (`piste_km_by_difficulty`): KPIs sampled along the pistes of each
  difficulty, a `terrain` level kind, `MAX_FILTER_LEVELS` 4 → 5.

## Open questions

- The day moved to the day toggle (2026-12-22): a level again, or the
  toggle only.

## Next step

The category level first.
