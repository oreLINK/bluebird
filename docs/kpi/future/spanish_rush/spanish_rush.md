# KPI `spanish_rush` — Spanish rush

> ![Framing](../../../features/badges/framing.svg) &nbsp; Added **2026-12-17** · Feasibility 🟡 · [All future KPIs](../../future.md)

Will Spanish, Catalan and Andorran school holidays and long weekends fill the resorts near the border? (OpenHolidays and Nager.Date calendars, no key.)

## At a glance

| | |
|---|---|
| State | framing · ⭐ among the most likely next ones |
| Category | 🚗 Getting there |
| Kind | live, every 6 hours, today and tomorrow |
| For | Everyone |
| Feasibility | 🟡 |
| Proposed id | `spanish_rush` (to confirm when it joins `config/kpis.yaml`) |
| Related | [School holidays](../../../features/future/school-holidays/school-holidays.md) · [Alps and cross-border resorts](../../../features/future/alps-and-cross-border/alps-and-cross-border.md) |
| Next step | Check the endpoints and quotas. |

## Why

Catalan, Spanish and Andorran holidays and long weekends fill the resorts near the border.

## Data

OpenHolidays and Nager.Date calendars (no key), refreshed once a season as reference data.

## How it would work

1. A reference source of holidays per region, committed through a pull request.
2. A `levels` display per day (calm / busy / packed) for the resorts near the border.

## Rules to keep

- A live KPI gives probabilities in [0, 1] and a day-grain period (invariants 6 and 21 of [CONTEXT.md](../../../../CONTEXT.md)); a season KPI uses a `SeasonAggregator` and is computed by `bluebird rewind` only (invariant 18).
- Its labels, `method` and `verdicts` in French, English and Spanish in `config/kpis.yaml`; a new source declares its `attribution` and needs the owner's approval if it has a key.

## Open questions

- Which resorts count as near the border; quotas of both calendars.

## Next step

Check the endpoints and quotas.

---

<sub>When it is built, this folder moves to `current/` and the page becomes a full KPI page (model: [avalanche_risk](../../current/avalanche_risk/avalanche_risk.md)). [↑ All future KPIs](../../future.md)</sub>
