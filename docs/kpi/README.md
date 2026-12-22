# KPIs

Every indicator of Bluebird, computed today or to come, each with its own
page: where its data come from, how it is computed, how it is shown. The
features that show them (tiles, pages, filters) are in
[docs/features/](../features/README.md).

| Index | Holds | States |
|---|---|---|
| 📊 [**current.md**](current.md) | 29 KPIs of `config/kpis.yaml`, one page each in [current/](current/) | ![Published](../features/badges/published.svg) ![In test](../features/badges/in-test.svg) ![In development](../features/badges/in-development.svg) |
| 🔭 [**future.md**](future.md) | 73 indicators to come, one page each in [future/](future/) | ![Specification](../features/badges/specification.svg) ![Framing](../features/badges/framing.svg) ![Idea](../features/badges/idea.svg) |

## Layout

```text
docs/kpi/
├── README.md                 this page: the layout and the page templates
├── current.md                index of the KPIs computed today
├── future.md                 index of the indicators to come
├── current/<kpi_id>/
│   ├── <kpi_id>.md           from the source to the tile
│   └── screenshots/          the tile formats that can show it, front and back
└── future/<kpi_id>/
    └── <kpi_id>.md           question, data, approach, open questions
```

The state pills are shared with the features: [docs/features/badges/](../features/badges/).
A KPI id is snake case, as in `config/kpis.yaml` (`_chance` for a
probability, `season_` for a Rewind, `history_` planned for All Time). A
future KPI's id is a proposal; it is fixed when it joins `config/kpis.yaml`,
and its folder moves from `future/` to `current/` then.

## The life of a KPI

```mermaid
flowchart LR
  I["Idea"] --> F["Framing"] --> S["Specification"]
  S --> D["In development<br>(a branch)"] --> P["Published"]
  P -. tiles hidden .-> T["In test"]
  T -. shown again .-> P
```

When a KPI changes state ([AGENTS.md](../../AGENTS.md) §1), in the same task:
its row in the index (and the counts under its legend), the pill on its page,
its folder (`future/` → `current/` when it is built, the page then rewritten
on the model of a current KPI), and [PROJECT.md](../../PROJECT.md)
"Available indicators" / "Future indicators".

## The page of a current KPI

Model: [current/avalanche_risk/avalanche_risk.md](current/avalanche_risk/avalanche_risk.md).

| Section | What goes in it |
|---|---|
| Title | ``# KPI `<kpi_id>` — Name``, then a quote: state pill, **date added**, pull request, link back to [current.md](current.md); the name in French, English and Spanish |
| Intro | what the KPI answers, in two or three sentences |
| **At a glance** | kind and refresh, category and filter, periods, display, tile, home page, source, licence |
| **The data journey** | a mermaid flowchart (bronze → silver → gold → diamond → site), then one numbered section per step: configuration, request, parsing, maths, periods, display, tiles, back, home page |
| **Visuals** | screenshots in `screenshots/`: the tile formats able to show it by size (a format that cannot in grey and struck through), front and back, the station page |
| **Alerts** | when it feeds an alert family |
| **Failures and edge cases** | a source down, no bulletin, out of season |
| **Run and test** | commands and tests |
| **Limits** | what it does not know, ideas for a v2 |
| **Code map** | file → role |

## The page of a future KPI

Model: [future/rain_chance/rain_chance.md](future/rain_chance/rain_chance.md).

| Section | Specification | Framing | Idea |
|---|:---:|:---:|:---:|
| Title and quote (pill, **date added**, feasibility 🟢 🟡 🔴, link to [future.md](future.md)) | ✓ | ✓ | ✓ |
| The question it answers (as in PROJECT.md) | ✓ | ✓ | ✓ |
| **At a glance** (state, ⭐, category, kind, for whom, feasibility, proposed id, related, next step) | ✓ | ✓ | ✓ |
| **Why** | ✓ | ✓ | |
| **Data** | ✓ | ✓ | |
| **How it would work** (aggregator, display, periods) | ✓ | ✓ | |
| **Rules to keep** | ✓ | ✓ | |
| **Open questions** | ✓ | ✓ | |
| **Next step** | ✓ | ✓ | in At a glance |
| **Data and approach** | | | ✓ |

## Checks

`pipeline/tests/test_kpi_docs.py` checks that every KPI of `config/kpis.yaml`
has its page in `current/` and one row in [current.md](current.md) (and
nothing else is there), that its pill says published when its tiles are
shown and in test when they are hidden, that every future page has one row
in [future.md](future.md) and an id unused in `config/kpis.yaml`, that the
page's pill matches its row, and that every picture a page shows exists.
