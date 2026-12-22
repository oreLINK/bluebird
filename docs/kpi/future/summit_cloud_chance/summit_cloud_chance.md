# KPI `summit_cloud_chance` — Summit in the clouds

> ![Framing](../../../features/badges/framing.svg) &nbsp; Added **2026-11-06** · Feasibility 🟢 · [All future KPIs](../../future.md)

The top of the ski area is in the cloud while mid-altitude is clear: better stay on the lower slopes.

## At a glance

| | |
|---|---|
| State | framing · ⭐ among the most likely next ones |
| Category | ☀️ Sky |
| Kind | live, every 6 hours, today and tomorrow |
| For | Alpine skiing |
| Feasibility | 🟢 |
| Proposed id | `summit_cloud_chance` (to confirm when it joins `config/kpis.yaml`) |
| Related | [White day](../../current/whiteout_chance/whiteout_chance.md) |
| Next step | Compare with the white day rule on the archive. |

## Why

A day to stay on the lower slopes: the top is in the fog while mid-mountain is clear.

## Data

The ensemble at mid and summit: humidity and cloud at each band.

## How it would work

1. Per member and hour: summit saturated (humidity, cloud), mid band clear.
2. `percent` display, periods `day` and slots; a sentence for the station page.

## Rules to keep

- A live KPI gives probabilities in [0, 1] and a day-grain period (invariants 6 and 21 of [CONTEXT.md](../../../../CONTEXT.md)); a season KPI uses a `SeasonAggregator` and is computed by `bluebird rewind` only (invariant 18).
- Its labels, `method` and `verdicts` in French, English and Spanish in `config/kpis.yaml`; a new source declares its `attribution` and needs the owner's approval if it has a key.

## Open questions

- Humidity alone, or cloud cover too (ICON has no low cloud)?

## Next step

Compare with the white day rule on the archive.

---

<sub>When it is built, this folder moves to `current/` and the page becomes a full KPI page (model: [avalanche_risk](../../current/avalanche_risk/avalanche_risk.md)). [↑ All future KPIs](../../future.md)</sub>
