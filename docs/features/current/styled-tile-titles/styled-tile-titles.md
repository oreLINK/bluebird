# Feature `styled-tile-titles` — Styled tile titles

> ![In test](../../badges/in-test.svg) &nbsp; Added **2026-11-09** · turned off since 2026-12-19 · [All current features](../../current.md)

Titles drawn for one indicator on `full` and `banner` tiles: an editorial
title with a small yellow danger sign for the avalanche danger, a rising
sun for the bluebird day, and a 6 px edge under the image band.

## At a glance

| | |
|---|---|
| State | code kept and tested; **turned off**: no tile sets `title_style` (PR #28) |
| Configuration | tile option `title_style` (`danger_sign`, `sunrise`) in `config/tiles.yaml` |
| Logic | `web/src/lib/titleStyles.ts` (`splitSignTitle`), tested |
| Component | `web/src/tiles/ranking/TileTitleStyled.svelte` |
| Tokens | `--title-sunrise-*`, `--title-sun-glow`, `--title-sign-bg`, `--title-sign-ink` |
| Tests | `web/src/lib/titleStyles.test.ts` |

## How it works

- `full`: `danger_sign` = a small capital line after a small yellow danger
  sign, then the strong word in Sora 800 2.125rem (`splitSignTitle`);
  `sunrise` = the word large, white warming to gold.
- `banner`: the standard title led by the emblem; `TileRanking` draws the
  edge under the image band (`.edge-line`: hazard stripes, dawn gradient).

## How to bring it back

1. Set `title_style` on a `full` or `banner` tile in `config/tiles.yaml`.
2. Check the title at 390 px in the three languages (no cut).
3. Move this feature to "Published" in [current.md](../../current.md).

## Rules to keep

- Sora only, no animation; `h2.styled` sets `overflow: visible`
  (CONTEXT.md §8).
- Gradient text uses `filter: drop-shadow()`, never `text-shadow`.

## Limits and next

- Kept for a later design proper to each KPI.

## Code map

| Part | File |
|---|---|
| Title | `web/src/tiles/ranking/TileTitleStyled.svelte`, `web/src/lib/titleStyles.ts` |
| Edge | `web/src/tiles/ranking/TileRanking.svelte` (`.edge-line`) |
| Docs | TILES.md §3 |
