# Feature `expanded-ranking` — Expanded ranking and explanation

> ![Published](../../badges/published.svg) &nbsp; Added **2026-10-04** · [All current features](../../current.md)

A tap on a ranking tile grows it into a window with the **whole ranking**
of the place, each row a link to the resort's page. Its "?" opens the
**explanation** of the indicator: what it says, when, how it is computed
with the real parameters, how reliable it is, and the sources.

## At a glance

| | |
|---|---|
| Where | over the KPI view (and the docs) |
| Components | `tiles/ranking/TileRankingExpanded.svelte`, `TileRankingRow.svelte`, the window `tiles/parts/TileExpanded.svelte`, the explanation `tiles/parts/TileBack.svelte` |
| Data | the tile's `KpiView` for each period (`liveView`, `groupSkiAreas`) |
| Text | KPI `description`, `method` with its `{param}` placeholders filled, `kpiSources` |

## What the visitor sees

| Expanded ranking (fr, dark) | Explanation "?" (fr, light) |
|---|---|
| <img src="screenshots/expanded-dark-fr.jpg" width="260" alt="Expanded Millésime: the photo, Pyrénées, 89/100 premier cru Porté, the date, Classement complet 19 stations with rows and value pills"> | <img src="../../../kpi/current/avalanche_risk/screenshots/back-light-fr.jpg" width="260" alt="Explanation over the blurred window: description and the official data box"> |

- **Header**: the tile's image, the place pill, per period the title, the
  leader's value (in its metal with its medal for a toned band), name, dots
  and the KPI's sentence; swiped through the periods.
- **Below**: the time badge and exact date, the stale or Rewind badge,
  for a `certified` KPI the official note (`TileOfficialNote`: issue time,
  "Seule la source officielle fait foi", the link),
  "Classement complet" with the count, every row (rank, name, dots, bar,
  value pill, a round arrow to the station page); a ski area folds its
  stations under "par La Mongie".
- **"?"**: description, time window, method, reliability, update, sources
  (only this KPI's), photo credit; a certified KPI adds its official box and
  the scale's advice.

## How it works

1. App keeps `rankZoom` and draws the window outside the inert page.
2. `TileExpanded` plays the FLIP morph (shared with the
   [expanded solo tile](../expanded-solo-tile/expanded-solo-tile.md)).
3. Rows are `<a>` links (`placeRoute`, `router.follow`); the fold button
   sits outside the link.
4. `TileBack` fills `method` with the KPI's params, so the explanation
   always matches the maths (invariant 17).

## Rules to keep

- Tiles never turn over; never nest a button or link in a panel button
  (invariant 16).
- Sources come from the aggregator's declared datasets
  (`kpi_source_ids`, CONTEXT.md §8).

## History

| Date | Change |
|---|---|
| 2026-10-04 | The ranking and explanation on the back of a tile that turned over |
| 2026-12-19 | Expanded window instead of turning (PR #27) |
| 2026-12-23 | Official note of a certified KPI under the date |

## Limits and next

- [Human KPI texts](../../future/human-kpi-texts/human-kpi-texts.md):
  warmer explanations.

## Code map

| Part | File |
|---|---|
| Window content | `web/src/tiles/ranking/TileRankingExpanded.svelte`, `TileRankingRow.svelte` |
| Window | `web/src/tiles/parts/TileExpanded.svelte` |
| Explanation | `web/src/tiles/parts/TileBack.svelte`, `web/src/lib/kpiView.ts` (`kpiSources`, `bandRanges`) |
| Official note | `web/src/tiles/parts/TileOfficialNote.svelte`, `web/src/lib/official.ts` |
| Sources | `pipeline/src/bluebird_pipeline/diamond/_payload.py` (`kpi_source_ids`) |
| Docs | TILES.md, README.md "Tiles" |
