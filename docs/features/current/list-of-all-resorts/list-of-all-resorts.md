# Feature `list-of-all-resorts` — List of all resorts

> ![Published](../../badges/published.svg) &nbsp; Added **2026-12-19** · PR #29 · [All current features](../../current.md)

"Toutes les stations": every resort of the site, massif by massif, each a
link to its station page. Reached from the first section of the Menu.

## At a glance

| | |
|---|---|
| Where | `/stations/` (a sub-view of Menu, back button to Menu) |
| Component | `web/src/components/PageStations.svelte` |
| Data | configuration only (`config/stations/*.yaml`), no payload |
| Stored on the device | `stations` (`open:<massif>,…`: the unfolded massifs) |

## What the visitor sees

| The list, Pyrenees unfolded (fr, light) |
|---|
| <img src="screenshots/stations-light-fr.jpg" width="260" alt="Toutes les stations: Pyrénées, 28 stations, then Artouste, Ascou-Pailhères, Ax 3 Domaines, Bourg-d'Oueil… in alphabetical order, each with a French flag and a chevron"> |

- One foldable section per massif, folded by default, with its count.
- Resorts and ski areas in alphabetical order (since 2026-12-23; config
  order before); a ski area's stations nested under it, sorted too; flags;
  the favourite star.

## How it works

1. The sections come from `stationSections` (`lib/stationList.ts`):
   `massifs`, `siteStations` and `siteSkiAreas` of `lib/config.ts`, each
   massif's rows sorted by the name shown with an `Intl.Collator` of the
   site's language (accents and case ignored, numbers as numbers).
2. Each row is a real link (`placeRoute`, `router.follow`).
3. The unfolded massifs are kept in the pref `stations` (`open:a,b`; a
   value without the prefix, the former folded list, is ignored).

## Code map

| Part | File |
|---|---|
| View | `web/src/components/PageStations.svelte` |
| Data | `web/src/lib/config.ts` (`siteStations`, `stationFlags`, `placeRoute`), `web/src/lib/stationList.ts` (`stationSections`, tested in `stationList.test.ts`) |
| Docs | README.md "Navigation bar and views" |
