# KPI `lifts_open` — Open lifts

> ![Specification](../../../features/badges/specification.svg) &nbsp; Added **2026-12-19** · Feasibility 🟡/🔴 · [All future KPIs](../../future.md)

How many lifts run at each resort right now ("16 of 19"), as the resorts publish it, with the time it was read; resorts ranked by the share open.

## At a glance

| | |
|---|---|
| State | specification · ⭐ among the most likely next ones |
| Category | 🚗 Getting there |
| Kind | live, today only: an observed state, not a forecast |
| For | Alpine skiing |
| Feasibility | 🟡/🔴 |
| Proposed id | `lifts_open` (to confirm when it joins `config/kpis.yaml`) |
| Related | [Resort opening status](../../../features/future/resort-opening-status/resort-opening-status.md) |
| Next step | The one-week audit, once the owner approves. |

## Why

A great forecast is worth nothing if the lifts are closed.

## Data

Free feeds (open-piste, SkiRadar) checked by a one-week audit; an official source (Lumiplan, N'PY) needs an agreement.

## How it would work

1. Bronze `open_piste` and `skiradar`, silver `resort_status` with trust rules (same-day readings, open ≤ total, two sources agreeing).
2. A live KPI for today only: lifts open / total, ranked by the share open; its reading time and source on the tile.
3. Not `certified` (relayed by a third party) until an official agreement.

## Rules to keep

- A live KPI gives probabilities in [0, 1] and a day-grain period (invariants 6 and 21 of [CONTEXT.md](../../../../CONTEXT.md)); a season KPI uses a `SeasonAggregator` and is computed by `bluebird rewind` only (invariant 18).
- Its labels, `method` and `verdicts` in French, English and Spanish in `config/kpis.yaml`; a new source declares its `attribution` and needs the owner's approval if it has a key.

## Open questions

- Answers of Lumiplan and N'PY; how the 06:00 refresh shows the day.

## Next step

The one-week audit, once the owner approves.

---

<sub>When it is built, this folder moves to `current/` and the page becomes a full KPI page (model: [avalanche_risk](../../current/avalanche_risk/avalanche_risk.md)). [↑ All future KPIs](../../future.md)</sub>
