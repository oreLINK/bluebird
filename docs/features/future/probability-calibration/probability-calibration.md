# Feature `probability-calibration` — Probability calibration

> ![Framing](../../badges/framing.svg) &nbsp; Added **2026-10-04** · Feasibility 🟢/🟡 · [All future features](../../future.md)

"Our success rate" (Brier score, reliability diagram), and probabilities
corrected over time.

## At a glance

| | |
|---|---|
| State | framing: the need is clear, the approach is being chosen |
| Feasibility | 🟢 once the history exists |
| Depends on | [Yesterday's verdict](../yesterdays-verdict/yesterdays-verdict.md) (a season of history) |
| Next step | after the history exists |

## Why

A 70 % should come true seven times in ten.

## How it would work

1. The history of [Yesterday's verdict](../yesterdays-verdict/yesterdays-verdict.md)
   (forecast and observed outcome per period) over a season.
2. A Brier score and a reliability diagram per KPI.
3. A correction (isotonic or per band) applied in gold, its version bumped.

## Open questions

- Shown to visitors or used internally first.

## Next step

After the history exists.
