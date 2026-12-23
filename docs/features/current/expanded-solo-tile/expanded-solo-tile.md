# Feature `expanded-solo-tile` — Expanded solo tile

> ![Published](../../badges/published.svg) &nbsp; Added **2026-12-17** · PR #20 · [All current features](../../current.md)

A tap on a solo tile grows it into a window: the tile's scene in large, the
value and sentence swiped through the periods like the tile, then the
details: exact date, description, a grid of facts and, for the Millésime,
the detail of the rating.

## At a glance

| | |
|---|---|
| Where | over the station page |
| Components | `tiles/solo/TileSoloExpanded.svelte` in the window `tiles/parts/TileExpanded.svelte` |
| Logic | `web/src/lib/stationPage.ts` (`panelRange`, `favourableScenarios`, `breakdownOf`), `web/src/lib/periods.ts` (`slotWhen`) |
| Tile options | `breakdown` (Millésime), `chart` (validated, [not shown](../forecast-chart/forecast-chart.md)) |
| Tests | `web/src/lib/stationPage.test.ts` |

## What the visitor sees

| Avalanche (fr, light) | Snow at the top (en, dark) | Millésime (es, dark) |
|---|---|---|
| <img src="../../../kpi/current/avalanche_risk/screenshots/station-zoom-light-fr.jpg" width="240" alt="Expanded avalanche tile: red header, the gauge of the five levels, reliability, rank, the advice"> | <img src="../../../kpi/current/snow_depth_summit/screenshots/station-zoom-dark-en.jpg" width="240" alt="Expanded snow at the top: the snow stake in large, the value, likely range, reliability, rank"> | <img src="../../../kpi/current/millesime/screenshots/solo-expanded-dark-es.jpg" width="240" alt="Expanded Millésime in Spanish: the rating in its metal and the detail of the rating"> |

- **Header**: the effect in large, the place pill ("Pyrénées ›
  Cauterets"), "?" and ×, title, value and sentence; swiped through the
  periods (days in the top half, slots in the bottom half).
- **Below**: time badge and exact date, for a `certified` KPI the official
  note (`TileOfficialNote`: the issue time of the source, "Seule la source
  officielle fait foi", a link to it), the KPI description, a grid of
  facts (value or the scale's gauge, likely range or favourable scenarios,
  reliability, rank in the massif), a scale's advice.
- **"Le détail de la note"** (option `breakdown`): the five pillars of the
  Millésime as bars out of 100 with their weights, the weighted total, the
  cap applied, the median rating in its metal.
- "?" blurs the window and shows the explanation (`TileBack`).

## How it works

1. App keeps the zoom state and draws the window outside the inert page.
2. `TileExpanded` lays the window out at its final size and plays a FLIP
   morph with the Web Animations API (`clip-path` from the tile's box plus a
   translation); text fades in once grown. `close()` plays it back, then
   calls `onclose`.
3. The header reuses the tile's track (`TileTrack`, `TileArrows`).

## Rules to keep

- A window growing over the page is solid (`--surface`), never glass
  (CONTEXT.md §8).
- Animate `clip-path` and `transform` only, never the size (the effect's
  canvas would resize every frame).
- Overlays whose data App drops on close use `in:` transitions only.
- A fade with reduced motion; focus back to the opener; Escape closes.
- The official note sits outside the panel buttons (it holds a link) and
  is generic: driven by `certified_source.issued_driver`, never by a KPI id.

## Code map

| Part | File |
|---|---|
| Content | `web/src/tiles/solo/TileSoloExpanded.svelte` |
| Window | `web/src/tiles/parts/TileExpanded.svelte` (shared with the expanded ranking) |
| Explanation | `web/src/tiles/parts/TileBack.svelte` |
| Official note | `web/src/tiles/parts/TileOfficialNote.svelte`, `web/src/lib/official.ts` |
| Facts | `web/src/lib/stationPage.ts`, `web/src/lib/periods.ts` (`slotWhen`) |
| Docs | README.md "Station page" (expanded tile) |
