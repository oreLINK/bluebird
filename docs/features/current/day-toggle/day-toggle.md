# Feature `day-toggle` — Date menu

> ![Published](../../badges/published.svg) &nbsp; Added **2026-12-22** · PR #39 · [All current features](../../current.md)

The day shown on every page, chosen in a **calendar**: a pill in the
colour of the day, written like the time badges ("AUJ.", "DEM.",
"SAM. 16"), opens two weeks
holding the seven days of the forecast. One choice for the whole visit,
never stored, shared by the Spot page, the station page and the KPI view.
It replaced the two-option toggle Auj. / Dem. on the branch
`feat/weekend-periods` ([Seven-day forecasts](../weekend-periods/weekend-periods.md)).

## At a glance

| | |
|---|---|
| Where | Spot page (beside the reach pill), station page (above the alerts), KPI view (floating row, after the place pill) |
| Components | `web/src/components/PickerDay.svelte` in `AppMenu.svelte` (native popover) |
| Pure helpers | `web/src/lib/dayCalendar.ts` (`calendarCells`, `calendarTitle`, `calendarStep`, `dayTint`) |
| State | `web/src/lib/dayChoice.svelte.ts` (an offset 0 … 6, one per visit) |
| Labels | `badge_days` / `badge_later` of `config/periods.yaml`, dates by `Intl` |
| Stored / sent | nothing |

## What the visitor sees

| KPI view on today (fr, light) | A Sunday chosen (es, dark) | Spot page on a Monday (fr, dark) |
|---|---|---|
| <img src="screenshots/date-menu-today-light-fr.jpg" width="240" alt="A dark blue AUJ. pill; the calendar Janvier 2027, today ringed and filled, a dark blue band at the bottom: Aujourd'hui, vendredi 15 janvier"> | <img src="screenshots/date-menu-weekend-dark-es.jpg" width="240" alt="A bronze DOM 17 pill; the calendar in Spanish, day 17 filled in bronze, a bronze band at the bottom: Domingo, 17 de enero, and a Hoy button"> | <img src="screenshots/spot-monday-dark-fr.jpg" width="240" alt="Spot page, a slate LUN. 18 pill and the calendar with a slate band: Lundi 18 janvier and Aujourd'hui"> |

- The pill: filled with the exact day colour of the tiles' time badges
  (today blue, tomorrow green, a weekend day bronze, another day slate),
  white text: a calendar icon and the day's short label in capitals.
- The menu: the month ("Janvier – février 2027" across two months,
  "Décembre 2026 – janvier 2027" across two years) and "7 jours de
  prévision"; the weekday initials, Saturday and Sunday in bronze; two
  weeks, Monday first. Each day of the forecast is a button with a bar in
  its colour, today ringed, the chosen day filled; a day already over is
  disabled; the days around the forecast are drawn faint.
- The foot is a band of the same colour along the menu's bottom edge:
  the day written once, in words ("Dimanche 17 janvier"), and a button
  back to today only when another day is chosen.
- A tap on another day turns the pill, the band and the cell to its colour
  (0.45 s), then folds the menu a moment later (`CLOSE_AFTER_MS` 320);
  under reduced motion the colours switch and the menu folds at once.
- **Spot page**: the hero ("Ton spot de dimanche 17"), the rows and the
  alerts switch to that day. **Station page**: every solo tile jumps to
  that day. **KPI view**: every tile opens on that day's whole day.

## How it works

1. `dayChoice` holds an offset from the reference day (0 = today).
2. `PickerDay` gets `refDay` (the payload's reference day: `skiDayOf(payload, 0, now)`,
   App's `referenceDay`, or the station's `skiDay` less the offset) and
   `available` (Spot: `spotDays`; KPI view: the days of `payloadSlots`;
   station page: the days its tiles have).
3. `calendarCells(refDay, 7)` gives the whole weeks (at least two) with
   each cell's offset; `dayBadge` its colour and short label.
4. `dayTint(when)` (`var(--when-<tone>)`) is passed to `AppMenu` as
   `tint` (the pill's fill) and sets the foot band through `data-when`.
5. Spot: `skiDayOf(payload, day, now)`; KPI view: `filterState(…, day)`
   remaps each instance to the same period that day; station page:
   `TileSolo` scrolls each tile to the first panel of that day.

## Rules to keep

- Never stored (a new visit starts on today).
- Day 0 is falsy: compare offsets with `=== undefined`, never `!day`.
- The menu keeps its height (two weeks at least), 44 px targets, the
  arrow keys move between the days that can be chosen.
- The pill and the band use the exact `--when-*` tokens of the time
  badge (no mix), white text at 4.5:1 or more in both modes
  (`dayCalendar.test.ts`); the band never repeats the day's label: the
  day in words once, "Aujourd'hui" only on another day.

## Run and test

```bash
cd web && npx vitest run src/lib/dayCalendar.test.ts src/lib/filterLevels.test.ts src/lib/spot.test.ts src/lib/stationPage.test.ts
```

## History

- 2026-12-22: the two-option toggle Auj. / Dem. (PR #39).
- 2026-12-27: the calendar of seven days, design M4 of the study (branch
  `feat/weekend-periods`); then the pill and a foot band filled with the
  day colour, eased from one day to the next.

## Limits and next

- No week or weekend choice in one tap (a mood is planned:
  [More moods](../../future/more-moods/more-moods.md)).

## Code map

| Part | File |
|---|---|
| Menu | `web/src/components/PickerDay.svelte`, `web/src/components/AppMenu.svelte` (`head` snippet) |
| Calendar | `web/src/lib/dayCalendar.ts` |
| State | `web/src/lib/dayChoice.svelte.ts` |
| Uses | `lib/spot.ts` (`spotDays`, `skiDayOf`, `heroEyebrow`), `lib/filterLevels.ts` (`filterState`), `lib/periods.ts` (`dayBadge`), `tiles/solo/TileSolo.svelte` |
| Docs | README.md "Day toggle" |
