# Feature `spot-road-times` — Spot page v2: real road times

> ![Specification](../../badges/specification.svg) &nbsp; Added **2026-12-20** · Feasibility 🟡/🔴 · [All future features](../../future.md)

Replace the estimated drives of the [Spot page](../../current/spot-page/spot-page.md)
with real road times, passes closed in winter excluded, for the starting
cities and for a position.

## At a glance

| | |
|---|---|
| State | specification: approach decided, routing source to choose |
| Feasibility | 🟡/🔴: an open routing service; a free key needs the owner's approval |
| Builds on | [Spot page](../../current/spot-page/spot-page.md) (`driveMinutes`, `reachOf`) |
| Shares data with | [Around me on the KPI page](../around-me-kpi/around-me-kpi.md) |
| Runtime calls | none: precomputed once a season |
| Next step | choose the routing source with the owner |

## Why

Drives are estimated from the distance as the crow flies × a road factor:
wrong in valleys (10 minutes as the crow flies is often 30 by car) and over
passes closed from November to May (Tourmalet, Aubisque, Portet d'Aspet…).
The ranking by drive and the spot of the day depend on it.

## What the visitor would see

- The same Spot page; drive chips and the "within N h" reach based on real
  times; the bottom line no longer says "estimated".
- From a position outside the precomputed grid: the estimate, said so.

## How it would work

```mermaid
flowchart LR
  O["spot.origins<br>+ ~10 km grid"] --> R["bluebird reference<br>routing service, closed passes avoided"]
  R --> M["config/reference/drive_times/<massif>.json<br>committed via PR"]
  M --> S["lib/spot.ts<br>driveMinutes / reachOf read the matrix"]
  S --> P["Spot page"]
```

1. A reference source (`schedule: reference`) computes a time matrix from
   each `spot.origins` city and from a ~10 km grid of starting points to
   every station, avoiding a closed-roads list kept in config.
2. The matrix is committed as reference data (`config/reference/`), reviewed
   through a pull request, refreshed with `bluebird reference` once a season.
3. `driveMinutes` / `reachOf` of `lib/spot.ts` read it (nearest grid point
   for a position; beyond the grid, the estimate). They are the only places
   to change.

## Rules and constraints

- No routing call at runtime; the position never leaves the phone.
- Reference data is never fetched by the daily run (invariant 13); a failed
  fetch never overwrites a file.
- Declare the source's `attribution` in `config/sources.yaml`.

## Open questions

- Routing source: openrouteservice (free key) or the FOSSGIS OSRM/Valhalla
  instances within their usage policy.
- Grid step and payload size; one source for this and Around me.

## Next step

Choose the routing source with the owner (AGENTS.md §4), then a branch
`feat/spot-road-times`.
