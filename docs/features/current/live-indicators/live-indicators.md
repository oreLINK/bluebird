# Feature `live-indicators` — Live indicators

> ![Published](../../badges/published.svg) &nbsp; Added **2026-10-03** · [All current features](../../current.md)

The heart of the site: **22 live indicators** in six categories, plus the
[Millésime](../millesime/millesime.md), computed every 6 hours for each
resort and each period of today and tomorrow. Each indicator has its own
page in [docs/kpi/](../../../kpi/README.md), from its source to its tile;
this page gives the common frame.

## At a glance

| | |
|---|---|
| Categories | Snow (Neige), Snow quality (Glisse), Sky (Ciel), Comfort (Confort), Getting there (Accès), Safety (Sécurité) |
| Configuration | `config/kpis.yaml` (name, description, `method`, params, drivers, `periods`, `display`, `visibility`, `filters`) |
| Pipeline | one `gold/aggregator_<kpi>.py` per indicator, on the silver ensemble (and the avalanche bulletin) |
| Display | `value` (median of a driver), `levels` (Oui / Possible / Non), `scale` (an official level), `percent` |
| Site | `web/src/lib/kpiView.ts` (`liveView`): one view of a KPI for every tile |
| Index | [docs/kpi/README.md](../../../kpi/README.md) |

## What the visitor sees

| KPI view (fr, light) |
|---|
| <img src="../kpi-view/screenshots/kpi-home-light-fr.jpg" width="260" alt="KPI view with the Millésime and Bluebird tiles"> |

## How it works

```mermaid
flowchart LR
  S["silver<br>ensemble_hourly, avalanche_bulletin, snow_cover"] --> A["Aggregator.compute(ctx, ref, period)<br>one row per station × period"]
  A --> G["gold/kpis/date=…/kpi.parquet<br>probability, drivers, confidence"]
  G --> D["DisplayerMassifDaily<br>rankings per period"]
  D --> V["liveView(kpi, payload, slot)<br>after the display"]
```

1. Each aggregator computes a probability in [0, 1] (always, even for a
   value or levels display), drivers and a confidence, for every period not
   over (invariants 6 and 20).
2. The diamond payload ranks the stations per period and maps
   `confidence` to `reliability`.
3. `liveView` turns it into what tiles show: the value of the `display`,
   its band and tone, the reliability dots.

## Rules to keep

- Live and season KPIs never mix (`kind`, invariant 18).
- Every live KPI has a day-grain period (invariant 21) and a `visibility`
  block (invariant 26).
- `method` uses only `{param}` placeholders of its params (invariant 17).
- Bump an aggregator's `version` when its maths change.
- Every KPI has its page in `docs/kpi/current/` (checked by
  `pipeline/tests/test_kpi_docs.py`).

## History

| Date | Change |
|---|---|
| 2026-10-03 | First indicators: snowfall, powder |
| 2026-11-07 | Avalanche danger from the official bulletin (PR #17) |
| 2026-12-17 | Snow on the ground at the base and the top (PR #21) |
| 2026-12-20 | The Millésime (PR #31) |

## Limits and next

- Future indicators are listed in PROJECT.md "Future indicators"; each gets
  its KPI page once built.

## Code map

| Part | File |
|---|---|
| Config | `config/kpis.yaml`, `config.py` (`Kpi`, `KpiDisplay`) |
| Aggregators | `pipeline/src/bluebird_pipeline/gold/aggregator_*.py`, `gold/base.py`, `gold/_ensemble.py`, `gold/_conditions.py` |
| Payload | `pipeline/src/bluebird_pipeline/diamond/displayer_massif_daily.py`, `diamond/models.py` |
| Site | `web/src/lib/kpiView.ts` |
| Docs | [docs/kpi/](../../../kpi/README.md), PROJECT.md "Available indicators", README.md "KPI implementation notes" |
