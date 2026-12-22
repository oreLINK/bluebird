# Feature `calendar-alerts` — Calendar alerts

> ![Framing](../../badges/framing.svg) &nbsp; Added **2026-11-06** · Feasibility 🟢 · [All future features](../../future.md)

Subscribe in any calendar app to a station or KPI feed: an event "Journée
bluebird probable demain à Cauterets (78 %)" when a probability passes a
threshold.

## At a glance

| | |
|---|---|
| State | framing: the need is clear, the approach is being chosen |
| Feasibility | 🟢: static files on GitHub Pages |
| Builds on | [Data refresh](../../current/data-refresh/data-refresh.md) (the `publish` job) |
| Unlocks | [alerts on favourites](../favourite-alerts/favourite-alerts.md) |
| Next step | a branch when chosen |

## Why

Alerts without a server or an account.

## How it would work

1. The `publish` job writes static `.ics` feeds on `gh-pages`: one per
   station, one per KPI, updated every refresh.
2. An event per period whose value passes the KPI's threshold (from its
   bands), with a stable `UID` so calendars update it instead of adding one.
3. A "S'abonner" link (`webcal://`) on the station page and the tile back.

No server, no push service.

## Open questions

- Thresholds per KPI (from the bands); the number of feeds.

## Next step

A branch when chosen.
