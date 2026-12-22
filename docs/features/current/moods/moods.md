# Feature `moods` — Moods

> ![In test](../../badges/in-test.svg) &nbsp; Added **2026-11-06** · hidden since 2026-12-19 · [All current features](../../current.md)

The wish of the day as a filter: **Sur place** (Freerider, Carveur, Dolce
vita, Chasse-neige, Piou-Piou) and **En route** (Je monte demain, Je
redescends demain). A mood page shows all the indicators of that mood,
ordered by the visibility score. The only chip in moving colours.

## At a glance

| | |
|---|---|
| State | built and kept working; **hidden**: `enabled: false` on the Mood filter in `config/filters.yaml` |
| Where (when shown) | KPI view, the Mood chip between Rewind and Neige |
| Configuration | `moods` of the `mood` filter (`levels: [mood_group, mood]`): sub-moods with `tomorrow_only`, moods with `kpis` |
| Logic | `moodState` of `web/src/lib/filterLevels.ts`, `moodFeed` of `web/src/lib/homeFeed.ts` |
| Tests | `web/src/lib/filterLevels.test.ts`, `homeFeed.test.ts` |

## How it works

1. Two levels of its own: the sub-mood, then the mood (with icons).
2. `moodFeed(…, { kpis, tomorrowOnly })` shows every KPI of the mood once,
   on its best period: alerts, the significant ones by score, then the
   others by priority; no pin, no diversity rule, nothing hidden.
3. `tomorrow_only` (En route) keeps tomorrow at any hour.
4. The chip text and border move through colours (`theme: mood`), still
   with reduced motion.

## How to bring it back

1. Set `enabled: true` on the Mood filter in `config/filters.yaml`.
2. Check the mood pages at 390 px in the three languages.
3. Move this feature to "Published" in [current.md](../../current.md).

## Rules to keep

- A mood page never hides a KPI and pins nothing (invariant 26).
- The visibility score stays invisible
  ([Visibility score](../visibility-score/visibility-score.md)).

## Limits and next

- [More moods](../../future/more-moods/more-moods.md): Côté village, Je
  monte ce week-end, mood-specific thresholds.

## Code map

| Part | File |
|---|---|
| Config | `config/filters.yaml` (`mood`, `moods`), `config.py` |
| Logic | `web/src/lib/filterLevels.ts` (`moodState`), `web/src/lib/homeFeed.ts` (`moodFeed`) |
| Chips | `web/src/components/ChipBar.svelte` |
| Docs | README.md "Moods", PROJECT.md "Moods" |
