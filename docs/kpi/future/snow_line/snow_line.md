# KPI `snow_line` — Rain-snow line

> ![Framing](../../../features/badges/framing.svg) &nbsp; Added **2026-11-06** · Feasibility 🟢 · [All future KPIs](../../future.md)

At which altitude snow turns to rain today and tomorrow, estimated from the temperatures at mid-altitude and at the summit.

## At a glance

| | |
|---|---|
| State | framing · ⭐ among the most likely next ones |
| Category | ❄️ Snow |
| Kind | live, every 6 hours, today and tomorrow |
| For | Everyone |
| Feasibility | 🟢 |
| Proposed id | `snow_line` (to confirm when it joins `config/kpis.yaml`) |
| Related | [Rain at the resort](../rain_chance/rain_chance.md) |
| Next step | Prototype on a few mixed days of the archive. |

## Why

"It rains at the bottom, it snows at the top" is the question of every mixed day.

## Data

Temperatures at mid-mountain and summit of the ensemble, a lapse rate between them (the `freezing_level_height` of these models is null, CONTEXT.md §8).

## How it would work

1. Per member and hour with precipitation, the elevation where the wet-bulb temperature crosses the snow threshold, from the two bands.
2. `value` display in metres (median, p10–p90 as the range), periods `day` and slots.

## Rules to keep

- A live KPI gives probabilities in [0, 1] and a day-grain period (invariants 6 and 21 of [CONTEXT.md](../../../../CONTEXT.md)); a season KPI uses a `SeasonAggregator` and is computed by `bluebird rewind` only (invariant 18).
- Its labels, `method` and `verdicts` in French, English and Spanish in `config/kpis.yaml`; a new source declares its `attribution` and needs the owner's approval if it has a key.

## Open questions

- Extrapolate below the mid band, or say "below X m" only?

## Next step

Prototype on a few mixed days of the archive.

---

<sub>When it is built, this folder moves to `current/` and the page becomes a full KPI page (model: [avalanche_risk](../../current/avalanche_risk/avalanche_risk.md)). [↑ All future KPIs](../../future.md)</sub>
