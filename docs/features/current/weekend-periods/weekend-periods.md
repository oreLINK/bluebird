# Feature `weekend-periods` — Seven-day forecasts

> ![Published](../../badges/published.svg) &nbsp; Added **2026-10-04** · PR #53 · [All current features](../../current.md)

Every refresh now publishes **seven ski days**: today and tomorrow with
their time slots as before, then five more days as whole days only. The
day is chosen in the [date menu](../day-toggle/day-toggle.md); far days
show a capped reliability and an indicator that has no data for a day
says so on its tile.

## At a glance

| | |
|---|---|
| State | published (PR #53, 2026-12-27) |
| Horizon | `horizon_days: 7`, `slot_days: 2` (`config/periods.yaml`) |
| Data | the Open-Meteo ensemble asks 8 forecast days (`config/sources.yaml`); Météo-France deterministic stays at 3; the avalanche bulletin covers today and tomorrow only |
| Labels | today, tomorrow from `labels`; later days from `later_label` with `{day}` ("samedi 16", "on Saturday 16", "el sábado 16") |
| Time badge | later days: the short date in capitals ("SAM. 16"), bronze on Saturday and Sunday (`weekend`), slate otherwise (`later`), `badge_later` |
| Reliability | capped by lead time (`reliability_caps`): medium at most from J+2, low from J+4, applied in the gold layer |
| Payload | the demo payload grows from 0.83 MB to 1.66 MB raw (56 kB gzipped) |
| Stored / sent | nothing new |

## What the visitor sees

| A day past the avalanche bulletin (fr, light) | Its solo tile (fr, dark) | The same in Spanish (dark) |
|---|---|---|
| <img src="screenshots/empty-ranking-light-fr.jpg" width="240" alt="KPI view on Monday 18: the avalanche tile says Pas de données pour cette période, centred under its header"> | <img src="screenshots/empty-solo-dark-fr.jpg" width="240" alt="Station page on Tuesday 19: the avalanche solo tile says Pas de données pour cette période"> | <img src="screenshots/empty-ranking-dark-es.jpg" width="240" alt="KPI view in Spanish on LUN 18: Sin datos para este periodo"> |

- Seven days in the date menu; every tile, the Spot page, the station
  page and the alerts follow the chosen day.
- From J+2 a tile shows the whole day only (no time slot panels that day).
- A tile whose indicator has nothing for the day (the avalanche danger
  after tomorrow) keeps its place and its height and shows **"Pas de
  données pour cette période"** centred under its header, faint; the card
  keeps its title and time badge.
- The back of a far day's tile adds one sentence: the reliability shown
  is capped at that lead time.
- The Spot hero says "Ton spot de dimanche 17" on a later day.

## How it works

```mermaid
flowchart LR
  A[periods.yaml<br/>horizon 7, slot_days 2] --> B[RunContext.period_instances<br/>slots on 2 days, day-grain on 7]
  B --> C[Aggregator.result<br/>capped_confidence]
  C --> D[diamond payload<br/>7 ski days]
  D --> E[site: dayBadge, periodLabel<br/>date menu, empty panels]
```

1. `PeriodsFile.has_period(period, offset)`: a time slot exists on the
   first `slot_days` days only; `period_instances` skips the others.
2. `Aggregator.result()` lowers the confidence to
   `PeriodsFile.reliability_cap(offset)` (`capped_confidence` in
   `gold/base.py`), so the tiles, the alerts (low reliability lowers a
   danger), the Millésime and the share image all read the capped value.
3. The snow depth KPIs accept a bulletin morning up to 7 days old
   (`max_anchor_age_days`), so they and the Millésime cover the horizon.
4. On the site `periodLabel` writes the later days' labels from the date
   (`formatWeekday`), `dayBadge` their day cell (`formatBadgeDay`,
   `isWeekend`), `slotTime` uses both.
5. Empty panels: ranking tiles already get an instance for every period
   another KPI publishes (`expandTiles`); `TileRanking` centres the message
   in the room under the head (`.panel.void`). Solo tiles get an empty
   whole-day panel for each day other KPIs cover (`soloPanels`, `noData`).

## Rules to keep

- Time slots only on the first `slot_days` days; every later day has its
  day-grain periods with a `later_label` (validated by `bluebird validate`).
- Caps are sorted, one per day, and never raise the reliability.
- An empty panel keeps the card's height, so a swipe between a day with
  data and one without never moves the page.
- `SpotDay` is a number: day 0 is falsy, test `=== undefined`.

## Run and test

```bash
cd pipeline && PYTHONPATH=src .venv/bin/python3 -m pytest tests/test_config.py tests/gold tests/test_end_to_end.py
cd web && npx vitest run src/lib/periods.test.ts src/lib/stationPage.test.ts src/lib/dayCalendar.test.ts src/lib/spot.test.ts
```

## History

- 2026-10-04: framed (weekend and week periods).
- 2026-12-27: built on `feat/weekend-periods` as a 7-day horizon, the
  date menu, the reliability cap and empty panels (owner's choices: no
  rounded values, no "Tendance" wording, a calendar menu).
- 2026-12-27: published (PR #53), with the date menu tinted by the day
  colour, the time-slot filter level removed, the filters on the station
  pages and the flags of the place menu.

## Limits and next

- No time slots after tomorrow (the ensemble is hourly, but far slots
  are noise).
- The avalanche bulletin covers two days: its tile is empty after.
- Météo-France deterministic stays at 3 days (quota).
- A "Week-end" filter or mood is still to come
  ([More moods](../../future/more-moods/more-moods.md),
  [7-day trend tile](../../future/seven-day-trend/seven-day-trend.md)).

## Code map

| Part | File |
|---|---|
| Config | `config/periods.yaml`, `config/sources.yaml`, `config/kpis.yaml` (`max_anchor_age_days`) |
| Models | `pipeline/src/bluebird_pipeline/config.py` (`PeriodsFile.slot_days`, `badge_later`, `reliability_caps`, `has_period`, `reliability_cap`; `Period.later_label`; `BadgeLater`, `ReliabilityCap`) |
| Periods | `pipeline/src/bluebird_pipeline/context.py` (`period_instances`) |
| Cap | `pipeline/src/bluebird_pipeline/gold/base.py` (`capped_confidence`, `Aggregator.result`) |
| Site | `web/src/lib/periods.ts` (`periodLabel`, `dayBadge`, `reliabilityCap`), `web/src/lib/format.ts`, `web/src/lib/stationPage.ts` (`noData`), `web/src/tiles/ranking/TileRanking.svelte`, `web/src/tiles/solo/TileSolo.svelte`, `web/src/tiles/parts/TileBack.svelte` |
| Tokens | `--when-weekend`, `--when-later`, `--when-weekend-ink` (`web/src/styles/tokens.css`) |
