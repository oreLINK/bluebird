# KPI `season_days_open` — Days open

> ![Framing](../../../features/badges/framing.svg) &nbsp; Added **2026-12-19** · Feasibility 🟡/🔴 · [All future KPIs](../../future.md)

How many days each resort was open, and how much of its slopes on average (from the daily opening history).

## At a glance

| | |
|---|---|
| State | framing |
| Category | 🚗 Getting there |
| Kind | season, in a Rewind |
| For | Alpine skiing |
| Feasibility | 🟡/🔴 |
| Proposed id | `season_days_open` (to confirm when it joins `config/kpis.yaml`) |
| Related | [Resort opening status](../../../features/future/resort-opening-status/resort-opening-status.md) |
| Next step | After Resort opening status. |

## Why

The season review of the resorts themselves.

## Data

The daily history of the opening status.

## How it would work

1. Keep each day's validated reading of [Open lifts](../lifts_open/lifts_open.md) and [Open pistes](../pistes_open/pistes_open.md).
2. A `SeasonAggregator`: days open, mean share of pistes open.

## Rules to keep

- A live KPI gives probabilities in [0, 1] and a day-grain period (invariants 6 and 21 of [CONTEXT.md](../../../../CONTEXT.md)); a season KPI uses a `SeasonAggregator` and is computed by `bluebird rewind` only (invariant 18).
- Its labels, `method` and `verdicts` in French, English and Spanish in `config/kpis.yaml`; a new source declares its `attribution` and needs the owner's approval if it has a key.

## Open questions

- Depends on the opening status existing for a whole season.

## Next step

After Resort opening status.

---

<sub>When it is built, this folder moves to `current/` and the page becomes a full KPI page (model: [avalanche_risk](../../current/avalanche_risk/avalanche_risk.md)). [↑ All future KPIs](../../future.md)</sub>
