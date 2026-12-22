# Feature `offline-mode` — Offline mode

> ![Framing](../../badges/framing.svg) &nbsp; Added **2026-11-06** · Feasibility 🟢 · [All future features](../../future.md)

The installed site keeps the last refresh and opens without network.

## At a glance

| | |
|---|---|
| State | framing: the need is clear, the approach is being chosen |
| Feasibility | 🟢: a service worker is allowed on GitHub Pages |
| Builds on | [Installable web app](../../current/installable-web-app/installable-web-app.md) (manifest done) |
| Unlocks | notifications for [alerts on favourites](../favourite-alerts/favourite-alerts.md) |
| Next step | a branch when chosen |

## Why

No network in many resorts, just when the forecast is needed.

## How it would work

```mermaid
flowchart LR
  O["app opened"] --> W{"service worker"}
  W -->|online| N["network: latest.json<br>cache updated"]
  W -->|offline| C["cache: app + last latest.json"]
  C --> S["stale state<br>'données de HH:MM'"]
```

1. A service worker caches the app shell (`index.html`, assets) at install
   and `latest.json` network first, cache as fallback.
2. Offline, the existing stale state says how old the data is.
3. A new deploy replaces the cache (versioned by the build).

## Open questions

- Cache strategy across deploys and schema bumps (an old cached payload
  refused by a new app).

## Next step

A branch when chosen.
