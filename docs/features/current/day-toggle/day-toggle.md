# Feature `day-toggle` — Day toggle

> ![Published](../../badges/published.svg) &nbsp; Added **2026-12-22** · PR #39 · [All current features](../../current.md)

A two-option toggle, **Auj. / Dem.** (today / tomorrow), written like the
time badges. One choice for the whole visit, never stored, shared by the
Spot page, the station page and the KPI view.

## At a glance

| | |
|---|---|
| Where | Spot page (beside the reach pill), station page (above the alerts), KPI view (floating row, after the place pill) |
| Components | `web/src/components/PickerDay.svelte` |
| State | `web/src/lib/dayChoice.svelte.ts` (one value per visit) |
| Labels | `badge_days` of `config/periods.yaml` |
| Stored / sent | nothing |

## What the visitor sees

| Tomorrow chosen on the Spot page (fr, dark) |
|---|
| <img src="screenshots/day-tomorrow-dark-fr.jpg" width="260" alt="Spot page with DEM. selected: the alert squares and Ton spot de demain, Saint-Lary 92/100"> |

- A radiogroup of two options (arrow keys move between them).
- **Spot page**: the hero ("Ton spot de demain"), the rows and the alerts
  switch to tomorrow.
- **Station page**: every solo tile jumps to that day (`TileSolo` prop
  `day`) and the alerts follow.
- **KPI view**: every tile opens on the same period tomorrow; it replaced
  the former `day` filter level.

## How it works

1. `dayChoice` holds `today` or `tomorrow` in memory.
2. Spot: `spotDays` gives the days still shown (today leaves once the hero
   KPI's whole day is over).
3. KPI view: `filterState(…, day)` remaps each instance to the same period
   tomorrow, and `stackTiles` opens the decks on the chosen day.
4. Station page: `soloPanels` scrolls each solo tile to the first panel of
   that day.

## Rules to keep

- Never stored (a new visit starts on today).
- Labels come from `badge_days`, so they match the time badges in the
  three languages.

## Run and test

```bash
cd web && npx vitest run src/lib/filterLevels.test.ts src/lib/spot.test.ts src/lib/stationPage.test.ts
```

## Limits and next

- Two days only →
  [Weekend and week periods](../../future/weekend-periods/weekend-periods.md).

## Code map

| Part | File |
|---|---|
| Toggle | `web/src/components/PickerDay.svelte` |
| State | `web/src/lib/dayChoice.svelte.ts` |
| Uses | `lib/spot.ts` (`spotDays`), `lib/filterLevels.ts` (`filterState`), `lib/periods.ts` (`stackTiles`), `tiles/solo/TileSolo.svelte` |
| Docs | README.md "Day toggle" |
