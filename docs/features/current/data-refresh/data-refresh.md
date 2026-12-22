# Feature `data-refresh` — Refresh every 6 hours

> ![Published](../../badges/published.svg) &nbsp; Added **2026-10-03** · [All current features](../../current.md)

The data pipeline that feeds the site. Four times a day (00:00, 06:00,
12:00 and 18:00 Paris, November to May) GitHub Actions fetch the forecasts,
compute every indicator for every resort and period, and publish small JSON
files on the `gh-pages` branch. No server, no database.

## At a glance

| | |
|---|---|
| Workflow | `.github/workflows/refresh.yml`: plan → bronze[source] → silver[source] → gold[KPI] → diamond[massif] → status → publish |
| Layers | bronze (`Extractor*`, raw), silver (`Transformer*`, canonical), gold (`Aggregator*`, KPIs), diamond (`Displayer*`, site JSON) |
| Sources | `config/sources.yaml` (Open-Meteo ensembles, Météo-France BRA…) |
| Output | `gh-pages/data/`: gold Parquet, `diamond/<massif>/latest.json`, `manifest.json`, `status.json` |
| CLI | `bluebird run`, `plan`, `status`, `demo` |
| Tests | `pipeline/tests/` (pytest) |

## How it works

```mermaid
flowchart LR
  P["plan<br>run id, units"] --> B["bronze<br>one job per source"]
  B --> S["silver<br>one job per source"]
  S --> G["gold<br>one job per KPI"]
  G --> D["diamond<br>one job per massif"]
  D --> T["status"]
  T --> U["publish<br>gh-pages/data/"]
```

1. `plan` chooses the run id and lists the units (CI matrices); jobs share
   that run id, never their own clock (invariant 23).
2. Bronze stores raw answers (one grouped request per source, invariant
   19); silver writes canonical Parquet (UTC, m, °C, mm, cm, km/h).
3. Gold computes each KPI per station and period not over; diamond writes
   one payload per massif; `status` writes `status.json`.
4. `publish` commits gold, diamond and status through
   `scripts/ci/publish-gh-pages.sh`, the only writer of `gh-pages`.
5. Jobs restore the published data first (`fetch-gh-pages-data.sh`), for
   the fallback ([Service status](../service-status/service-status.md)).

## Rules to keep

- Never fetch live data for a past date (invariant 10).
- Reference data and season archives are never fetched by the daily run
  (invariants 13 and 18).
- GitHub cron is UTC: one line per Paris offset (CONTEXT.md §8).
- The ski day starts at 06:00; the 00:00 run belongs to the previous ski
  day.

## Run and test

```bash
cd pipeline
uv run pytest
uv run bluebird run --layer bronze      # live, today only
uv run bluebird demo                    # synthetic data for the site
```

## Limits and next

- No history of past forecasts →
  [Yesterday's verdict](../../future/yesterdays-verdict/yesterdays-verdict.md).

## Code map

| Part | File |
|---|---|
| Runner | `pipeline/src/bluebird_pipeline/runner.py`, `context.py`, `registry.py`, `cli.py` |
| Layers | `pipeline/src/bluebird_pipeline/bronze/`, `silver/`, `gold/`, `diamond/` |
| Storage | `pipeline/src/bluebird_pipeline/storage/` |
| CI | `.github/workflows/refresh.yml`, `.github/actions/setup-pipeline/`, `scripts/ci/` |
| Docs | README.md "The refresh workflow", "Data model"; PROJECT.md "Update schedule" |
