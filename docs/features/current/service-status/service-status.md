# Feature `service-status` — Service status and fallback

> ![Published](../../badges/published.svg) &nbsp; Added **2026-10-04** · PR #5 · [All current features](../../current.md)

Every refresh reports a state for each source, indicator and massif. A
page shows them. When an indicator cannot be recomputed, the site never
goes silent: the last valid values are kept for the periods still to come
and flagged with an orange clock.

## At a glance

| | |
|---|---|
| Where | `/status/` (Menu › État du service, with a state dot); the orange clock on tiles; "data from HH:MM" in expanded tiles |
| Pipeline | `report.py` (`StepReport`, states `ok`, `partial`, `stale`, `down`), `runner.py` (`run_gold_kpi`), `gold/base.py` (`read_gold`), `diamond/_status.py` |
| Output | `diamond/status.json` (schema 1), written once per refresh by `bluebird status` |
| Site | `web/src/lib/status.ts` (pure, tested), `PageStatus.svelte` (blocks `service_*` of `config/pages.yaml`), `tiles/parts/BadgeStale.svelte` |
| Tests | `pipeline/tests/` (runner, status), `web/src/lib/status.test.ts` |

## What the visitor sees

| Status page (fr, light) |
|---|
| <img src="screenshots/status-light-fr.jpg" width="260" alt="État du service: last refresh, Tout fonctionne, then each data source and transformation with Disponible"> |

- The last refresh and a summary ("Tout fonctionne"), then one line per
  source, transformation, indicator and massif with its state.
- On a tile whose values come from an earlier refresh: an orange clock left
  of the time badge; in the expanded tile, "data from HH:MM".

## How it works

```mermaid
flowchart LR
  J["CI jobs<br>bronze, silver, gold, diamond"] --> R["report files<br>one per unit"]
  R --> S["bluebird status<br>worst(), missing = down"]
  S --> F["status.json"]
  G["gold fails"] --> K["read_gold<br>rows of the last run,<br>periods still to come"]
  K --> D["diamond payload<br>stale values"]
```

1. Each job writes a report; a missing report counts as `down`.
2. A KPI that cannot be recomputed keeps the rows of its latest run for
   periods still to come, with their original `generated_at`
   (CONTEXT.md invariant 22).
3. An aggregator with `empty_ok` (the avalanche bulletin out of season)
   reports no result as `ok`.
4. The site compares each value's time with the payload's (`stale`) and
   hides ended periods on the status page.

## Rules to keep

- Fallback, never silence; every unit reports a state.
- `status.json` is built once, after every massif payload.

## Code map

| Part | File |
|---|---|
| Reports | `pipeline/src/bluebird_pipeline/report.py`, `runner.py` |
| Fallback | `pipeline/src/bluebird_pipeline/gold/base.py` (`read_gold`) |
| Status file | `pipeline/src/bluebird_pipeline/diamond/_status.py` |
| CI | `.github/workflows/refresh.yml` (`status` job), `scripts/ci/fetch-gh-pages-data.sh` |
| Site | `web/src/lib/status.ts`, `web/src/components/PageStatus.svelte`, `web/src/tiles/parts/BadgeStale.svelte` |
| Docs | README.md "Fallback and service status", PROJECT.md "Service status" |
