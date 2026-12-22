# KPI `season_high_avalanche_days` — High avalanche risk days

> ![Framing](../../../features/badges/framing.svg) &nbsp; Added **2026-10-04** · Feasibility 🟡 · [All future KPIs](../../future.md)

Days with an avalanche danger level of 4 or 5.

## At a glance

| | |
|---|---|
| State | framing |
| Category | ⚠️ Safety |
| Kind | season, in a Rewind |
| For | Off-piste, touring, snowshoeing |
| Feasibility | 🟡 |
| Proposed id | `season_high_avalanche_days` (to confirm when it joins `config/kpis.yaml`) |
| Related | [Avalanche bulletin archive](../../../features/future/avalanche-archive/avalanche-archive.md) · [Avalanche danger](../../current/avalanche_risk/avalanche_risk.md) |
| Next step | Download one season and parse it. |

## Why

High danger days are part of a season's story.

## Data

The public BRA archive on data.gouv.fr (no key), the live parser.

## How it would work

1. A season source on the archive, `parse_bulletin` unchanged.
2. A `SeasonAggregator` counting days at level 4 or 5.

## Rules to keep

- A live KPI gives probabilities in [0, 1] and a day-grain period (invariants 6 and 21 of [CONTEXT.md](../../../../CONTEXT.md)); a season KPI uses a `SeasonAggregator` and is computed by `bluebird rewind` only (invariant 18).
- Its labels, `method` and `verdicts` in French, English and Spanish in `config/kpis.yaml`; a new source declares its `attribution` and needs the owner's approval if it has a key.

## Open questions

- The archive's format per year.

## Next step

Download one season and parse it.

---

<sub>When it is built, this folder moves to `current/` and the page becomes a full KPI page (model: [avalanche_risk](../../current/avalanche_risk/avalanche_risk.md)). [↑ All future KPIs](../../future.md)</sub>
