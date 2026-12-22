# Feature `yesterdays-verdict` — Yesterday's verdict

> ![Framing](../../badges/framing.svg) &nbsp; Added **2026-11-06** · Feasibility 🟡 · [All future features](../../future.md)

"On annonçait 12 cm, il en est tombé 9": the forecast against what
happened, per resort and KPI.

## At a glance

| | |
|---|---|
| State | framing: the need is clear, the approach is being chosen |
| Feasibility | 🟡: an observation source to choose |
| Unlocks | [Probability calibration](../probability-calibration/probability-calibration.md), [Home ordering v2](../home-ordering-v2/home-ordering-v2.md) (novelty) |
| Next step | design the history files |

## Why

Showing what was forecast against what happened builds trust, and it is the
base of calibration.

## How it would work

```mermaid
flowchart LR
  R["each refresh<br>probability + median per period"] --> H["history per season<br>append-only, gh-pages"]
  O["observations<br>Météo-France open data"] --> H
  H --> V["yesterday's verdict<br>on the station page"]
  H --> C["calibration"]
```

1. Keep a **day-to-day history per station per KPI**: for each period, the
   probability and median value of each refresh, written once the period is
   over.
2. Add the observed outcome: Météo-France open data (snow stations,
   nivôses) or a reanalysis.
3. Compact per-season files on `gh-pages`, append-only, never rewritten.

## Open questions

- Which observation per KPI (snowfall is measurable, a bluebird day less so).
- File layout and size.

## Next step

Design the history files.
