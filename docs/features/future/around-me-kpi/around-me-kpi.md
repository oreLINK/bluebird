# Feature `around-me-kpi` — Around me on the KPI page

> ![Specification](../../badges/specification.svg) &nbsp; Added **2026-11-06** · Feasibility 🟡/🔴 · [All future features](../../future.md)

A first choice **"Autour de moi"** in the [place menu](../../current/place-menu/place-menu.md):
the rankings then cover only the resorts less than one hour's drive **by
road** from the visitor, nearest first, whatever their massif or country.

## At a glance

| | |
|---|---|
| State | specification |
| Feasibility | 🟡/🔴: isochrones from an open routing service (a free key needs the owner's approval) |
| Builds on | [Place menu](../../current/place-menu/place-menu.md), `viewFor(…, only)` (invariant 24) |
| Shares data with | [Spot page v2](../spot-road-times/spot-road-times.md) |
| Next step | choose the routing source with the owner |

## Why

In the mountains the right resort is the one you can reach: 10 minutes as
the crow flies is often 30 by car. The Spot page has "Autour de moi"; the
KPI rankings do not.

## What the visitor would see

- "Autour de moi" first in the place menu; tapped, the position is asked;
  every ranking then lists the nearby resorts only.
- Refused or unavailable, the menu says so and the place stays.

## How it would work

```mermaid
flowchart LR
  R["bluebird reference<br>isochrones 15/30/45/60 min per station"] --> F["config/reference/isochrones/<massif>.geojson"]
  P["browser position<br>(on tap, never stored)"] --> T["point in polygon<br>on the phone"]
  F --> T
  T --> V["viewFor(…, only)<br>rankings of the nearby resorts"]
```

1. **Isochrones** once a season with `bluebird reference`: per station,
   15, 30, 45 and 60 minutes from its access point, winter closures sent
   as avoid polygons (a closed-roads list in config).
2. **On the phone**: the position is tested against the polygons and the
   stations sorted by the smallest band that contains it.
3. **In the code**: a place choice `near` in `lib/geoLevels.ts`; the subset
   passed to `viewFor(…, only)`; the massif shown is the one with most
   stations in the subset, or several payloads when the hour spans two
   massifs.

## Rules and constraints

- The position is asked only on tap, never stored nor sent.
- No routing API at runtime (hosting stays on GitHub).

## Open questions

- One routing source for both features; N (how many resorts).

## Next step

Choose the routing source with the owner (AGENTS.md §4).
