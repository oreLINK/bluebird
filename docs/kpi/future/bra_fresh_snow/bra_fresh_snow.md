# KPI `bra_fresh_snow` — Fresh snow in the bulletin

> ![Framing](../../../features/badges/framing.svg) &nbsp; Added **2026-12-17** · Feasibility 🟢 · [All future KPIs](../../future.md)

The new snow of the last 24 hours observed by Météo-France and written in the avalanche bulletin: an official figure (certified), already received with the bulletin.

## At a glance

| | |
|---|---|
| State | framing · ⭐ among the most likely next ones |
| Category | ❄️ Snow |
| Kind | live, every 6 hours, today and tomorrow |
| For | Everyone |
| Feasibility | 🟢 |
| Proposed id | `bra_fresh_snow` (to confirm when it joins `config/kpis.yaml`) |
| Related | [Avalanche danger](../../current/avalanche_risk/avalanche_risk.md) · [Snow at the base](../../current/snow_depth_base/snow_depth_base.md) |
| Next step | Read `NEIGEFRAICHE` in the fixture `meteofrance_bra_66.xml`. |

## Why

An official measure of the last 24 hours, next to our forecast: the rosette of a certified value.

## Data

`NEIGEFRAICHE` of the Météo-France avalanche bulletin, already received with each bulletin and unused (`silver/_avalanche.py`).

## How it would work

1. Parse `NEIGEFRAICHE` in the BRA transformer (a new silver dataset or columns of `snow_cover`).
2. An aggregator like `avalanche_risk`: the value relayed as is, `certified: true`, `empty_ok` out of season.
3. `value` display in cm, period `day` (today only: an observation).

## Rules to keep

- A live KPI gives probabilities in [0, 1] and a day-grain period (invariants 6 and 21 of [CONTEXT.md](../../../../CONTEXT.md)); a season KPI uses a `SeasonAggregator` and is computed by `bluebird rewind` only (invariant 18).
- Its labels, `method` and `verdicts` in French, English and Spanish in `config/kpis.yaml`; a new source declares its `attribution` and needs the owner's approval if it has a key.

## Open questions

- One figure per massif and elevation: which one for a resort?

## Next step

Read `NEIGEFRAICHE` in the fixture `meteofrance_bra_66.xml`.

---

<sub>When it is built, this folder moves to `current/` and the page becomes a full KPI page (model: [avalanche_risk](../../current/avalanche_risk/avalanche_risk.md)). [↑ All future KPIs](../../future.md)</sub>
