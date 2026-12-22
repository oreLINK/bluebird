# KPI `season_bluebird_days` — Bluebird days

> ![Framing](../../../features/badges/framing.svg) &nbsp; Added **2026-10-04** · Feasibility 🟢 · [All future KPIs](../../future.md)

How many bluebird days each resort had.

## At a glance

| | |
|---|---|
| State | framing · ⭐ among the most likely next ones |
| Category | ☀️ Sky |
| Kind | season, in a Rewind |
| For | Everyone |
| Feasibility | 🟢 |
| Proposed id | `season_bluebird_days` (to confirm when it joins `config/kpis.yaml`) |
| Related | [A Rewind each season](../../../features/future/rewind-each-season/rewind-each-season.md) |
| Next step | Add it with the next Rewind. |

## Why

The name of the site: how many bluebird days each resort really had.

## Data

The season hourly file, the rule of [`bluebird_day_chance`](../../current/bluebird_day_chance/bluebird_day_chance.md).

## How it would work

1. A `SeasonAggregator` applying the live rule (fresh snow, then sunny ski hours) to each day of the archive.

## Rules to keep

- A live KPI gives probabilities in [0, 1] and a day-grain period (invariants 6 and 21 of [CONTEXT.md](../../../../CONTEXT.md)); a season KPI uses a `SeasonAggregator` and is computed by `bluebird rewind` only (invariant 18).
- Its labels, `method` and `verdicts` in French, English and Spanish in `config/kpis.yaml`; a new source declares its `attribution` and needs the owner's approval if it has a key.

## Open questions

- Share the rule's code with the live aggregator.

## Next step

Add it with the next Rewind.

---

<sub>When it is built, this folder moves to `current/` and the page becomes a full KPI page (model: [avalanche_risk](../../current/avalanche_risk/avalanche_risk.md)). [↑ All future KPIs](../../future.md)</sub>
