# Feature `station-page` — Station page

> ![Published](../../badges/published.svg) &nbsp; Added **2026-12-17** · PR #20 · [All current features](../../current.md)

One page per resort (and per [ski area](../ski-areas/ski-areas.md)): a
photo hero, a row with the date menu and the filters of the KPI view, the
resort's alerts, then **22 solo tiles**, one indicator each for that resort
alone, swiped through its periods, with a sentence per
value band and an animated scene.

## At a glance

| | |
|---|---|
| Where | `/stations/<massif>/<station>/` (or under its ski area); reached from the rankings, the Spot cards, the list of resorts, the search |
| Configuration | tiles with `scope: station`, `format: solo` in `config/tiles.yaml`, order `station` of `config/layout.yaml`, sentences `verdicts` of each KPI in `config/kpis.yaml` |
| Logic | `web/src/lib/stationPage.ts`, `web/src/lib/stationFilter.ts` (pure, tested) |
| Components | `PageStation.svelte`, `FlagCountry.svelte`, `FavoriteToggle.svelte`, `tiles/solo/TileSolo.svelte` |
| Data | the payload of the resort's massif |
| Tests | `web/src/lib/stationPage.test.ts`, `web/src/lib/stationFilter.test.ts` |

## What the visitor sees

| Top of the page (fr, light) | Solo tiles (en, dark) |
|---|---|
| <img src="screenshots/station-top-light-fr.jpg" width="260" alt="Cauterets page: photo under the logo, the name with a star, Pyrénées 1850 m to 2415 m, the photo credit, the day toggle, the alert capsule with Avalanche in front and the Millésime solo tile"> | <img src="screenshots/station-tiles-dark-en.jpg" width="260" alt="Solo tiles in English: Avalanche danger 4/5 high in red, Snow at the base 70 cm with a snow stake, Snow at the top 140 cm"> |

| Filter "Neige" (fr, dark) | A ski area, "Glisse › Poudreuse" (es, light) |
|---|---|
| <img src="screenshots/station-filters-dark-fr.jpg" width="260" alt="Cauterets page: the AUJ. date menu, a divider, the Neige chip chosen with Chutes, Canons, Au sol; the alert capsule; the snow tiles only"> | <img src="screenshots/area-filters-light-es.jpg" width="260" alt="Grand Tourmalet page in Spanish: Calidad de nieve and Nieve polvo chosen; the capsule, the La Mongie and Barèges cards, the two powder tiles"> |

1. **Hero**: a photo of the resort running up under the logo and fading
   into the page, the short name, flags, the favourite star, one line with
   the massif (or a link to its ski area) and the base and summit
   elevations, the photo credit. A round back button left of the logo.
2. One row like the KPI view's: the [date menu](../day-toggle/day-toggle.md),
   a divider, then the [filter chips](../filter-levels/filter-levels.md)
   (a category, then a sub-category) narrowing the solo tiles; the choice
   follows the visitor from one resort to the next during the visit,
   never stored. Then the **alerts**.
3. **Solo tiles** in the order of `station`: the Millésime first, then snow,
   snow quality, sky, comfort, access and safety (every live KPI but
   snowfall). See [Painted solo tiles](../painted-solo-tiles/painted-solo-tiles.md)
   and [Expanded solo tile](../expanded-solo-tile/expanded-solo-tile.md).
4. Once the name scrolls under the logo, a glass island shows "massif ›
   resort" ([Header](../header/header.md)).

## How it works

```mermaid
flowchart LR
  R["route<br>stations/massif/station"] --> P["payload of the massif"]
  C["station tiles<br>layout.yaml station"] --> S["soloPanels(tile, kpi, payload, id, now)"]
  P --> S
  S --> T["TileSolo<br>value, verdict, band, rank"]
  T --> E["TileSoloEffect<br>scene of the band"]
```

1. `soloTiles` lists the station tiles in layout order.
2. `soloPanels` builds one panel per period still to come, day by day, the
   whole day first: time badge, the resort's value (`itemLabel`), sentence
   (`verdictOf`, `{note}` filled by the KPI's `note` driver), band
   (`bandOf`), reliability and rank in the massif.
3. A day with several panels splits the tile in two halves: the top half
   jumps days (`dayStep`), the bottom half scrolls the slots.
4. `effectStrength` turns the band into the effect's level.
5. `stationFilterState(path, filters, solos)` gives the chips and the solo
   tiles of the chosen filters (filters with a solo tile by its KPI's
   `filters`, then their sub-categories, skipped below two; no Mood, no
   Rewind); App keeps `stationPath` and changes it with `nextPath`. The
   expanded tile indexes the filtered list; "Aller à la tuile" from an
   alert clears the filters when its tile is hidden.

## Rules to keep

- Station tiles stay on the station page: `scope: station` goes with
  `format: solo`, one live KPI, listed only in `station` of `layout.yaml`
  (CONTEXT.md invariant 27).
- Every solo tile has the same height (`--tile-solo-h`); the sentence holds
  in two lines (`VERDICT_MAX_CHARS`, validated).
- Sentences are written in `kpis.yaml`, never generated at runtime.
- The rank is shown in the expanded tile only.

## Run and test

```bash
cd web && npx vitest run src/lib/stationPage.test.ts
cd ../pipeline && uv run bluebird validate     # verdict lengths, tile scopes
```

## History

| Date | Change |
|---|---|
| 2026-12-17 | Station pages with solo tiles and real addresses (PR #20); snow on the ground and day jumps (PR #21) |
| 2026-12-19 | Hero under the logo, the massif in the hero |
| 2026-12-20 | The Millésime solo tile first (PR #32) |
| 2026-12-21 | Ski area pages (PR #35) |
| 2026-12-22 | Alerts, favourite star, thirteen painted scenes |
| 2026-12-23 | Alerts as the animated capsule of the Spot page, no heading |
| 2026-12-27 | The date menu and the filter chips of the KPI view in one row, narrowing the solo tiles (branch `feat/weekend-periods`) |

## Limits and next

- The same 22 tiles in the same order for every resort →
  [More on the station page](../../future/station-page-more/station-page-more.md).
- No sentence summing up the day →
  [Phrase of the day](../../future/phrase-of-the-day/phrase-of-the-day.md).

## Code map

| Part | File |
|---|---|
| Page | `web/src/components/PageStation.svelte`, `FlagCountry.svelte`, `FavoriteToggle.svelte` |
| Panels | `web/src/lib/stationPage.ts` (`soloTiles`, `soloPanels`, `verdictOf`, `bandOf`, `effectStrength`, `splitsDays`, `dayStep`) |
| Filters | `web/src/lib/stationFilter.ts` (`stationFilterState`), `components/ChipBar.svelte`, App's `stationPath` |
| Tile | `web/src/tiles/solo/TileSolo.svelte`, `web/src/tiles/parts/tileTrack.svelte.ts`, `TileArrows.svelte` |
| Config | `config/tiles.yaml` (`station_*`), `config/layout.yaml` (`station`), `config/kpis.yaml` (`verdicts`) |
| Docs | README.md "Station page", PROJECT.md "A page per resort", TILES.md §2 |
