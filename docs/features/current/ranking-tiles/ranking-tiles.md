# Feature `ranking-tiles` — Ranking tiles

> ![Published](../../badges/published.svg) &nbsp; Added **2026-10-04** · PR #1 · [All current features](../../current.md)

The tiles of the KPI view, in the spirit of a sports-betting page: one tile
per configured tile, swiped through the periods of its indicator, each
panel a **podium** (the leader large, then the second and the third), with a
time badge naming the period shown.

Every tile axis, format and badge is specified in
[TILES.md](../../../../TILES.md); this page summarises how the feature works.

## At a glance

| | |
|---|---|
| Where | KPI view, docs |
| Configuration | `config/tiles.yaml` (templates: `scope`, `format`, `visual`, `webcam`), `config/layout.yaml` (order) |
| Components | `tiles/ranking/TileRanking.svelte` (one component, three formats), `TileFull`, `TileBanner`, `TileCompact`; parts in `tiles/parts/` |
| Logic | `web/src/lib/periods.ts` (`expandTiles`, `stackTiles`), `web/src/lib/kpiView.ts` (`liveView`), `web/src/tiles/tileModel.ts` |
| Tests | `web/src/lib/periods.test.ts`, `kpiView.test.ts`, `tilesDoc.test.ts` (TILES.md inventory) |

## What the visitor sees

| `full` (photo behind) | `banner` (photo band) | `compact` (no image) |
|---|---|---|
| <img src="../../../kpi/current/millesime/screenshots/format-full.jpg" width="220" alt="Full tile"> | <img src="../../../kpi/current/millesime/screenshots/format-banner.jpg" width="220" alt="Banner tile"> | <img src="../../../kpi/current/millesime/screenshots/format-compact.jpg" width="220" alt="Compact tile"> |

- **Head**: icon and plain title, the certified rosette, the time badge
  ("Dem. | Matin") with the orange stale clock on its left, LIVE or Rewind.
- **Panels**: one per period still to come, opening by the clock on today's
  whole day, then tonight, then tomorrow; edge arrows flash every 5 s.
- Sizes: `full` and `banner` are two compacts plus the gap
  (`--tile-front-h`); `compact` is as tall as a solo tile.
- A tap opens the [expanded ranking](../expanded-ranking/expanded-ranking.md).

## How it works

```mermaid
flowchart LR
  T["tiles.yaml templates"] --> E["expandTiles<br>one instance per period"]
  E --> F["filters / home feed<br>choose instances"]
  F --> S["stackTiles<br>one TileDeck per tile"]
  P["payload"] --> V["liveView per period"]
  S & V --> R["TileRanking<br>podium per panel"]
```

1. A tile title never contains the period (`{period}` refused); the site
   expands each template per period (`<tile>--<period>-<ski_day>`), with a
   `TileTime` for the badge (invariant 21).
2. The filters and the home feed choose instances; `stackTiles` gathers
   them back into one deck per configured tile.
3. `liveView` gives the ranking of the period after the KPI `display`
   (percent, value, levels, scale); `tileModel` the podium, photo, theme.

## Rules to keep

- Equal tiles, one tap to expand; never turn over (invariant 16).
- Tiles only read a `KpiView`; colours only change through tile themes
  (invariant 18).
- Colours, fonts, sizes and glass follow TILES.md §9.
- Check `.ranking` heights (362 / 172 px at 390 px) after changing a part.
- The leader's value block never shrinks (`flex: none` on `.score`); the
  name beside it scrolls instead.

## History

| Date | Change |
|---|---|
| 2026-10-04 | Banner and ranking tiles (PR #1) |
| 2026-11-06 | Formats instead of types; time badge (PR #10) |
| 2026-12-19 | Rework: one component, podium, swiped periods (PR #27); plain titles (PR #28) |
| 2026-12-23 | Full resort names; a name too long scrolls in a loop (`TileMarquee`), still with reduced motion |
| 2026-12-23 | The Millésime's value and medal no longer shrink beside a long name; the left fade of a scrolling name only on the name leaving, never on its copy arriving |

## Limits and next

- [Tile effects](../../future/ranking-tile-effects/ranking-tile-effects.md),
  [Animated KPI banners](../../future/animated-kpi-banners/animated-kpi-banners.md),
  [Odds that move](../../future/odds-that-move/odds-that-move.md),
  [Webcam background](../../future/webcam-background/webcam-background.md).

## Code map

| Part | File |
|---|---|
| Tile | `web/src/tiles/ranking/TileRanking.svelte`, `TileFull.svelte`, `TileBanner.svelte`, `TileCompact.svelte` |
| Registry | `web/src/tiles/registry.ts` |
| Model | `web/src/tiles/tileModel.ts`, `summary.ts` |
| Parts | `web/src/tiles/parts/BadgeTime.svelte`, `BadgeStale.svelte`, `BadgeCertified.svelte`, `BadgeLive.svelte`, `ReliabilityDots.svelte`, `TileValue.svelte`, `TileMarquee.svelte` (long names), `tileTrack.svelte.ts`, `TileArrows.svelte` |
| Periods | `web/src/lib/periods.ts` |
| Docs | [TILES.md](../../../../TILES.md), README.md "Tiles", "Tiles on the site" |
