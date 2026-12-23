# Feature `alerts` — Alerts

> ![Published](../../badges/published.svg) &nbsp; Added **2026-12-22** · PR #39 · [All current features](../../current.md)

Five alert families (avalanche, wind, access, visibility, cold), each read
from one live indicator with a warning and a danger threshold. They show as
a capsule of icons on the Spot page (for the resorts within reach; the
alerts take turns showing their name, the count in a badge) and on the station page
(the same capsule; a ski area also counts its stations concerned), and
open an expanded view of the tapped family on tap.

## At a glance

| | |
|---|---|
| Where | Spot page (resorts within reach), station page (one resort or ski area) |
| Configuration | `alerts` of `config/layout.yaml` (`Alerts`, `AlertFamily`, `_alert_errors` in `config.py`) |
| Logic | `web/src/lib/alerts.ts` (pure, tested) |
| Components | `tiles/alerts/AlertCapsule.svelte` (Spot and station), `AlertIcons.svelte`, `AlertsExpanded.svelte` |
| Data | the live KPIs of the payload, whole-day period of the chosen day |
| Stored / sent | nothing |
| Tests | `web/src/lib/alerts.test.ts` |

## What the visitor sees

| Spot page capsule (fr, light) | Expanded alert, Spot page (fr, light) | Station page capsule (fr, dark) |
|---|---|---|
| <img src="screenshots/alerts-capsule-light-fr.jpg" width="260" alt="Top of the Spot page: the capsule of five icons aligned left, Avalanche widened in red with its name and 12 in its corner, a thin line under it, access red with 19 in its corner, wind, visibility and cold grey"> | <img src="screenshots/alerts-expanded-light-fr.jpg" width="260" alt="Expanded view Avalanche: today, resorts within 3 h of Toulouse, one card 12 stations concernées with Danger, the advice and the list of resorts at level 4 or 3"> | <img src="screenshots/alerts-station-dark-fr.jpg" width="260" alt="Station page of Cauterets: under the photo the day toggle, then the capsule, Avalanche widened in red with its name and a thin line under it, access red, wind, visibility and cold grey"> |

| Expanded alert, station page (fr, light) | Expanded alert, ski area page (fr, light) |
|---|---|
| <img src="screenshots/alerts-station-expanded-light-fr.jpg" width="260" alt="Expanded view Avalanche of Cauterets: today, one card 4/5 with Danger, the advice, the gauge 1 to 5 marked at 4 and Aller à la tuile Risque d'avalanche"> | <img src="screenshots/alerts-area-expanded-light-fr.jpg" width="260" alt="Expanded view Avalanche of Grand Tourmalet: today, one card 2 stations concernées with Danger, the advice, the rows Barèges 4/5 and La Mongie 4/5, then Aller à la tuile Risque d'avalanche"> |

- Spot page, no heading: a glass capsule aligned left, one icon per
  family, a round in yellow (warning) or red (danger) with the number of
  resorts concerned, grey with no alert. The raised families take turns
  every 5 s: the round slowly widens to the full name ("Avalanche"), the
  count staying in its corner, a thin line fills under it, then it folds back as the
  next opens; still with reduced motion.
- Station page, no heading: the day toggle, then the same capsule for the
  resort, names only, no count. A ski area page has the capsule of the
  Spot page: its worst station sets the level, the number of its stations
  concerned is in the corner.
