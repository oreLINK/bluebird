# KPI `history_snow_days_trend` — Climate trend

> ![Framing](../../../features/badges/framing.svg) &nbsp; Added **2026-10-04** · Feasibility 🟢/🟡 · [All future KPIs](../../future.md)

How the number of snow days changes per decade at each resort.

## At a glance

| | |
|---|---|
| State | framing · ⭐ among the most likely next ones |
| Category | ❄️ Snow |
| Kind | history (All Time), since the data exist |
| For | Everyone |
| Feasibility | 🟢/🟡 |
| Proposed id | `history_snow_days_trend` (to confirm when it joins `config/kpis.yaml`) |
| Related | [All Time data](../../../features/future/all-time-data/all-time-data.md) |
| Next step | After the archive of This season in history. |

## Why

How winters change at each resort, from data rather than headlines.

## Data

The same reanalysis archive as [This season in history](../history_season_rank/history_season_rank.md).

## How it would work

1. Days with snow on the ground per season, averaged per decade, a slope per resort.
2. A small chart on the tile back (the forecast chart's components).

## Rules to keep

- A live KPI gives probabilities in [0, 1] and a day-grain period (invariants 6 and 21 of [CONTEXT.md](../../../../CONTEXT.md)); a season KPI uses a `SeasonAggregator` and is computed by `bluebird rewind` only (invariant 18).
- Its labels, `method` and `verdicts` in French, English and Spanish in `config/kpis.yaml`; a new source declares its `attribution` and needs the owner's approval if it has a key.

## Open questions

- Which threshold makes a snow day (30 cm on the ground?)

## Next step

After the archive of This season in history.

---

<sub>When it is built, this folder moves to `current/` and the page becomes a full KPI page (model: [avalanche_risk](../../current/avalanche_risk/avalanche_risk.md)). [↑ All future KPIs](../../future.md)</sub>
