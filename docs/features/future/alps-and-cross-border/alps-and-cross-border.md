# Feature `alps-and-cross-border` — Alps and cross-border resorts

> ![Framing](../../badges/framing.svg) &nbsp; Added **2026-10-07** · Feasibility 🟢/🟡 · [All future features](../../future.md)

Northern and Southern Alps, Massif Central, Vosges, Jura, then the Spanish
and Andorran Pyrenees (Baqueira-Beret, Formigal, Cerler, La Molina,
Grandvalira…), Switzerland and Italy, in the [place menu](../../current/place-menu/place-menu.md).

## At a glance

| | |
|---|---|
| State | framing: the need is clear, the approach is being chosen |
| Feasibility | 🟢 for the navigation (configuration), 🟡 for quota and payload size |
| Builds on | [Place menu](../../current/place-menu/place-menu.md) (continents, flags), [Ski areas](../../current/ski-areas/ski-areas.md) |
| Needs | AEMET for the avalanche danger in Spain ([Alerts v2](../alerts-v2/alerts-v2.md)) |
| Next step | measure the quota of a second massif |

## Why

One massif today.

## How it would work

Configuration only for the navigation (recipes "Add a massif" and "Add a
foreign resort", CONTEXT.md §7), but two limits:

| Limit | Today | Large massif | Ways out |
|---|---|---|---|
| **Open-Meteo quota** (every location and member weighs) | 19 resorts × 2 bands | ~120 Alpine resorts × 2 bands, ~7 × today's request | split the source by massif, stagger the refreshes, keep one band |
| **Payload size** | ~360 KB for 18 resorts | ~2 MB | per-zone payloads, or the top N plus the chosen zone per ranking |

## Open questions

- Which massif first; how to split the payload.

## Next step

Measure the quota of a second massif.
