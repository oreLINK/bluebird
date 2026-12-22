# KPI `pistes_open` — Open pistes

> ![Specification](../../../features/badges/specification.svg) &nbsp; Added **2026-12-19** · Feasibility 🟡/🔴 · [All future KPIs](../../future.md)

How many pistes are open, also by colour (green, blue, red, black); a closed or barely open resort would also be marked on the other rankings, since a powder forecast is no use where the lifts do not run.

## At a glance

| | |
|---|---|
| State | specification · ⭐ among the most likely next ones |
| Category | 🚗 Getting there |
| Kind | live, today only: an observed state, not a forecast |
| For | Alpine skiing |
| Feasibility | 🟡/🔴 |
| Proposed id | `pistes_open` (to confirm when it joins `config/kpis.yaml`) |
| Related | [Resort opening status](../../../features/future/resort-opening-status/resort-opening-status.md) |
| Next step | The one-week audit, with Open lifts. |

## Why

The pistes open say more than the lifts; a closed resort gets a "Fermée" mark on the other rankings.

## Data

The same feeds as [Open lifts](../lifts_open/lifts_open.md).

## How it would work

1. Silver `resort_status` (pistes open / total, by colour).
2. A live KPI for today only, ranked by the share open; totals checked against `domain_features`.

## Rules to keep

- A live KPI gives probabilities in [0, 1] and a day-grain period (invariants 6 and 21 of [CONTEXT.md](../../../../CONTEXT.md)); a season KPI uses a `SeasonAggregator` and is computed by `bluebird rewind` only (invariant 18).
- Its labels, `method` and `verdicts` in French, English and Spanish in `config/kpis.yaml`; a new source declares its `attribution` and needs the owner's approval if it has a key.

## Open questions

- Figures are uneven (Peyragudes 2/45 pistes with 16/19 lifts).

## Next step

The one-week audit, with Open lifts.

---

<sub>When it is built, this folder moves to `current/` and the page becomes a full KPI page (model: [avalanche_risk](../../current/avalanche_risk/avalanche_risk.md)). [↑ All future KPIs](../../future.md)</sub>
