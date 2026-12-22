# Feature `millesime` — Millésime (rating of the day)

> ![Published](../../badges/published.svg) &nbsp; Added **2026-12-20** · PR #31 · [All current features](../../current.md)

A rating of the ski day out of 100 per resort, read like a wine guide:
piquette, petit cru, bon cru, premier cru, grand cru, each with a medal
tone. It is the site's headline: it chooses the spot of the day, opens the
KPI view and every station page.

The maths, from the input indicators to the rating, are on the KPI page
[`millesime`](../../../kpi/current/millesime/millesime.md). This page covers the
feature around it.

## At a glance

| | |
|---|---|
| Where | Spot page (spot of the day, rows, favourites), KPI view (pinned first), station page (first solo tile) |
| KPI | [`millesime`](../../../kpi/current/millesime/millesime.md), `value` display, unit `/100`, bands = the crus |
| Pipeline | `gold/aggregator_millesime.py` (runs its inputs' aggregators itself) |
| Site | `TileValue.svelte`, `BadgeMedal.svelte`, the `breakdown` option (`breakdownOf`), `data-band` tokens |
| Tests | `pipeline/tests/gold/test_millesime.py`, `web/src/lib/stationPage.test.ts` |

## What the visitor sees

| Ranking tile (fr, light) | Solo tile (fr, light) | "Le détail de la note" (fr, light) |
|---|---|---|
| <img src="../../../kpi/current/millesime/screenshots/format-full.jpg" width="240" alt="Millésime ranking tile: the leader's rating, its medal, then the second and third"> | <img src="../../../kpi/current/millesime/screenshots/solo-light-fr.jpg" width="240" alt="Millésime solo tile with its value in the colour of the cru and champagne bubbles"> | <img src="../../../kpi/current/millesime/screenshots/solo-breakdown-light-fr.jpg" width="240" alt="The five pillars as bars out of 100 with their weights, the weighted total and the rating"> |

- The value in the metal of its cru, the cru on a medal beside it.
- On the station page, champagne bubbles in the colour of the cru, a
  sentence per cru, and in the expanded tile the five pillars (snow cover,
  snow quality, sky, wind, comfort) with their weights, the cap applied if
  any, and the median rating.

## How it works

```mermaid
flowchart LR
  S["silver tables"] --> I["input aggregators<br>(params.inputs)"]
  I --> R["rate_day<br>5 weighted pillars, caps"]
  R --> G["gold millesime<br>rating + pillar drivers"]
  G --> V["liveView<br>band, tone"]
  V --> T["tiles, Spot hero, solo tile"]
```

1. `AggregatorMillesime` builds the aggregators of its input KPIs and calls
   their `compute` per station and period (the gold jobs run in parallel,
   so it cannot read their files).
2. `rate_day` weights five pillars and applies caps (thin snow, avalanche
   4/5, lift wind, white day), on a scale from `rating_floor` 50 to 100.
3. On the site, `liveView` gives the band and its `tone`; `data-band` and
   the `--band-<tone>-*` tokens colour the value, the medal and the bubbles.

## Rules to keep

- The cru sentences (`verdicts`) never repeat the cru's name (refused by
  `bluebird validate`).
- Weights add up to 100; the Millésime stays pinned first on the KPI view.
- A KPI built from other KPIs is disabled with its inputs in the test
  factories (CONTEXT.md §8).

## Limits and next

- Weights and caps are set by hand; calibration needs the forecast history
  → [Yesterday's verdict](../../future/yesterdays-verdict/yesterdays-verdict.md).

## Code map

| Part | File |
|---|---|
| KPI | `config/kpis.yaml` (`millesime`), `config/tiles.yaml` |
| Pipeline | `pipeline/src/bluebird_pipeline/gold/aggregator_millesime.py` (`MillesimeInputs`, `MillesimeParams`, `depth_score`, `caps_of`, `rate_day`) |
| Site | `web/src/tiles/parts/TileValue.svelte`, `BadgeMedal.svelte`, `web/src/lib/stationPage.ts` (`breakdownOf`), `web/src/tiles/solo/tileSoloBubbles.ts` |
| Docs | [docs/kpi/millesime](../../../kpi/current/millesime/millesime.md), README.md "Millésime", PROJECT.md "The rating of the day: Millésime" |
