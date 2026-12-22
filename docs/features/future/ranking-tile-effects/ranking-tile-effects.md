# Feature `ranking-tile-effects` — Tile effects on ranking tiles

> ![Specification](../../badges/specification.svg) &nbsp; Added **2026-11-06** · Feasibility 🟢 · [All future features](../../future.md)

A light animation between a ranking tile's picture and its text, like the
[painted solo tiles](../../current/painted-solo-tiles/painted-solo-tiles.md)
of the station page: **permanent** effects that loop (falling snow on the
Snow tiles) or **flash** effects that play once (a sun glint across the
Bluebird tile when it comes into view).

## At a glance

| | |
|---|---|
| State | specification |
| Feasibility | 🟢: no new data |
| Builds on | [Ranking tiles](../../current/ranking-tiles/ranking-tiles.md), [Painted solo tiles](../../current/painted-solo-tiles/painted-solo-tiles.md) |
| Works with | [Animated KPI banners](../animated-kpi-banners/animated-kpi-banners.md) (which replace the illustration itself) |
| Next step | a branch when chosen |

## Why

The station page's tiles move with their value; the ranking tiles are
still.

## How it would work

```mermaid
flowchart LR
  C["tiles.yaml<br>effect: {name, mode}"] --> R["effect registry"]
  R --> L["layer between TileMedia and content<br>pointer-events: none"]
  O["IntersectionObserver<br>60 % visible"] -->|flash| L
```

1. A tile field `effect: { name, mode: permanent | flash }` (or a default
   per KPI), validated in `config.py`.
2. One CSS/SVG or canvas component per effect in a registry, laid between
   `TileMedia` and the content (`z-index`).
3. Flash effects start from an `IntersectionObserver` (e.g. 60 % of the
   tile visible), at most once per view; permanent ones pause off screen.

## Rules and constraints

- Static or off with `prefers-reduced-motion`; transform and opacity only.
- Text keeps ≥ 4.5:1 over the effect (TILES.md §9).
- Inside the tile only (invariant 14).

## Open questions

- Reuse `TileSoloEffect` as is, or lighter effects for a page with many
  tiles.

## Next step

A branch when chosen; a mockup of the Snow and Bluebird tiles first.
