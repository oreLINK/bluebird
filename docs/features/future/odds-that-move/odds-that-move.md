# Feature `odds-that-move` — Odds that move

> ![Framing](../../badges/framing.svg) &nbsp; Added **2026-11-06** · Feasibility 🟢 · [All future features](../../future.md)

An arrow ↑ / ↓ next to each value of the podium when the probability rose
or fell since the previous refresh, like moving odds in betting apps.

## At a glance

| | |
|---|---|
| State | framing: the need is clear, the approach is being chosen |
| Feasibility | 🟢: the previous refresh is already restored |
| Builds on | [Ranking tiles](../../current/ranking-tiles/ranking-tiles.md), [Data refresh](../../current/data-refresh/data-refresh.md) |
| Contract | a `schema_version` bump of the diamond payload |
| Next step | a branch when chosen |

## Why

Show whether a chance is rising or falling, the heart of a betting page.

## How it would work

1. The previous refresh of the same ski day is already restored by
   `scripts/ci/fetch-gh-pages-data.sh` (gold fallback).
2. `DisplayerMassifDaily` adds a `previous` probability (or a `delta`) per
   ranking entry in the diamond payload (`diamond/models.py`, schema bump,
   `bluebird schemas`, `npm run gen:types`).
3. The podium and the expanded ranking draw a small arrow when the change
   passes a threshold; screen readers read "en hausse".

## Open questions

- The smallest change worth an arrow (5 points?).

## Next step

A branch when chosen.
