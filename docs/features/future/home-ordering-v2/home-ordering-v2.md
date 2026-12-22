# Feature `home-ordering-v2` — Home page ordering v2: popularity and novelty

> ![Framing](../../badges/framing.svg) &nbsp; Added **2026-10-04** · Feasibility 🟢 · [All future features](../../future.md)

A **popularity** factor and **novelty** in the
[visibility score](../../current/visibility-score/visibility-score.md), and a
review of the thresholds against what really happened. The score stays
invisible.

## At a glance

| | |
|---|---|
| State | framing: the need is clear, the approach is being chosen |
| Feasibility | 🟢 |
| Builds on | [Visibility score](../../current/visibility-score/visibility-score.md) (in test) |
| Depends on | the home page back in `scored` mode; [Yesterday's verdict](../yesterdays-verdict/yesterdays-verdict.md) for novelty |
| Next step | decide on the home mode |

## Why

The visibility score knows the data and the clock, not the visitor.

## How it would work

- **Popularity**: an editorial weight per tile and/or local preferences of
  the device (tiles opened, in `localStorage`, never sent; a new key in
  `PREF_KEYS` and the privacy page).
- **Novelty**: the change since yesterday, from the history.
- **Review**: the `floor` / `strong` thresholds checked against what
  happened.

All in `lib/homeFeed.ts`; never shown on a tile (invariant 26).

## Open questions

- Whether the home page goes back to `scored`.

## Next step

Decide on the home mode.
