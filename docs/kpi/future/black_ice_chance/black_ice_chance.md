# KPI `black_ice_chance` — Black ice

> ![Framing](../../../features/badges/framing.svg) &nbsp; Added **2026-11-06** · Feasibility 🟢 · [All future KPIs](../../future.md)

Rain falling on frozen ground: slippery roads and slopes.

## At a glance

| | |
|---|---|
| State | framing · ⭐ among the most likely next ones |
| Category | 🚗 Getting there |
| Kind | live, every 6 hours, today and tomorrow |
| For | Everyone |
| Feasibility | 🟢 |
| Proposed id | `black_ice_chance` (to confirm when it joins `config/kpis.yaml`) |
| Related | [Chains needed](../../current/chains_chance/chains_chance.md) |
| Next step | Check the rule on known freezing-rain days. |

## Why

Freezing rain makes roads and slopes slippery: a safety matter as much as comfort.

## Data

The ensemble: precipitation above 0 °C after a frost, at the base elevation (lapse rate, like the chains).

## How it would work

1. Per member: hours of rain while the previous hours were below 0 °C at the road's elevation.
2. `levels` display (Oui / Possible / Non) like the chains; an alert family later.

## Rules to keep

- A live KPI gives probabilities in [0, 1] and a day-grain period (invariants 6 and 21 of [CONTEXT.md](../../../../CONTEXT.md)); a season KPI uses a `SeasonAggregator` and is computed by `bluebird rewind` only (invariant 18).
- Its labels, `method` and `verdicts` in French, English and Spanish in `config/kpis.yaml`; a new source declares its `attribution` and needs the owner's approval if it has a key.

## Open questions

- Ground temperature is not forecast: how many frozen hours make frozen ground?

## Next step

Check the rule on known freezing-rain days.

---

<sub>When it is built, this folder moves to `current/` and the page becomes a full KPI page (model: [avalanche_risk](../../current/avalanche_risk/avalanche_risk.md)). [↑ All future KPIs](../../future.md)</sub>
