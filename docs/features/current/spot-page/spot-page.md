# Feature `spot-page` — Spot page

> ![Published](../../badges/published.svg) &nbsp; Added **2026-12-20** · PR #32 · [All current features](../../current.md)

The home page of the site. Instead of one ranking per indicator, it answers
one question: **where should I ski today (or tomorrow), within reach of
where I am?** It ranks the resorts within a longest drive from a starting
point (a city, or the device's position), picks a spot of the day, and
shows rows of photo cards.

This page explains how the feature works, from the configuration to the
screen. The rules that apply everywhere are in
[CONTEXT.md](../../../../CONTEXT.md).

## At a glance

| | |
|---|---|
| Where | `/` (tab **Spot**), the start page by default |
| Configuration | `spot` of `config/layout.yaml` (`SpotPage` in `config.py`, checked by `_spot_errors`) |
| Logic | `web/src/lib/spot.ts` (pure, tested) |
| Components | `PageSpot.svelte`, `PickerReach.svelte`, `PickerDay.svelte`, `tiles/alerts/AlertCapsule.svelte`, `tiles/spot/TileSpotHero.svelte`, `tiles/spot/TileSpot.svelte` |
| Data | the massif payload of the resort nearest the starting point (`latest.json`) |
| Stored on the device | `spot` (city id or `here`), `drive` (longest drive, minutes) |
| Sent anywhere | nothing: the position stays in memory for the visit |
| Tests | `web/src/lib/spot.test.ts` |

## What the visitor sees

| Top of the page (fr, light) | Rows of cards (en, dark) | Starting point menu (fr, light) |
|---|---|---|
| <img src="screenshots/spot-light-fr.jpg" width="240" alt="Spot page: the logo, the pill Toulouse ≤ 3 h and the day toggle, the alert capsule (Avalanche widened with its name, 12 in its corner), then the spot of the day Porté 89/100 premier cru with its chips and Voir la station"> | <img src="screenshots/spot-rows-dark-en.jpg" width="240" alt="Rows Best resorts and Closest with photo cards: rank, drive time, name, rating, medal and sentence"> | <img src="screenshots/spot-reach-light-fr.jpg" width="240" alt="Glass menu under the pill: Autour de moi, then the cities, Toulouse checked"> |

1. **Controls**: one glass pill "Toulouse · ≤ 3 h" opens a menu with the
   starting point ("Autour de moi" first, then the cities), a grid of
   longest drives (1 h to 8 h) and "Voir N stations"; beside it, the
   [day toggle](../day-toggle/day-toggle.md).
2. **Alerts**: no heading, a capsule of icons for the resorts within
   reach, the raised alerts taking turns to show their name, the count in
   a badge in the corner
   ([Alerts](../alerts/alerts.md)).
3. **Ton spot du jour**: the best Millésime once the drive is counted, its
   value and medal, its sentence, chips (fresh snow, sunshine, drive time),
   "Voir la station".
4. **Tes stations favorites**: a row of the
   [favourite resorts](../favourite-resorts/favourite-resorts.md), when
   there are some.
5. **Rows** of `spot.sections`: the best Millésime, powder, sunshine… and
   the closest resorts; cards scroll sideways, "Tout voir" shows them all.
6. At the bottom, one line says the drives are estimated.

## How it works

```mermaid
flowchart LR
  O["Starting point<br>city or position"] --> M["nearestMassif<br>payload to load"]
  O --> R["driveMinutes<br>reachOf (longest drive)"]
  M --> R
  R --> H["spotHero<br>value − drive penalty"]
  R --> S["spotRows<br>sections: by value or drive"]
  F["favourites"] --> V["spotFavorites"]
  H & S & V --> P["PageSpot.svelte"]
```

1. **Starting point.** A city of `spot.origins` or "Autour de moi"
   (`navigator.geolocation`, asked only when that row is tapped). The pref
   `spot` keeps the city id or the word `here`, never the position; a
   refusal goes back to the first city with a message.
2. **Massif.** `nearestMassif` picks the massif of the resort nearest the
   starting point; `App.svelte` loads its payload.
3. **Drives.** `driveMinutes` = `fixed_min` + km as the crow flies ×
   `road_factor` / `speed_kmh`, rounded to `round_min`. `reachOf` keeps the
   resorts within the longest drive (pref `drive`, one of `radius_options`,
   default `radius_min` 180); none within reach: the whole massif, marked
   `far`.
4. **Day.** `spotDays`: today until the hero KPI's whole day ends, then
   tomorrow; the day toggle picks one. Every value is the `day` period of
   its KPI.
5. **Spot of the day.** `spotHero`: best `hero.kpi` value − max(0, minutes −
   `free_min`) / `minutes_per_point` (only to choose; the real value is
   shown), with chips of `hero.reasons`.
6. **Rows.** `spotRows` builds each section: `sort: value` uses the KPI's
   `liveView` order (so values, bands, medals and sentences are the
   tiles'), `sort: drive` lists every resort by driving time.

## Configuration

| Key of `spot` (`config/layout.yaml`) | Role |
|---|---|
| `origins` | starting cities, `{fr, en, es}` names, lat / lon |
| `radius_min`, `radius_options` | default and choices of the longest drive (minutes) |
| `drive` | `speed_kmh`, `road_factor`, `fixed_min`, `round_min` of the estimate |
| `hero` | `kpi` (the Millésime), `reasons` (chips), `free_min`, `minutes_per_point` |
| `per_section`, `sections` | cards per row; each section's `kpi`, `sort` (`value` or `drive`), `icon`, title and subtitle |

## Rules to keep

- The position is never stored nor sent (only `here` is stored).
- Every section KPI is live with a `day` period; the hero KPI has a `value`
  display (validated).
- Cards use the same `liveView` as the tiles: no value is computed twice.
- A disabled KPI is left out silently.

## Edge cases

| Situation | Result |
|---|---|
| Position refused or unavailable | back to the first city, with a message |
| No resort within the longest drive | the whole massif, "the best rating in the range" |
| Today's whole day is over | the page shows tomorrow |
| A favourite beyond the drive | its card stays, drive chip highlighted |

## Run and test

```bash
cd web
npx vitest run src/lib/spot.test.ts
npm run dev        # then open http://localhost:5173/
```

## History

| Date | Change |
|---|---|
| 2026-12-20 | Spot page becomes the home page (PR #32); the KPI view moves to `/kpi/` |
| 2026-12-20 | Wider cards so names and sentences are no longer cut (PR #33) |
| 2026-12-21 | One glass pill with the starting point and the longest drive (PR #36) |
| 2026-12-22 | Alert squares, favourites row, day toggle (PR #39) |
| 2026-12-23 | Alerts as a capsule of icons taking turns, no heading; a tap shows that alert alone |
| 2026-12-23 | The count stays in the corner of the alert in front; the capsule fits narrow phones |

## Limits and next

- Drives are an estimate from the distance as the crow flies: wrong in
  valleys and over passes closed in winter →
  [Spot page v2: real road times](../../future/spot-road-times/spot-road-times.md).
- No alert when a favourite has a great day →
  [Alerts on favourites](../../future/favourite-alerts/favourite-alerts.md).

## Code map

| Part | File |
|---|---|
| Config model | `pipeline/src/bluebird_pipeline/config.py` (`SpotPage`, `_spot_errors`) |
| Logic | `web/src/lib/spot.ts` (`driveMinutes`, `nearestMassif`, `reachOf`, `readSpotRadius`, `spotDays`, `spotHero`, `spotRows`, `spotFavorites`) |
| Page | `web/src/components/PageSpot.svelte`, `PickerReach.svelte`, `AppMenu.svelte`, `AppMenuOption.svelte` |
| Cards | `web/src/tiles/spot/TileSpotHero.svelte`, `TileSpot.svelte` |
| Tokens | `--tile-spot-w`, `--tile-spot-h`, `--tile-spot-hero-h`, `--spot-shade` (`web/src/styles/base.css`) |
| Docs | README.md "Spot page", PROJECT.md "The Spot page" |
