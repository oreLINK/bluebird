# Feature `avalanche-archive` — Avalanche bulletin archive for the Rewinds

> ![Framing](../../badges/framing.svg) &nbsp; Added **2026-11-07** · Feasibility 🟡 · [All future features](../../future.md)

Days of avalanche danger 4 or 5 in the season reviews, later in All Time.

## At a glance

| | |
|---|---|
| State | framing: the need is clear, the approach is being chosen |
| Feasibility | 🟡: a public archive, its format per year unknown |
| Builds on | the KPI [`avalanche_risk`](../../../kpi/current/avalanche_risk/avalanche_risk.md) (same parser) |
| Depends on | [A Rewind each season](../rewind-each-season/rewind-each-season.md) |
| Next step | download one season and parse it |

## Why

High danger days are part of a season's story.

## How it would work

```mermaid
flowchart LR
  A["BRA archive<br>data.gouv.fr, since 2016, no key"] --> B["season source<br>schedule: season"]
  B --> S["silver/_avalanche.py<br>parse_bulletin"]
  S --> K["season KPI<br>days at level ≥ 4"]
  K --> R["Rewind tile"]
```

1. A season source (`schedule: season`) downloads the bulletins of the
   season's massifs from the public XML archive.
2. The live parser `parse_bulletin` reads them unchanged.
3. A `SeasonAggregator` counts the days at level 4 or 5 (`kind: season`).

## Open questions

- The archive's format per year (zip per day, per massif?).

## Next step

Download one season and parse it.
