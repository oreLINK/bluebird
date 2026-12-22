# KPI `skis_on_base_chance` — Skis on down to the base

> ![Framing](../../../features/badges/framing.svg) &nbsp; Added **2026-12-17** · Feasibility 🟢 · [All future KPIs](../../future.md)

Chance that the bottom of the slopes has enough snow to ski all the way down, from the snow at the base of the slopes.

## At a glance

| | |
|---|---|
| State | framing · ⭐ among the most likely next ones |
| Category | ❄️ Snow |
| Kind | live, every 6 hours, today and tomorrow |
| For | Alpine skiing |
| Feasibility | 🟢 |
| Proposed id | `skis_on_base_chance` (to confirm when it joins `config/kpis.yaml`) |
| Related | [Snow at the base](../../current/snow_depth_base/snow_depth_base.md) |
| Next step | Choose the threshold with the 2025/26 archive. |

## Why

In a thin winter the question is not the snowfall but whether the last run reaches the car park.

## Data

From [`snow_depth_base`](../../current/snow_depth_base/snow_depth_base.md): the share of members above a skiable depth at the base.

## How it would work

1. Reuse the members of `AggregatorSnowDepth` (base level), share above a `min_depth_cm` param.
2. `levels` display (Oui / Possible / Non) like the chains.

## Rules to keep

- A live KPI gives probabilities in [0, 1] and a day-grain period (invariants 6 and 21 of [CONTEXT.md](../../../../CONTEXT.md)); a season KPI uses a `SeasonAggregator` and is computed by `bluebird rewind` only (invariant 18).
- Its labels, `method` and `verdicts` in French, English and Spanish in `config/kpis.yaml`; a new source declares its `attribution` and needs the owner's approval if it has a key.

## Open questions

- Which depth is skiable on a groomed piste (30 cm?), the same for every resort?

## Next step

Choose the threshold with the 2025/26 archive.

---

<sub>When it is built, this folder moves to `current/` and the page becomes a full KPI page (model: [avalanche_risk](../../current/avalanche_risk/avalanche_risk.md)). [↑ All future KPIs](../../future.md)</sub>
