# KPI `saharan_dust_chance` — Orange snow

> ![Framing](../../../features/badges/framing.svg) &nbsp; Added **2026-12-17** · Feasibility 🟡 · [All future KPIs](../../future.md)

Will Saharan dust fall on the snow? It turns it orange, makes it melt faster and veils the sky, a common sight in the Pyrenees (dust forecast of the Open-Meteo air quality service, no key).

## At a glance

| | |
|---|---|
| State | framing · ⭐ among the most likely next ones |
| Category | ❄️ Snow |
| Kind | live, every 6 hours, today and tomorrow |
| For | Everyone |
| Feasibility | 🟡 |
| Proposed id | `saharan_dust_chance` (to confirm when it joins `config/kpis.yaml`) |
| Related | [Alerts v2](../../../features/future/alerts-v2/alerts-v2.md) |
| Next step | List the variables and quota of the air quality API. |

## Why

A common sight in the Pyrenees: orange snow melts faster and veils the sky.

## Data

Dust forecast of the Open-Meteo air quality service (no key, a new source).

## How it would work

1. A new source (`bronze/extractor_open_meteo_air_quality.py`, grouped request, `attribution`), silver `dust_hourly`.
2. Share of hours with dust above a threshold at the resort; `percent` display.

## Rules to keep

- A live KPI gives probabilities in [0, 1] and a day-grain period (invariants 6 and 21 of [CONTEXT.md](../../../../CONTEXT.md)); a season KPI uses a `SeasonAggregator` and is computed by `bluebird rewind` only (invariant 18).
- Its labels, `method` and `verdicts` in French, English and Spanish in `config/kpis.yaml`; a new source declares its `attribution` and needs the owner's approval if it has a key.

## Open questions

- Dust in the air is not dust deposited: is the forecast deposition available?

## Next step

List the variables and quota of the air quality API.

---

<sub>When it is built, this folder moves to `current/` and the page becomes a full KPI page (model: [avalanche_risk](../../current/avalanche_risk/avalanche_risk.md)). [↑ All future KPIs](../../future.md)</sub>
