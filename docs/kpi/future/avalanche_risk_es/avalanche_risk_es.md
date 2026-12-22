# KPI `avalanche_risk_es` — Avalanche danger on the Spanish side

> ![Framing](../../../features/badges/framing.svg) &nbsp; Added **2026-12-17** · Feasibility 🔴 · [All future KPIs](../../future.md)

The official danger level for the Spanish resorts, which the Météo-France bulletin does not cover (AEMET avalanche bulletin of the Navarrese and Aragonese Pyrenees, free key; its exact service to check).

## At a glance

| | |
|---|---|
| State | framing · ⭐ among the most likely next ones |
| Category | ⚠️ Safety |
| Kind | live, every 6 hours, today and tomorrow |
| For | Off-piste, touring, snowshoeing |
| Feasibility | 🔴 |
| Proposed id | `avalanche_risk_es` (to confirm when it joins `config/kpis.yaml`) |
| Related | [Avalanche danger](../../current/avalanche_risk/avalanche_risk.md) · [Alerts v2](../../../features/future/alerts-v2/alerts-v2.md) · [Alps and cross-border resorts](../../../features/future/alps-and-cross-border/alps-and-cross-border.md) |
| Next step | Wait for the first Spanish resort, then ask the owner. |

## Why

The Météo-France bulletin stops at the border; Spanish resorts need their own official level.

## Data

AEMET avalanche bulletin of the Navarrese and Aragonese Pyrenees (free key, the owner's approval first).

## How it would work

1. A new source with a key in a GitHub secret (recipe "Add a source"), a parser to the same silver `avalanche_bulletin`.
2. The existing `avalanche_risk` reads both: one KPI, one scale, `certified`.

## Rules to keep

- A live KPI gives probabilities in [0, 1] and a day-grain period (invariants 6 and 21 of [CONTEXT.md](../../../../CONTEXT.md)); a season KPI uses a `SeasonAggregator` and is computed by `bluebird rewind` only (invariant 18).
- Its labels, `method` and `verdicts` in French, English and Spanish in `config/kpis.yaml`; a new source declares its `attribution` and needs the owner's approval if it has a key.

## Open questions

- AEMET's exact service and format.

## Next step

Wait for the first Spanish resort, then ask the owner.

---

<sub>When it is built, this folder moves to `current/` and the page becomes a full KPI page (model: [avalanche_risk](../../current/avalanche_risk/avalanche_risk.md)). [↑ All future KPIs](../../future.md)</sub>
