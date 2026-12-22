# Feature `station-page-more` — More on the station page

> ![Framing](../../badges/framing.svg) &nbsp; Added **2026-12-17** · Feasibility 🟢 · [All future features](../../future.md)

More solo tiles and their sizes, and an order or filters per resort on the
[station page](../../current/station-page/station-page.md).

## At a glance

| | |
|---|---|
| State | framing: the need is clear, the approach is being chosen |
| Feasibility | 🟢: configuration and tokens |
| Builds on | [Station page](../../current/station-page/station-page.md), [Painted solo tiles](../../current/painted-solo-tiles/painted-solo-tiles.md) |
| Next step | a study of the order |

## Why

The station page v1 shows the same 22 tiles in the same order for every
resort: a resort without snow cannons still has a snowmaking tile at the
same place.

## How it could work

- **Order**: `station` of `config/layout.yaml` gets a per-resort override,
  or the order follows the values of the day (best first, a nuisance when
  it matters).
- **Filters**: the six categories as chips above the tiles.
- **Sizes**: a wide or tall solo tile as a new token shared by all tiles of
  that size (invariant 16).
- **More tiles**: the future live KPIs (PROJECT.md "Future indicators").

## Rules to keep

- Station tiles stay on the station page (invariant 27); one height per
  size; sentences in `kpis.yaml`.

## Open questions

- Which order per resort: by value, by category, fixed per resort.

## Next step

A study of the order (mockups at 390 px).
