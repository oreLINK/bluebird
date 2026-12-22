# KPI `sunset_chance` — Sunset

> ![Published](../../../features/badges/published.svg) &nbsp; Added **2026-10-07** · PR #7 · [All current KPIs](../../current.md)
>
> Coucher de soleil · Sunset · Puesta de sol

The probability of a **visible sunset from the top of the ski area**, today
and tomorrow, with the sunset time. Bluebird computes the sunset time for
each resort, then counts the weather scenarios whose sky stays mostly clear
near the summit around that time.

This page follows the data from the source to the screen, then lists the
ideas for a v2. For the rules that apply to every KPI, see
[CONTEXT.md](../../../../CONTEXT.md); for the tile axes,
[TILES.md](../../../../TILES.md).

## At a glance

| | |
|---|---|
| Kind | `live`, refreshed every 6 hours (00:00, 06:00, 12:00, 18:00 Paris), November to May |
| Category / filter | Sky (Ciel) → Sky show (sunset, starry night) |
| Periods | `sunset` only: a day-grain period of its own (native window 06:00–22:00, shown until 22:00 since spring sunsets come after 18:00), today and tomorrow |
| Display | `percent`, with the sunset time as `note` (driver `sunset_time`, "17:41") |
| Sentence | `verdicts`, four bands (≤ 24 %, ≤ 49 %, ≤ 74 %, above) |
| Tiles | ranking `sunset` (`banner`, photo); station page `station_sunset` (`solo`, `effect: sunset`) |
| Home page | in the layout order (Sky), visibility floor 50 %, strong 90 % |
| Certified | no |

## The data journey

### 0. Configuration

`config/kpis.yaml` (`sunset_chance`): params `band: summit`,
`hours_before: 1`, `hours_after: 1`, `cloud_max_pct: 40`; drivers
`sunset_time`, `cloud_pct_p50`, `members`; the four `verdicts`.
`config/periods.yaml`: period `sunset` (native window 06:00–22:00).
`config/tiles.yaml`: `sunset` (ranking) and `station_sunset` (solo);
`config/layout.yaml`: `sunset` under Sky in `default`, `station_sunset` after
`station_sun` in `station`.

### 1. Bronze and silver — the ensemble

No source of its own: the Open-Meteo ensemble (`open_meteo_ensemble`,
`ecmwf_ifs025` 51 members + `icon_seamless` 40 members = 91 scenarios), read
from silver `ensemble_hourly` at the `summit` band (the station's summit
elevation), column `cloud_cover_pct` (total cloud cover, the whole air
column).

### 2. Gold — `gold/aggregator_sunset_chance.py`

1. `sunset_utc(day, lat, lon)` (`gold/_conditions.py`): the sunset time of
   the ski day at the resort (NOAA equations, standard refraction, **flat
   horizon**).
2. The window: the whole hour containing the sunset, `hours_before` hours
   before it and `hours_after` after it (Open-Meteo values describe the hour
   ending at their time, invariant 4).
3. Per scenario (`member_table`): the mean total cloud cover over the window.
4. Probability = the share of scenarios at `cloud_max_pct` (40 %) or less
   (`share`); drivers: the local sunset time, the median cover, the number
   of scenarios.

Only the `sunset` period is computed (`native_window`); the base class skips
periods already over.

### 3. Diamond

`DisplayerMassifDaily` publishes one ranking per period; the note driver
`sunset_time` travels with each item (`note`).

### 4. On the site

- **Ranking tile** `sunset` (`banner`, a photo of the leading resort): the
  podium of the massif; the full ranking shows the percentages only (the
  sunset time is left to the solo tile: one time per resort made the rows
  heavy).
- **Solo tile** `station_sunset` (`tiles/solo/TileSolo.svelte`): the
  percentage, the sentence of its band with the sunset time in it
  (`{note}` of the `verdicts`, filled by `verdictOf` with the `note`
  driver: "Coucher à 17:49, peut-être entre les nuages."), the
  reliability dots; swiped from today to tomorrow.
