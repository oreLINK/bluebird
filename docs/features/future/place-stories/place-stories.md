# Feature `place-stories` — Place stories

> ![Framing](../../badges/framing.svg) &nbsp; Added **2026-11-05** · Feasibility 🟢 · [All future features](../../future.md)

Full-screen stories for the chosen place: one screen per highlight of the
day (snow tonight, bluebird day tomorrow, the windiest lifts…) with the
leading resort, its value and the next two; a progress bar, tap or swipe to
the next one.

## At a glance

| | |
|---|---|
| State | framing: the need is clear, the approach is being chosen |
| Feasibility | 🟢: existing payloads |
| Builds on | `viewFor(…, only)`, the [visibility score](../../current/visibility-score/visibility-score.md) |
| Next step | a mockup |

## Why

A quick summary of the day, the way social apps show stories.

## How it would work

1. Highlights picked by the visibility score (`lib/homeFeed.ts`), one per
   KPI, the significant ones only.
2. The payload narrowed to the place with `viewFor(…, only)` (invariant 24).
3. A full-window component in the spirit of `AppSheet.svelte`, an address
   of its own (invariant 11), still with reduced motion.

## Open questions

- Where it is opened from (Spot page, KPI view).

## Next step

A mockup.
