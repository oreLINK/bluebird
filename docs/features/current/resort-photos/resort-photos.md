# Feature `resort-photos` — Resort photos

> ![Published](../../badges/published.svg) &nbsp; Added **2026-10-04** · [All current features](../../current.md)

Winter photos of the ski areas under free licences, mostly from Wikimedia
Commons. A photo tile shows one of the leading resort's photos, drawn at
random at each page load; the station hero and the Spot cards use them too.
Every photo is credited.

## At a glance

| | |
|---|---|
| Where | `full` and `banner` ranking tiles (`visual: photo`), station hero, Spot cards, station cards of a ski area |
| Files | `web/src/assets/photos/<massif>/<station_id>/<station_id>_<n>.webp` (≤ 300 KB) |
| Credits | `web/src/assets/photos/credits.yaml` (author, licence, source URL, changes) |
| Logic | `web/src/lib/photos.ts` (`pickPhoto`, `tilePhoto`), tested |
| Shown credits | the tile's explanation ("?"), the station hero, the legal notice |
| Tests | `web/src/lib/photos.test.ts` |

## What the visitor sees

| A photo tile (fr) |
|---|
| <img src="../../../kpi/current/avalanche_risk/screenshots/format-full.jpg" width="260" alt="Full tile with the photo of the leading resort behind the podium"> |

- All 28 resorts have one to three photos, most of them in winter
  (Ascou-Pailhères, Le Mourtis, Mijanès-Donezan, Gavarnie-Gèdre, Goulier
  and Bourg-d'Oueil only out of season so far); a resort without one would
  show an illustration (`TileArt`).
- A ski area falls back to its stations' photos.

## How it works

1. `pickPhoto(…, fallbackIds)` draws one photo per page load among the
   station's files (or its area's stations).
2. `--image-shade` keeps the text readable over the photo; marks on a photo
   use the white text colour (CONTEXT.md §8 "Dots on a photo").

## Rules to keep

- Every photo needs publication rights and a `credits.yaml` entry; CC0,
  PDM, CC BY, CC BY-SA only, never NC or ND (invariant 15).
- Photos from resort or tourism sites are all rights reserved unless the
  owner agrees.
- Finding photos by script: CONTEXT.md §8 (Commons API, WebP through
  headless Chrome).

## Limits and next

- Three resorts without a free photo →
  [Animated KPI banners](../../future/animated-kpi-banners/animated-kpi-banners.md).

## Code map

| Part | File |
|---|---|
| Photos and credits | `web/src/assets/photos/` |
| Logic | `web/src/lib/photos.ts` |
| Fallback drawing | `web/src/tiles/parts/TileArt.svelte` |
| Docs | README.md "Add a banner photo", CONTEXT.md §7 recipe |