- **Effect** `sunset` ("Embrasement", `tiles/solo/tileSoloSunset.ts`, levels
  from `sceneOf('sunset', s)` in `tiles/solo/tileSoloScene.ts`): the sun sets
  in a col between two ranges seen from the top of the resort; the landscape
  is squeezed under the sentence (`HORIZON`). Band by band:

  | Band | Probability | Sentence (fr) | Scene |
  |---|---|---|---|
  | 1 | 0–24 % | Soleil couché à 17:49, sans doute derrière les nuages. | a grey deck over the summit, the sun only a glow, a thin light under the clouds |
  | 2 | 25–49 % | Coucher à 17:49, peut-être entre les nuages. | broken clouds lit from below, the sun piercing, soft crepuscular rays |
  | 3 | 50–74 % | Un beau coucher de soleil se profile à 17:49. | veils of pink cirrus, the sun on the crest, the faces catching fire |
  | 4 | 75–100 % | Coucher de soleil quasi assuré à 17:49 ! | a clear sky, the disc flattened and wavering, the faces on fire, glints, Venus |

  The mountains are made once per load from seeded midpoint displacement
  (`duskLandscape`): four ranges, the main one cut into facets (a spur from
  each peak, a gully from each col; the face right of a peak, turned to the
  setting sun, lit warm). Clouds are fractal value noise (`cloudTexture`),
  drawn once per tile size, periodic across so they drift without a seam.
  The shade of the Earth climbs the lit faces and comes back down (about
  32 s). Colours `--solo-dusk-*` (TILES.md §9): pastel in light mode (dark
  ink), deep in dark mode (white text); a veil `--solo-dusk-veil` under the
  text. Paused off screen, a still frame with reduced motion; the share
  image draws the same scene.

## Visuals

The solo tile at 390 px, Cauterets, bands 1 to 4 (values forced to 12, 38,
63 and 88 % over the demo payload):

| | Light | Dark |
|---|---|---|
| 1 | <img src="screenshots/solo-light-1.jpg" width="300" alt="Solo tile Sunset, 12 %, a grey overcast sky over the ranges, sentence: little chance of seeing the sun go down"> | <img src="screenshots/solo-dark-1.jpg" width="300" alt="Same tile in dark mode: a grey deck, the sun only a glow"> |
| 2 | <img src="screenshots/solo-light-2.jpg" width="300" alt="Solo tile Sunset, 38 %, broken clouds lit from below, rays from the sun above the col"> | <img src="screenshots/solo-dark-2.jpg" width="300" alt="Same tile in dark mode: broken clouds with orange undersides, crepuscular rays"> |
| 3 | <img src="screenshots/solo-light-3.jpg" width="300" alt="Solo tile Sunset, 63 %, pink cirrus, the sun on the crest, the faces of the peaks lit"> | <img src="screenshots/solo-dark-3.jpg" width="300" alt="Same tile in dark mode: pink cirrus, the sun sitting on the far crest"> |
| 4 | <img src="screenshots/solo-light-4.jpg" width="300" alt="Solo tile Sunset, 88 %, a clear sky, the sun flattened on the crest, sentence: a sunset all but certain"> | <img src="screenshots/solo-dark-4.jpg" width="300" alt="Same tile in dark mode: a clear sky on fire, the faces lit, Venus under the time badge"> |

The expanded tile (band 4):

| Light | Dark |
|---|---|
| <img src="screenshots/expanded-light-fr.jpg" width="300" alt="Expanded sunset tile in light mode: the scene in the header with 88 %, then the date, the description and four boxes"> | <img src="screenshots/expanded-dark-fr.jpg" width="300" alt="Expanded sunset tile in dark mode"> |

## Limits

- **Overhead, not on the horizon.** The cover is that of the grid cell of
  the summit, not of the sky to the west where the sun sets: a clear sky
  over the resort with a cloud bank on the horizon reads as a good sunset,
  and the other way round.
- **Every cloud counts the same.** Total cover mixes low, middle and high
  clouds: a few high cirrus (which make the finest sunsets) cost as much as
  a low deck, and a sea of clouds below the summit (a superb sunset from
  the top) counts as cloud.
- **Flat horizon.** The time ignores the ridges to the west, which hide the
  sun earlier.
