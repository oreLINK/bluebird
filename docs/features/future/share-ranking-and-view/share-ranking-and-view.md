# Feature `share-ranking-and-view` — Share a ranking tile and a view

> ![Framing](../../badges/framing.svg) &nbsp; Added **2026-11-06** · Feasibility 🟢 · [All future features](../../future.md)

Send a ranking tile as an image ("Chutes de neige demain : La Pierre
12 cm"), and a link that reopens the same place and filters.

## At a glance

| | |
|---|---|
| State | framing: the need is clear, the approach is being chosen |
| Feasibility | 🟢: the renderer exists |
| Builds on | [Share a solo tile](../../current/share-solo-tile/share-solo-tile.md), [Real addresses](../../current/real-addresses/real-addresses.md) |
| Next step | a branch when chosen |

## Why

Sharing a solo tile as an image is built; ranking tiles and the view itself
cannot be shared yet.

## How it would work

- **Image**: the share renderer of the solo tiles (`tileSoloShareRender.ts`,
  `lib/shareImage.ts`) draws a podium (title, time badge, the three first
  with their values) in 4:5 and 9:16.
- **Link**: the place and the filter path in the address
  (`lib/routes.ts`, a query or a path), read at start before the stored
  path; prerendering unchanged.

## Open questions

- Address format for the filter path.

## Next step

A branch when chosen.
