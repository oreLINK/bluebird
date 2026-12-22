# KPI `sunny_terrace_chance` — Lunch on a sunny terrace

> ![Framing](../../../features/badges/framing.svg) &nbsp; Added **2026-12-17** · Feasibility 🟢 · [All future KPIs](../../future.md)

Sun, mild air and little wind at lunchtime, for eating outside.

## At a glance

| | |
|---|---|
| State | framing · ⭐ among the most likely next ones |
| Category | 🧣 Comfort |
| Kind | live, every 6 hours, today and tomorrow |
| For | Everyone |
| Feasibility | 🟢 |
| Proposed id | `sunny_terrace_chance` (to confirm when it joins `config/kpis.yaml`) |
| Related | [Mild day](../../current/mild_day_chance/mild_day_chance.md) |
| Next step | Write the rule and check it on a few spring days. |

## Why

The pleasure of the day that every skier plans.

## Data

The ensemble at mid-mountain, the `midday` slot.

## How it would work

1. Per member, the midday slot: sunny hours, felt temperature above a threshold, wind below one.
2. `percent` display, period `midday` plus a day-grain period (invariant 21).

## Rules to keep

- A live KPI gives probabilities in [0, 1] and a day-grain period (invariants 6 and 21 of [CONTEXT.md](../../../../CONTEXT.md)); a season KPI uses a `SeasonAggregator` and is computed by `bluebird rewind` only (invariant 18).
- Its labels, `method` and `verdicts` in French, English and Spanish in `config/kpis.yaml`; a new source declares its `attribution` and needs the owner's approval if it has a key.

## Open questions

- Thresholds of a pleasant terrace (felt 5 °C? wind 15 km/h?).

## Next step

Write the rule and check it on a few spring days.

---

<sub>When it is built, this folder moves to `current/` and the page becomes a full KPI page (model: [avalanche_risk](../../current/avalanche_risk/avalanche_risk.md)). [↑ All future KPIs](../../future.md)</sub>
