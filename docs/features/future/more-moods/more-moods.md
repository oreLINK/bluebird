# Feature `more-moods` — More moods

> ![Framing](../../badges/framing.svg) &nbsp; Added **2026-11-06** · Feasibility 🟢/🟡 · [All future features](../../future.md)

Two more moods and thresholds of their own for the
[Mood filter](../../current/moods/moods.md) (in test).

## At a glance

| | |
|---|---|
| State | framing: the need is clear, the approach is being chosen |
| Feasibility | 🟢 for thresholds, 🟡 for the village weather (a base band) |
| Builds on | [Moods](../../current/moods/moods.md) (hidden) |
| Depends on | the Mood filter shown again; [Seven-day forecasts](../../current/weekend-periods/weekend-periods.md) for the weekend mood |
| Next step | decide on the Mood filter |

## Why

Two moods are missing and thresholds are the same for every mood.

## What it would do

| Mood | Sub-mood | Content |
|---|---|---|
| **Côté village** | Sur place | village weather, sunny terrace, sunset, the road (no shop, restaurant or hotel data) |
| **Je monte ce week-end** | En route | the weekend's forecast |
| **Own thresholds** | any | −8 °C felt already counts for a child; a little snow is a party for Piou-Piou |

## How it would work

- Moods are configuration (`moods` of the `mood` filter in
  `config/filters.yaml`); thresholds as optional overrides per mood,
  applied by `moodFeed` (`lib/homeFeed.ts`).
- Village weather needs a base band in the ensemble (more quota).

## Open questions

- When the Mood filter comes back.

## Next step

Decide on the Mood filter.
