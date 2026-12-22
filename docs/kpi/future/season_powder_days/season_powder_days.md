# KPI `season_powder_days` — Powder days

> ![Framing](../../../features/badges/framing.svg) &nbsp; Added **2026-10-04** · Feasibility 🟢 · [All future KPIs](../../future.md)

Days with 20 cm or more of new snow in 24 hours.

## At a glance

| | |
|---|---|
| State | framing · ⭐ among the most likely next ones |
| Category | ❄️ Snow |
| Kind | season, in a Rewind |
| For | Alpine skiing, snowshoeing |
| Feasibility | 🟢 |
| Proposed id | `season_powder_days` (to confirm when it joins `config/kpis.yaml`) |
| Related | [A Rewind each season](../../../features/future/rewind-each-season/rewind-each-season.md) · [Season snowfall](../../current/season_total_snowfall/season_total_snowfall.md) |
| Next step | Add it with the next Rewind. |

## Why

The number every skier remembers of a season.

## Data

The committed season hourly file (`config/rewind/`), like `season_total_snowfall`.

## How it would work

1. A `SeasonAggregator` over the station point: days whose 24-hour snowfall reaches `threshold_cm`.
2. Value in days, added to the next Rewind (`bluebird rewind --no-fetch` is enough).

## Rules to keep

- A live KPI gives probabilities in [0, 1] and a day-grain period (invariants 6 and 21 of [CONTEXT.md](../../../../CONTEXT.md)); a season KPI uses a `SeasonAggregator` and is computed by `bluebird rewind` only (invariant 18).
- Its labels, `method` and `verdicts` in French, English and Spanish in `config/kpis.yaml`; a new source declares its `attribution` and needs the owner's approval if it has a key.

## Open questions

- 24 hours ending at 06:00 (the ski day) or any 24-hour window?

## Next step

Add it with the next Rewind.

---

<sub>When it is built, this folder moves to `current/` and the page becomes a full KPI page (model: [avalanche_risk](../../current/avalanche_risk/avalanche_risk.md)). [↑ All future KPIs](../../future.md)</sub>
