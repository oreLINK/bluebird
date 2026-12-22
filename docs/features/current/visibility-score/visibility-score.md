# Feature `visibility-score` — Visibility score ordering

> ![In test](../../badges/in-test.svg) &nbsp; Added **2026-11-06** · not selected since 2026-12-20 · [All current features](../../current.md)

An invisible score that decides which tiles matter most right now:
**priority × impact × relevance × reliability**. It ranked the KPI view's
home feed until 2026-12-20 (`home.mode: scored`); it still orders the mood
pages.

## At a glance

| | |
|---|---|
| State | built and tested; **not selected**: `home.mode: layout` in `config/layout.yaml` |
| Configuration | `visibility` of every live KPI (`priority`, `floor`, `strong`, `alert`, `slots`), `home` of `config/layout.yaml` (relevance steps, reliability, diversity, limit) |
| Logic | `web/src/lib/homeFeed.ts` (`visibilityOf`, `impactOf`, `relevanceOf`, `reliabilityOf`, `skiClock`) |
| Tests | `web/src/lib/homeFeed.test.ts`; `bluebird validate` checks the blocks |

## How it works

| Factor | What it measures |
|---|---|
| Priority | an editorial weight per KPI (`visibility.priority`) |
| Impact | the mean of the place's top values against `floor` and `strong` |
| Relevance | the time of the ski day: current, next or later slot; today and tomorrow steps; early alerts |
| Reliability | the reliability of the values |

In `scored` mode: alerts first, then the others by score, one per KPI,
diversity among the first ones, at most `home.limit`; a fallback when
nothing is significant.

## How to bring it back

1. Set `home.mode: scored` in `config/layout.yaml`.
2. Review the thresholds of each KPI's `visibility` (README.md "Home page
   visibility score").
3. Move this feature to "Published" in [current.md](../../current.md).

## Rules to keep

- Never shown on a tile, front or back (invariant 26).
- The ranking clock moves only on new data, period ends and tab return.
- Checks run whenever `relevance` is set, whatever the mode (CONTEXT.md
  §8).

## Limits and next

- [Home page ordering v2](../../future/home-ordering-v2/home-ordering-v2.md):
  popularity and novelty.

## Code map

| Part | File |
|---|---|
| Score | `web/src/lib/homeFeed.ts` |
| Config | `config/kpis.yaml` (`visibility`), `config/layout.yaml` (`home`), `config.py` (`HomePage`, `_home_errors`) |
| Docs | README.md "Home page visibility score", PROJECT.md "How the home page is chosen" |
