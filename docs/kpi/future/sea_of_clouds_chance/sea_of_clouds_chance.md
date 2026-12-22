# KPI `sea_of_clouds_chance` — Sea of clouds

> ![Framing](../../../features/badges/framing.svg) &nbsp; Added **2026-10-07** · Feasibility 🟡 · [All future KPIs](../../future.md)

Chance that the top of the resort is in the sun above a sea of clouds while the valley stays grey.

## At a glance

| | |
|---|---|
| State | framing · ⭐ among the most likely next ones |
| Category | ☀️ Sky |
| Kind | live, every 6 hours, today and tomorrow |
| For | Everyone |
| Feasibility | 🟡 |
| Proposed id | `sea_of_clouds_chance` (to confirm when it joins `config/kpis.yaml`) |
| Related | [A better sunset](../../../features/future/sunset-v2/sunset-v2.md) |
| Next step | Check `cloud_cover_low` per model on a few inversion days. |

## Why

The most beautiful winter sight of the Pyrenees, and a reason to go up on a grey day.

## Data

Cloud and humidity at the summit against the valley: needs a valley or base band (the ICON ensemble has no low cloud cover, CONTEXT.md §8).

## How it would work

1. A base band in the ensemble request (more quota), or the deterministic forecast's low clouds.
2. A sea of clouds = low cloud or saturated air below, clear sky at the summit, an inversion.

## Rules to keep

- A live KPI gives probabilities in [0, 1] and a day-grain period (invariants 6 and 21 of [CONTEXT.md](../../../../CONTEXT.md)); a season KPI uses a `SeasonAggregator` and is computed by `bluebird rewind` only (invariant 18).
- Its labels, `method` and `verdicts` in French, English and Spanish in `config/kpis.yaml`; a new source declares its `attribution` and needs the owner's approval if it has a key.

## Open questions

- Which band and model tell low cloud best?

## Next step

Check `cloud_cover_low` per model on a few inversion days.

---

<sub>When it is built, this folder moves to `current/` and the page becomes a full KPI page (model: [avalanche_risk](../../current/avalanche_risk/avalanche_risk.md)). [↑ All future KPIs](../../future.md)</sub>
