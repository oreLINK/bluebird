# KPI `history_success_rate` — Our success rate

> ![Framing](../../../features/badges/framing.svg) &nbsp; Added **2026-10-04** · Feasibility 🟢/🟡 · [All future KPIs](../../future.md)

How well Bluebird's past probabilities matched the snow that fell ("when we say 70 %, it snows 68 % of the time").

## At a glance

| | |
|---|---|
| State | framing |
| Category | ❄️ Snow |
| Kind | history (All Time), since the data exist |
| For | Everyone |
| Feasibility | 🟢/🟡 |
| Proposed id | `history_success_rate` (to confirm when it joins `config/kpis.yaml`) |
| Related | [Probability calibration](../../../features/future/probability-calibration/probability-calibration.md) · [Yesterday's verdict](../../../features/future/yesterdays-verdict/yesterdays-verdict.md) |
| Next step | After the history of Yesterday's verdict exists. |

## Why

"When we say 70 %, it snows 68 % of the time": trust earned with figures.

## Data

The day-to-day history of forecasts and observations of Yesterday's verdict.

## How it would work

1. A season of history per station, KPI and period (forecast and observed outcome).
2. A Brier score and a reliability diagram per KPI, on a page or the tile back.

## Rules to keep

- A live KPI gives probabilities in [0, 1] and a day-grain period (invariants 6 and 21 of [CONTEXT.md](../../../../CONTEXT.md)); a season KPI uses a `SeasonAggregator` and is computed by `bluebird rewind` only (invariant 18).
- Its labels, `method` and `verdicts` in French, English and Spanish in `config/kpis.yaml`; a new source declares its `attribution` and needs the owner's approval if it has a key.

## Open questions

- Shown to visitors or used internally first?

## Next step

After the history of Yesterday's verdict exists.

---

<sub>When it is built, this folder moves to `current/` and the page becomes a full KPI page (model: [avalanche_risk](../../current/avalanche_risk/avalanche_risk.md)). [↑ All future KPIs](../../future.md)</sub>
