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
| <img src="screenshots/stations-light-fr.jpg" width="260" alt="Toutes les stations: Pyrénées, 19 stations, then Font-Romeu, Les Angles, Formiguères… each with a French flag and a chevron"> |

- One foldable section per massif, folded by default, with its count.
- Resorts in config order; a ski area at the place of its first station,
  its stations nested under it; flags; the favourite star.

## How it works

1. The sections come from `massifs` and `siteStations` of `lib/config.ts`.
2. Each row is a real link (`placeRoute`, `router.follow`).
3. The unfolded massifs are kept in the pref `stations` (`open:a,b`; a
   value without the prefix, the former folded list, is ignored).

## Code map

| Part | File |
|---|---|
| View | `web/src/components/PageStations.svelte` |
| Data | `web/src/lib/config.ts` (`siteStations`, `stationFlags`, `placeRoute`) |
| Docs | README.md "Navigation bar and views" |
