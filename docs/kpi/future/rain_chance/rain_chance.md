# KPI `rain_chance` — Rain at the resort

> ![Framing](../../../features/badges/framing.svg) &nbsp; Added **2026-10-04** · Feasibility 🟢 · [All future KPIs](../../future.md)

Chance of rain up to the summit, making a wet day and heavy snow.

## At a glance

| | |
|---|---|
| State | framing · ⭐ among the most likely next ones |
| Category | ❄️ Snow |
| Kind | live, every 6 hours, today and tomorrow |
| For | Everyone |
| Feasibility | 🟢 |
| Proposed id | `rain_chance` (to confirm when it joins `config/kpis.yaml`) |
| Related | [Alerts v2](../../../features/future/alerts-v2/alerts-v2.md) · [Heavy snow](../../current/heavy_snow_chance/heavy_snow_chance.md) |
| Next step | Write the rule and check it on the 2025/26 archive. |

## Why

Rain is the first thing that spoils a ski day and the snow after it; no tile says it today.

## Data

The ensemble already fetched: precipitation and temperature at mid-mountain and summit; an hour is rain when it falls above the snow temperature (`snow_max_c` like `snow_depth_*`).

## How it would work

1. `gold/aggregator_rain_chance.py`: per member, the share of rainy hours of the period at mid and summit (`member_table`, `share`).
2. `percent` display, periods `day` and the slots; `verdicts` for the station page.
3. Later an alert family "rain on snow" ([Alerts v2](../../../features/future/alerts-v2/alerts-v2.md)).

## Rules to keep

- A live KPI gives probabilities in [0, 1] and a day-grain period (invariants 6 and 21 of [CONTEXT.md](../../../../CONTEXT.md)); a season KPI uses a `SeasonAggregator` and is computed by `bluebird rewind` only (invariant 18).
- Its labels, `method` and `verdicts` in French, English and Spanish in `config/kpis.yaml`; a new source declares its `attribution` and needs the owner's approval if it has a key.

## Open questions

- Which threshold makes a rainy period (one hour, a few mm)?

## Next step

Write the rule and check it on the 2025/26 archive.

---

<sub>When it is built, this folder moves to `current/` and the page becomes a full KPI page (model: [avalanche_risk](../../current/avalanche_risk/avalanche_risk.md)). [↑ All future KPIs](../../future.md)</sub>
