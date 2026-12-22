# Future features

Every feature of Bluebird still to come, with how far it has been studied.
What exists today is in [current.md](current.md); future **indicators**
(KPIs) are in [PROJECT.md](../../PROJECT.md) "Future indicators" and get a
page in [docs/kpi/](../kpi/README.md) once built. How the pages are
written: [README.md](README.md).

| State | Meaning |
|---|---|
| ![Specification](badges/specification.svg) | What it does, its data, its approach in the code and its rules are written and decided; a branch could start (some wait for the owner's approval of an external service). |
| ![Framing](badges/framing.svg) | The need, the data and the feasibility are known; the solution still has open choices. |
| ![Idea](badges/idea.svg) | A line or two, not studied yet. |

**Feasibility**: 🟢 data already in the project or one more Open-Meteo
variable (no key) · 🟡 new open, free source (open data, API without key) ·
🔴 API key, scraping or agreement needed (the owner's approval first,
[AGENTS.md](../../AGENTS.md) §4; scraping must respect the site's terms).

As of 2026-12-22: **7** specified · **19** in framing · **10** ideas.

## Contents

Sorted by state, then by date added, newest first. Each name opens the feature's own page.

| Feature | State | Summary | Added |
|---|---|---|---|
| [Spot page v2](future/spot-road-times/spot-road-times.md) | ![Specification](badges/specification.svg) | Real road times instead of an estimate | 2026‑12‑20 |
| [Resort opening status](future/resort-opening-status/resort-opening-status.md) | ![Specification](badges/specification.svg) | Open lifts and pistes today | 2026‑12‑19 |
| [Tile effects on ranking tiles](future/ranking-tile-effects/ranking-tile-effects.md) | ![Specification](badges/specification.svg) | Falling snow, a sun glint on the rankings | 2026‑11‑06 |
| [Around me on the KPI page](future/around-me-kpi/around-me-kpi.md) | ![Specification](badges/specification.svg) | Rankings of the resorts within an hour | 2026‑11‑06 |
| [Webcam background](future/webcam-background/webcam-background.md) | ![Specification](badges/specification.svg) | The live webcam image in the tile | 2026‑11‑06 |
| [Animated KPI banners](future/animated-kpi-banners/animated-kpi-banners.md) | ![Specification](badges/specification.svg) | An animation when no free photo exists | 2026‑11‑05 |
| [A Rewind each season](future/rewind-each-season/rewind-each-season.md) | ![Specification](badges/specification.svg) | A season review every spring | 2026‑10‑04 |
| [Alerts v2](future/alerts-v2/alerts-v2.md) | ![Framing](badges/framing.svg) | Weather vigilance, rain on snow, UV, Spain | 2026‑12‑22 |
| [A better sunset](future/sunset-v2/sunset-v2.md) | ![Framing](badges/framing.svg) | Look west, tell clouds apart, real horizon | 2026‑12‑21 |
| [Spot page v3](future/favourite-alerts/favourite-alerts.md) | ![Framing](badges/framing.svg) | Alerts on your favourite resorts | 2026‑12‑20 |
| [More on the station page](future/station-page-more/station-page-more.md) | ![Framing](badges/framing.svg) | More tiles, an order per resort | 2026‑12‑17 |
| [Avalanche bulletin archive](future/avalanche-archive/avalanche-archive.md) | ![Framing](badges/framing.svg) | High danger days in the Rewinds | 2026‑11‑07 |
| [More moods](future/more-moods/more-moods.md) | ![Framing](badges/framing.svg) | Côté village, this weekend, own thresholds | 2026‑11‑06 |
| [Human KPI texts](future/human-kpi-texts/human-kpi-texts.md) | ![Framing](badges/framing.svg) | Every indicator explained like a friend | 2026‑11‑06 |
| [Offline mode](future/offline-mode/offline-mode.md) | ![Framing](badges/framing.svg) | The last refresh without network | 2026‑11‑06 |
| [Yesterday's verdict](future/yesterdays-verdict/yesterdays-verdict.md) | ![Framing](badges/framing.svg) | Forecast against what happened | 2026‑11‑06 |
| [Odds that move](future/odds-that-move/odds-that-move.md) | ![Framing](badges/framing.svg) | ↑ / ↓ since the previous refresh | 2026‑11‑06 |
| [Calendar alerts](future/calendar-alerts/calendar-alerts.md) | ![Framing](badges/framing.svg) | Subscribe to a resort or an indicator | 2026‑11‑06 |
| [Share a ranking tile and a view](future/share-ranking-and-view/share-ranking-and-view.md) | ![Framing](badges/framing.svg) | A ranking as an image, a link to the view | 2026‑11‑06 |
| [Phrase of the day](future/phrase-of-the-day/phrase-of-the-day.md) | ![Framing](badges/framing.svg) | One sentence sums up the resort's day | 2026‑11‑06 |
| [Place stories](future/place-stories/place-stories.md) | ![Framing](badges/framing.svg) | Full-screen highlights of the day | 2026‑11‑05 |
| [Alps and cross-border resorts](future/alps-and-cross-border/alps-and-cross-border.md) | ![Framing](badges/framing.svg) | More massifs, Spain and Andorra | 2026‑10‑07 |
| [Planned filter levels](future/filter-levels-v2/filter-levels-v2.md) | ![Framing](badges/framing.svg) | Activity, category, terrain | 2026‑10‑07 |
| [Weekend and week periods](future/weekend-periods/weekend-periods.md) | ![Framing](badges/framing.svg) | Forecasts for the weekend and the week | 2026‑10‑04 |
| [Probability calibration](future/probability-calibration/probability-calibration.md) | ![Framing](badges/framing.svg) | Our success rate, better percentages | 2026‑10‑04 |
| [Home page ordering v2](future/home-ordering-v2/home-ordering-v2.md) | ![Framing](badges/framing.svg) | Popularity and novelty in the score | 2026‑10‑04 |
| [Drag the lens across the tabs](future/drag-the-lens/drag-the-lens.md) | ![Idea](badges/idea.svg) | Drag the bar's lens, like iOS | 2026‑12‑19 |
| [AI connector (MCP)](future/ai-connector/ai-connector.md) | ![Idea](badges/idea.svg) | AI assistants ask Bluebird, much later | 2026‑11‑06 |
| [Ski area map](future/ski-area-map/ski-area-map.md) | ![Idea](badges/idea.svg) | A map of pistes and lifts | 2026‑10‑04 |
| [Comparator](future/comparator/comparator.md) | ![Idea](badges/idea.svg) | Two resorts side by side | 2026‑10‑04 |
| [Rewind calendar](future/rewind-calendar/rewind-calendar.md) | ![Idea](badges/idea.svg) | A timeline of the season | 2026‑10‑04 |
| [All Time data](future/all-time-data/all-time-data.md) | ![Idea](badges/idea.svg) | Ranks and records since 1950 | 2026‑10‑04 |
| [School holidays](future/school-holidays/school-holidays.md) | ![Idea](badges/idea.svg) | A crowd index | 2026‑10‑04 |
| [Slope aspect and steepness](future/slope-aspect/slope-aspect.md) | ![Idea](badges/idea.svg) | North faces keep powder longer | 2026‑10‑04 |
| [Value for money](future/value-for-money/value-for-money.md) | ![Idea](badges/idea.svg) | Lift pass price per km of pistes | 2026‑10‑04 |
| [7-day trend tile](future/seven-day-trend/seven-day-trend.md) | ![Idea](badges/idea.svg) | The trend of the coming week | 2026‑10‑03 |

---

## Constraints for every feature

No push notifications (no server: hosting stays on GitHub); no tracking
beyond the anonymous GoatCounter visit counter (see the Privacy page);
every new source declares its attribution in `config/sources.yaml` and
stays within its rate limits. An external service, an API key or a paid
dependency needs the owner's approval first ([AGENTS.md](../../AGENTS.md)
§4).

## About this file

- **Reference.** This index and [current.md](current.md) are the reference
  for the state and scope of every feature.
- **One folder per feature**: `future/<feature-id>/<feature-id>.md`. The
  page follows the template of
  [README.md](README.md#the-page-of-a-future-feature): ideas keep the short
  form, a specification gets the whole plan.
- **Moving up.** A feature moves up as it is studied (idea → framing →
  specification): its row and its page's pill change in the same task.
  When its branch starts, its folder moves to `current/` and its row to
  [current.md](current.md), in development ([AGENTS.md](../../AGENTS.md)
  §1).
- **Order**: specification, then framing, then idea; within a state, newest
  first by date added (when the feature was first written in the
  documentation).
- **Checked** by `pipeline/tests/test_feature_docs.py`.