- **Who is up there?** In winter the lifts close before the sun sets; the
  top is reached by those who stay up (huts, restaurants, sunset evenings)
  or ski touring.

## Ideas for a v2

Data and maths (the KPI):

1. **Look west.** Read the cloud cover where the light comes from: one or two
   points 30–80 km from the resort along the azimuth of the setting sun
   (about 240° in December, 290° in May), from the deterministic model
   (`forecast_hourly`, Météo-France AROME/ARPEGE) to spare the ensemble
   quota (every location weighs, CONTEXT.md §8). A visible sunset needs a
   clear horizon there, whatever the zenith.
2. **Split the clouds by layer.** Low, middle and high cover
   (`cloud_cover_low/mid/high`, deterministic models only: the ICON ensemble
   has no low cover). Low cloud at the summit or to the west blocks the sun;
   some high or middle cloud overhead lights up. Two readings could come out
   of it: *visible* (this KPI) and *spectacular* (a "sky on fire" score: a
   clear horizon + 20–60 % of high or middle cloud overhead).
3. **Sea of clouds.** Detect a cloud layer below the summit (low cover and
   humidity near saturation at the base band, dry air and clear sky at the
   summit, a temperature inversion between both) and count it as a **bonus**
   rather than cloud: a sunset over a sea of clouds is the best show there
   is from a summit. Needs a base band in the ensemble or the deterministic
   model at two elevations.
4. **Real horizon.** Compute each resort's horizon profile to the west from
   an elevation model (IGN RGE ALTI or Copernicus DEM 30 m) once, as
   reference data (`bluebird reference`), and give the true sunset time
   behind the ridges (often 10–30 min earlier) and the window around it.
5. **A finer window.** Weight the half hour before the sunset most, add the
   twenty minutes after for the afterglow, and use 15-minute data where the
   models give it (`minutely_15`).
6. **Haze and dust.** Saharan dust and aerosols (Open-Meteo air quality,
   no key) redden the sky but can veil the sun: a modifier for the
   *spectacular* reading.
7. **Calibrate.** Keep the day-to-day history (planned, CONTEXT.md §10) and
   compare with what was seen: satellite cloud at sunset, or webcam stills
   once a provider agrees (invariant 25). The planned Rewind KPI "Sunset
   evenings" would reuse the same rule over a past season.
8. **Where to watch it.** Say whether the top is reachable at that time
   (lift closing hours in config, evening openings), or offer a second
   viewpoint at the base of the resort.

The tile:

9. **The sun at the right place.** Set the sun's position along the crest by
   its azimuth of the day (further right in spring), and, on the expanded
   tile only, its height by the clock (the concept D of the design study),
   keeping the tile itself tied to the band.
10. **New layers when the data come.** A sea of clouds below the peaks
    (idea 3), a cloud bank on the western horizon (idea 1), the belt of
    Venus over the far range after the sunset.
11. **A sentence with the time.** "Coucher à 17:41, ciel dégagé" once the
    sentences can carry a driver (planned human KPI texts,
    [Human KPI texts](../../../features/future/human-kpi-texts/human-kpi-texts.md)).

## Code map

| File | Role |
|---|---|
| `pipeline/src/bluebird_pipeline/gold/aggregator_sunset_chance.py` | The probability, the sunset time and the drivers |
| `pipeline/src/bluebird_pipeline/gold/_conditions.py` | `sunset_utc` (NOAA) |
| `config/kpis.yaml`, `config/periods.yaml`, `config/tiles.yaml`, `config/layout.yaml` | KPI, `sunset` period, tiles, order |
| `web/src/tiles/solo/tileSoloSunset.ts` (+ test) | The "Embrasement" scene: landscape, clouds, sun, rays, colours |
| `web/src/tiles/solo/tileSoloScene.ts` (+ test) | `sceneOf('sunset', s)`: the amounts band by band; `SoloCanvas` draws `DuskScene` |
| `web/src/tiles/solo/TileSolo.svelte`, `web/src/lib/stationPage.ts` | The solo tile; `verdictOf` fills `{note}` with the sunset time |
| `web/src/styles/tokens.css` | `--solo-dusk-*` (light, dark) |
