# Feature `favourite-alerts` — Spot page v3: alerts on favourites

> ![Framing](../../badges/framing.svg) &nbsp; Added **2026-12-20** · Feasibility 🟢/🟡 · [All future features](../../future.md)

An alert when a [favourite resort](../../current/favourite-resorts/favourite-resorts.md)
or the spot of the day crosses a threshold: a grand cru, a powder day,
avalanche 4/5.

## At a glance

| | |
|---|---|
| State | framing: the need is clear, the approach is being chosen |
| Feasibility | 🟢 with calendar feeds, 🟡 with notifications |
| Builds on | [Favourite resorts](../../current/favourite-resorts/favourite-resorts.md), [Spot page](../../current/spot-page/spot-page.md) |
| Depends on | [Calendar alerts](../calendar-alerts/calendar-alerts.md) or [Offline mode](../offline-mode/offline-mode.md) |
| Next step | choose the channel |

## Why

Favourites exist; telling their owner when one has a great day is the next
step.

## How it could work

| Channel | How | For | Against |
|---|---|---|---|
| Calendar feeds | the `publish` job writes static `.ics` feeds; the visitor subscribes to one per resort | no server, any calendar app | the favourites list stays on the device: one subscription per resort |
| Notifications | a service worker checks `latest.json` when the app opens or in the background | the phone's own notifications | no push server on GitHub Pages: only when the browser wakes the app |

- Favourites stay a preference on the device (`PREF_KEYS`, privacy page),
  never an account.
- Thresholds come from the KPI bands (the Millésime's crus, the BRA scale),
  never a constant in code.

## Open questions

- Calendar feeds or notifications (no push server).

## Next step

Choose the channel.