- Danger icons on the Spot cards.
- A tap opens the expanded view of that family alone (its name as the
  heading, the day and the place under it). Spot page: its advice and the
  resorts concerned; a row opens the station page and outlines that
  family's tile. Station page: the value, the level, the advice, then the
  gauge with its thresholds, the low-reliability note and "Aller à la
  tuile". Ski area page: as on the Spot page, the number of its stations
  concerned and each of them with its value (a row opens that station's
  page on the family's tile), then "Aller à la tuile".

## How it works

```mermaid
flowchart LR
  P["payload<br>live KPIs"] --> Q["alertQuantity<br>level, median or probability"]
  C["alerts in layout.yaml<br>thresholds"] --> L["levelOf<br>0 none · 1 warning · 2 danger"]
  Q --> L
  L --> S["spotAlerts<br>candidates, worst first"]
  L --> T["stationAlerts<br>a ski area = worst station"]
  S --> V["AlertCapsule<br>frontAlert, 5 s each"] --> X["AlertsExpanded"]
  T --> W["AlertCapsule<br>a ski area: its stations concerned"] --> X
```

| Family | KPI | Warning | Danger |
|---|---|---|---|
| Avalanche | [`avalanche_risk`](../../../kpi/current/avalanche_risk/avalanche_risk.md) (level) | 3 | 4 |
| Wind | [`lift_wind_chance`](../../../kpi/current/lift_wind_chance/lift_wind_chance.md) (km/h) | 45 | 70 |
| Access | [`chains_chance`](../../../kpi/current/chains_chance/chains_chance.md) (probability) | 25 % | 60 % |
| Visibility | [`whiteout_chance`](../../../kpi/current/whiteout_chance/whiteout_chance.md) (probability) | 50 % | 75 % |
| Cold | [`wind_chill_chance`](../../../kpi/current/wind_chill_chance/wind_chill_chance.md) (°C, lower is worse) | −15 | −28 |

1. `alertQuantity` reads the quantity the tile shows (scale level, median
   value, probability) on the whole-day period of the chosen day.
2. `levelOf` compares it with the family's thresholds; **low reliability
   lowers a danger to a warning**.
3. Spot page: `spotAlerts` over the candidates within reach, worst first,
   the count of resorts in a badge; station page: `stationAlerts` (a ski
   area takes its worst station for the level and lists its stations
   concerned, `rows`); the window writes the values as the tile does
   (`alertValue`).
4. `AlertCapsule` puts the raised families in front in turn
   (`frontAlert`, `ALERT_FRONT_MS`), only on screen and with two raised
   families or more.
5. `AlertsExpanded` opens in `TileExpanded` on the tapped family alone;
   from the Spot page or a ski area page a row leads to the station page
   (`ongo`, App `goToAlert`); from a station or ski area page "Aller à la
   tuile" outlines the solo tile (spotlight `{solo}`).

## Rules to keep

- Thresholds live in `config/layout.yaml`, never as constants in code.
- The capsule never leaves the screen: tighter below 390 px, the family in
  front shrinks last with an ellipsis; check the longest name in
  the three languages at 360 px after any change to its text.
- One live KPI with a `day` period per family; thresholds are steps of a
  `scale`, or in (0, 1] for `percent` / `levels` (validated).
- No alerts on the KPI view.
- The capsule's loop never runs off screen or with reduced motion; its
  timing is `ALERT_FRONT_MS`, never a second constant in CSS (`--front-ms`).
- Tokens `--alert-{none,warning,danger}-{bg,ink}`, set by `[data-alert]`.

## Edge cases

| Situation | Result |
|---|---|
| KPI without value (out of season, source down) | the family shows no alert for that resort |
| Danger with low reliability | shown as a warning |
| Ski area | its worst station sets the level; the badge and the window count and list its stations concerned |

## Run and test

```bash
cd web && npx vitest run src/lib/alerts.test.ts
```

## Limits and next

- Only our own indicators; no official weather vigilance yet →
  [Alerts v2](../../future/alerts-v2/alerts-v2.md).
- No alert outside the site (no push) →
  [Alerts on favourites](../../future/favourite-alerts/favourite-alerts.md),
  [Calendar alerts](../../future/calendar-alerts/calendar-alerts.md).

## Code map

| Part | File |
|---|---|
| Config model | `config.py` (`Alerts`, `AlertFamily`, `_alert_errors`) |
| Logic | `web/src/lib/alerts.ts` (`alertQuantity`, `levelOf`, `spotAlerts`, `stationAlerts`, `dangersOf`, `alertValue`, `frontAlert`, `ALERT_FRONT_MS`, `alertGauge`) |
| Components | `web/src/tiles/alerts/AlertCapsule.svelte`, `AlertIcons.svelte`, `AlertsExpanded.svelte` |
| Hosts | `PageSpot.svelte`, `PageStation.svelte`, `App.svelte` (`goToAlert`) |
| Tokens | `--alert-*` (`tokens.css`, `base.css`) |
| Docs | README.md "Alerts", PROJECT.md "Alerts" |
