# KPI `history_season_rank` — This season in history

> ![Framing](../../../features/badges/framing.svg) &nbsp; Added **2026-10-04** · Feasibility 🟢/🟡 · [All future KPIs](../../future.md)

Where the current season ranks since 1950 ("the 12th snowiest"), updated every day.

## At a glance

| | |
|---|---|
| State | framing · ⭐ among the most likely next ones |
| Category | ❄️ Snow |
| Kind | history (All Time), since the data exist |
| For | Everyone |
| Feasibility | 🟢/🟡 |
| Proposed id | `history_season_rank` (to confirm when it joins `config/kpis.yaml`) |
| Related | [All Time data](../../../features/future/all-time-data/all-time-data.md) |
| Next step | Fetch one resort since 1950 and measure the quota. |

## Why

"The 12th snowiest since 1950" puts the season in perspective, updated every day.

## Data

Open-Meteo ERA5-Land (since 1950, 9 km) or CERRA (1985–2021, 5.5 km), a new archive like `schedule: season`.

## How it would work

1. A history source fetched once per resort and stored like the Rewind archives.
2. The current season's total so far, compared with the same date of past seasons.
3. A new kind beside `live` and `season` (`history`) and its filter.

## Rules to keep

- A live KPI gives probabilities in [0, 1] and a day-grain period (invariants 6 and 21 of [CONTEXT.md](../../../../CONTEXT.md)); a season KPI uses a `SeasonAggregator` and is computed by `bluebird rewind` only (invariant 18).
- Its labels, `method` and `verdicts` in French, English and Spanish in `config/kpis.yaml`; a new source declares its `attribution` and needs the owner's approval if it has a key.

## Open questions

- Reanalyses compare resorts and decades, they are not measurements: how to say it on the tile?

## Next step

Fetch one resort since 1950 and measure the quota.

---

<sub>When it is built, this folder moves to `current/` and the page becomes a full KPI page (model: [avalanche_risk](../../current/avalanche_risk/avalanche_risk.md)). [↑ All future KPIs](../../future.md)</sub>
