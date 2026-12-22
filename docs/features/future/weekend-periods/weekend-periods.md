# Feature `weekend-periods` — Weekend and week periods

> ![Framing](../../badges/framing.svg) &nbsp; Added **2026-10-04** · Feasibility 🟢 · [All future features](../../future.md)

Weekend and week-long periods, with a matching filter level and
[day toggle](../../current/day-toggle/day-toggle.md) choices.

## At a glance

| | |
|---|---|
| State | framing: the need is clear, the approach is being chosen |
| Feasibility | 🟢: more forecast days (more quota) |
| Builds on | `config/periods.yaml`, the time badge |
| Unlocks | the mood "Je monte ce week-end" ([More moods](../more-moods/more-moods.md)), [7-day trend tile](../seven-day-trend/seven-day-trend.md) |
| Next step | a branch when chosen |

## Why

Skiers plan the weekend on Wednesday.

## How it would work

1. `horizon_days` and period kinds beyond today and tomorrow in
   `config/periods.yaml`; more forecast days in the ensemble request.
2. A `week` filter level kind, day toggle choices "Week-end", "Semaine".
3. Two more day tones in `DayTone` (`config.py`) and `--when-*` tokens:
   week-end (bronze) and next week (slate), as drawn in TILES.md §9.

## Open questions

- How to show reliability far ahead.
- Quota.

## Next step

A branch when chosen.
