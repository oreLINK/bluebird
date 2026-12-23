# Feature `alerts` — Alerts

> ![Published](../../badges/published.svg) &nbsp; Added **2026-12-22** · PR #39 · [All current features](../../current.md)

Five alert families (avalanche, wind, access, visibility, cold), each read
from one live indicator with a warning and a danger threshold. They show as
a capsule of icons on the Spot page (for the resorts within reach; the
alerts take turns showing their name and count) and as coloured squares on
the station page (for the resort), and open an expanded view on tap.

## At a glance

| | |
|---|---|
| Where | Spot page (resorts within reach), station page (one resort or ski area) |
| Configuration | `alerts` of `config/layout.yaml` (`Alerts`, `AlertFamily`, `_alert_errors` in `config.py`) |
| Logic | `web/src/lib/alerts.ts` (pure, tested) |
| Components | `tiles/alerts/AlertCapsule.svelte` (Spot), `AlertSquares.svelte` (station), `AlertIcons.svelte`, `AlertsExpanded.svelte` |
| Data | the live KPIs of the payload, whole-day period of the chosen day |
| Stored / sent | nothing |
| Tests | `web/src/lib/alerts.test.ts` |

## What the visitor sees

| Spot page capsule (fr, light) | Expanded alert, Spot page (fr, light) | Station page squares (fr, dark) |
|---|---|---|
| <img src="screenshots/alerts-capsule-light-fr.jpg" width="260" alt="Top of the Spot page: the capsule of five icons aligned left, Avalanche widened in red with its name and 12, a thin line under it, access red with 19 in its corner, wind, visibility and cold grey"> | <img src="screenshots/alerts-expanded-light-fr.jpg" width="260" alt="Expanded view Avalanche: today, resorts within 3 h of Toulouse, one card 12 stations concernées with Danger, the advice and the list of resorts at level 4 or 3"> | <img src="screenshots/alerts-station-dark-fr.jpg" width="260" alt="Station page of Cauterets: the Alertes heading with the day toggle, five squares, avalanche and access in red"> |

- Spot page, no heading: a glass capsule aligned left, one icon per
  family, a round in yellow (warning) or red (danger) with the number of
  resorts concerned, grey with no alert. The raised families take turns
  every 5 s: the round slowly widens to the full name and count
  ("Avalanche · 12"), a thin line fills under it, then it folds back as the
  next opens; still with reduced motion.
- Station page: five squares, green "no alert", yellow or red.
- Danger icons on the Spot cards.
- A tap opens the expanded view. Spot page: that family alone (its name as
  the heading, its advice, the resorts concerned; a row opens the station
  page and outlines that family's tile). Station page: a summary, one card
  per family (gauge, thresholds, low-reliability note, "Aller à la
  tuile").

## How it works

```mermaid
flowchart LR
  P["payload<br>live KPIs"] --> Q["alertQuantity<br>level, median or probability"]
  C["alerts in layout.yaml<br>thresholds"] --> L["levelOf<br>0 none · 1 warning · 2 danger"]
  Q --> L
  L --> S["spotAlerts<br>candidates, worst first"]
  L --> T["stationAlerts<br>a ski area = worst station"]
  S --> V["AlertCapsule<br>frontAlert, 5 s each"] --> X["AlertsExpanded"]
  T --> W["AlertSquares"] --> X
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
   with counts (`levelCounts`); station page: `stationAlerts` (a ski area
   takes its worst station, "par La Mongie").
4. Spot page: `AlertCapsule` puts the raised families in front in turn
   (`frontAlert`, `ALERT_FRONT_MS`), only on screen and with two raised
   families or more.
5. `AlertsExpanded` opens in `TileExpanded`; from the Spot page on the
   tapped family alone, a row leading to the station page (`ongo`); from
   the station page with every family, "Aller à la tuile" outlining the
   solo tile (App `goToAlert`, spotlight `{solo}`).

## Rules to keep

- Thresholds live in `config/layout.yaml`, never as constants in code.
- One live KPI with a `day` period per family; thresholds are steps of a
  `scale`, or in (0, 1] for `percent` / `levels` (validated).
- `short` names of 6 characters at most (validated).
- No alerts on the KPI view.
- The capsule's loop never runs off screen or with reduced motion; its
  timing is `ALERT_FRONT_MS`, never a second constant in CSS (`--front-ms`).
- Tokens `--alert-{none,warning,danger}-{bg,ink}`, set by `[data-alert]`.

## Edge cases

| Situation | Result |
|---|---|
| KPI without value (out of season, source down) | the family shows no alert for that resort |
| Danger with low reliability | shown as a warning |
| Ski area | its worst station, named |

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
| Logic | `web/src/lib/alerts.ts` (`alertQuantity`, `levelOf`, `spotAlerts`, `stationAlerts`, `dangersOf`, `levelCounts`, `frontAlert`, `ALERT_FRONT_MS`, `alertGauge`) |
| Components | `web/src/tiles/alerts/AlertCapsule.svelte`, `AlertSquares.svelte`, `AlertIcons.svelte`, `AlertsExpanded.svelte` |
| Hosts | `PageSpot.svelte`, `PageStation.svelte`, `App.svelte` (`goToAlert`) |
| Tokens | `--alert-*` (`tokens.css`, `base.css`) |
| Docs | README.md "Alerts", PROJECT.md "Alerts" |
