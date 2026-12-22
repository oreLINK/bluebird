# Feature `forecast-chart` — Forecast chart of the expanded solo tile

> ![In test](../../badges/in-test.svg) &nbsp; Added **2026-12-17** · PR #20 · not shown since 2026-12-19 · [All current features](../../current.md)

"Toute la prévision": in the expanded solo tile, the whole forecast of the
indicator for the resort, slot by slot or day by day, with the thresholds
of its bands and the chosen period marked.

## At a glance

| | |
|---|---|
| State | code kept and tested; **not shown**: `ChartForecast` is no longer mounted; the tile option `chart` stays validated |
| Configuration | tile option `chart` (`columns`, `range`, `timeline`, `rings`, `{kind: profile, low, high, limit}`), validated by `_chart_errors` in `config.py` |
| Logic | `web/src/lib/zoomChart.ts` (pure, tested) |
| Components | `web/src/tiles/solo/charts/` (`ChartForecast`, `ChartValue`, `ChartTimeline`, `ChartRings`, `ChartProfile`) |
| Tests | `web/src/lib/zoomChart.test.ts` |

## How it works

| Kind | For | Draws |
|---|---|---|
| `columns` | snow, summit wind | median columns with a p10–p90 whisker |
| `range` | wind chill | p10–p90 bar and median dot |
| `timeline` | sunshine | each day along its hours, slots filled by the `verdict_driver` share |
| `rings` | bluebird | one ring per day with the drivers that have a unit |
| `profile` | avalanche | the resort's mountain split at the bulletin's elevation limit, official colours |

`chartPoints` builds the points (p10–p90, local hours), `chartRefs` the
reference lines from `display.bands` only, `chartScale` nice ticks; marks
and day captions are buttons that choose the period shown on top.

## How to bring it back

1. Decide which data are truly useful per KPI (the open question).
2. Mount `ChartForecast` again in `TileSoloExpanded.svelte`.
3. Move this feature to "Published" in [current.md](../../current.md).

## Rules to keep

- Reference lines from the KPI's `display.bands` only; the chosen period is
  a tinted band, never a fade of the others (invariant 27).
- A `levels` display has no chart (CONTEXT.md §8).

## Code map

| Part | File |
|---|---|
| Logic | `web/src/lib/zoomChart.ts` |
| Charts | `web/src/tiles/solo/charts/` |
| Validation | `config.py` (`_chart_errors`) |
| Docs | CONTEXT.md §2, README.md "Station page" |
