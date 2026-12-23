# Feature `ski-areas` — Ski areas

> ![Published](../../badges/published.svg) &nbsp; Added **2026-12-21** · PR #35 · [All current features](../../current.md)

A ski area (*domaine*) joins several resorts sold as one lift pass: today
**Grand Tourmalet = La Mongie + Barèges**. The pipeline still computes every
resort on its own; the site **deduces** the area: one row in the rankings,
its own page, its resorts under it.

## At a glance

| | |
|---|---|
| Where | rankings (one row "par La Mongie"), `/stations/pyrenees/grand-tourmalet/`, its resorts at `/stations/pyrenees/grand-tourmalet/<station>/` |
| Configuration | `ski_areas` of `config/stations/<massif>.yaml` (`id`, `name`, `short_name`), `ski_area` on 2+ stations; KPI `domain` (`max` default, `min` for a nuisance) in `config/kpis.yaml` |
| Logic | `groupSkiAreas`, `stationCount` of `web/src/lib/kpiView.ts`; `areaPlace`, `placeRoute`, `skiAreaOf` of `web/src/lib/config.ts` |
| Components | `PageStation.svelte` (with `members`), `tiles/station/TileStation.svelte`, `TileRankingRow.svelte` (fold) |
| Tests | `web/src/lib/kpiView.test.ts`, `stationPage.test.ts`, `routes.test.ts` |

## What the visitor sees

| The Grand Tourmalet page (fr, light) |
|---|
| <img src="screenshots/area-page-light-fr.jpg" width="260" alt="Grand Tourmalet page: photo, name, Pyrénées 1400 m to 2500 m, the day toggle and the alert capsule (Avalanche in front, 2 in its corner and in the access round), two station cards La Mongie and Barèges, then the Millésime solo tile"> |

- **Rankings**: one row for the area at the place of the station picked by
  the KPI's `domain`, "par La Mongie" under its name, a round button that
  unfolds its stations as rows without rank.
- **Area page**: the station page of the area as one place (its name, the
  lowest base and the highest summit of its resorts, a photo of one of
  them), the alert capsule of the Spot page (its worst station sets each
  level, the number of its stations concerned in the corner:
  `rows` of `stationAlerts`; a tap lists them with their values), a row of station cards, then the solo
  tiles with the deduced values (rank and count among the places of the
  massif).
- **Station of an area**: its canonical address is under the area; the
  hero's massif line links to the area's page.

## How it works

```mermaid
flowchart LR
  P["payload<br>one row per station"] --> G["groupSkiAreas(view)<br>domain: max or min"]
  C["ski_areas, ski_area<br>stations yaml"] --> G
  G --> R["rankings<br>area row + members"]
  G --> S["soloPanels(area id)<br>area page tiles"]
  C --> A["areaPlace, placeRoute<br>page and address"]
```

1. `groupSkiAreas` replaces the 2+ ranked stations of an area by one
   `RankItem` (`stationId` = area id, `area {via, members}`) at the place
   of the station picked by the KPI's `domain` (`max`: the best; `min` for a
   nuisance, such as wind or cold).
2. `stationCount` counts an area as its stations (the "28 stations" lines).
3. `parsePath` cannot tell an area from a station in
   `stations/<massif>/<id>/`: App resolves the id (`skiAreaOf`) and
   replaces any address by the canonical one (`placeRoute`).

## Rules to keep

- Places restrict views, never data: the pipeline never computes per area
  (CONTEXT.md invariant 24).
- An area id never equals a station id of its massif (validated).
- A nuisance KPI sets `domain: min`.

## Edge cases

| Situation | Result |
|---|---|
| Only one station of the area ranked | no grouping, the station alone |
| Old address `stations/pyrenees/bareges/` | replaced by `stations/pyrenees/grand-tourmalet/bareges/` |
| Rewind 25/26 | still has the former `grand-tourmalet` station (split on 2026-12-21) |

## Run and test

```bash
cd web && npx vitest run src/lib/kpiView.test.ts src/lib/stationPage.test.ts src/lib/routes.test.ts
```

## Code map

| Part | File |
|---|---|
| Config | `config/stations/pyrenees.yaml` (`ski_areas`, `ski_area`), `config.py` (area checks) |
| Grouping | `web/src/lib/kpiView.ts` (`groupSkiAreas`, `stationCount`) |
| Places and addresses | `web/src/lib/config.ts` (`areaPlace`, `placeRoute`, `skiAreaOf`), `web/src/lib/routes.ts` |
| Components | `PageStation.svelte`, `tiles/station/TileStation.svelte`, `TileRankingRow.svelte` |
| Docs | README.md "Add a ski area (domaine)", CONTEXT.md §1 |
