# Feature `animated-kpi-banners` — Animated KPI banners

> ![Specification](../../badges/specification.svg) &nbsp; Added **2026-11-05** · Feasibility 🟢 · [All future features](../../future.md)

When the leading resort has no free photo, the picture of a `full` or
`banner` tile shows a small animation of its indicator instead of a still
drawing: falling snow, sun rays, drifting fog, twinkling stars, a setting
sun, gusts and swaying cables, blowing snow, snow cannons…

## At a glance

| | |
|---|---|
| State | specification |
| Feasibility | 🟢: no new data |
| Builds on | [Resort photos](../../current/resort-photos/resort-photos.md) (`TileArt` fallback) |
| Works with | [Tile effects on ranking tiles](../ranking-tile-effects/ranking-tile-effects.md) |
| Next step | a branch when chosen |

## Why

Porté-Puymorens, Ascou-Pailhères and Le Mourtis have no free winter photo
and show a still drawing.

## How it would work

1. Extend `tiles/parts/TileArt.svelte`: one animated SVG/CSS scene per KPI
   (a `scene` per KPI or tile in `tiles.yaml`, default from the KPI).
2. Used only when `visual: photo` finds no photo (`lib/photos.ts`).
3. The painted solo scenes (`tileSoloStage*.ts`) could be reused.

## Rules and constraints

- No library, no video: inline SVG with CSS animations on transform and
  opacity only; paused off screen; a still frame with reduced motion.
- Colours from tokens (light and dark); inside the banner only
  (invariant 14).

## Open questions

- Reuse the station page's painted scenes or draw new ones.

## Next step

A branch when chosen.
