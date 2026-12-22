# KPI `season_sunniest_resort` — Sunniest resort

> ![Framing](../../../features/badges/framing.svg) &nbsp; Added **2026-10-04** · Feasibility 🟢 · [All future KPIs](../../future.md)

Which resort got the most sunshine over the season (the sunlight is already stored)?

## At a glance

| | |
|---|---|
| State | framing · ⭐ among the most likely next ones |
| Category | ☀️ Sky |
| Kind | season, in a Rewind |
| For | Everyone |
| Feasibility | 🟢 |
| Proposed id | `season_sunniest_resort` (to confirm when it joins `config/kpis.yaml`) |
| Related | [A Rewind each season](../../../features/future/rewind-each-season/rewind-each-season.md) |
| Next step | Add it with the next Rewind. |

## Why

A friendly ranking for the season review.

## Data

The stored shortwave radiation of the season file (`shortwave_wm2`, not `sunshine_s`: CONTEXT.md §10).

## How it would work

1. A `SeasonAggregator`: sunny hours from radiation against the clear sky (`clear_sky_expr` of `gold/_whiteout.py`).
2. Value in hours.

## Rules to keep

- A live KPI gives probabilities in [0, 1] and a day-grain period (invariants 6 and 21 of [CONTEXT.md](../../../../CONTEXT.md)); a season KPI uses a `SeasonAggregator` and is computed by `bluebird rewind` only (invariant 18).
- Its labels, `method` and `verdicts` in French, English and Spanish in `config/kpis.yaml`; a new source declares its `attribution` and needs the owner's approval if it has a key.

## Open questions

- Hours of sun or share of ski hours?

## Next step

Add it with the next Rewind.

---

<sub>When it is built, this folder moves to `current/` and the page becomes a full KPI page (model: [avalanche_risk](../../current/avalanche_risk/avalanche_risk.md)). [↑ All future KPIs](../../future.md)</sub>
