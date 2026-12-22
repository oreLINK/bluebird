# Features

Every feature of Bluebird, built or to come, each with its own page:
how it works, where it lives in the code, and what comes next for it.
Indicators (KPIs) have their own pages in [docs/kpi/](../kpi/README.md).

| Index | Holds | States |
|---|---|---|
| 🧭 [**current.md**](current.md) | 37 features in the code, one page each in [current/](current/) | ![Published](badges/published.svg) ![In test](badges/in-test.svg) ![In development](badges/in-development.svg) |
| 🔭 [**future.md**](future.md) | 36 features to come, one page each in [future/](future/) | ![Specification](badges/specification.svg) ![Framing](badges/framing.svg) ![Idea](badges/idea.svg) |

## Layout

```text
docs/features/
├── README.md                 this page: the layout and the page templates
├── current.md                index of the features in the code
├── future.md                 index of the features to come
├── badges/                   the state pills (hand-drawn SVG, no external service)
├── current/<feature-id>/
│   ├── <feature-id>.md       how the feature works, from config to screen
│   └── screenshots/          its pictures (390 px, light and dark, fr / en / es)
└── future/<feature-id>/
    └── <feature-id>.md       why, data, approach, open questions, next step
```

A feature id is kebab-case and stays the same when the feature moves from
`future/` to `current/` (the folder moves, links are updated in the same
task).

## The life of a feature

```mermaid
flowchart LR
  I["Idea"] --> F["Framing"] --> S["Specification"]
  S --> D["In development<br>(a branch)"] --> P["Published"]
  P -. hidden or turned off .-> T["In test"]
  T -. shown again .-> P
```

When a feature changes state ([AGENTS.md](../../AGENTS.md) §1), in the same
task: its row in the index (and the counts under its legend), the pill on its
page, its folder (`future/` → `current/` when the branch starts), and the
summaries of [PROJECT.md](../../PROJECT.md) "Available now" / "Coming next".

## The page of a current feature

Model: [current/alerts/alerts.md](current/alerts/alerts.md).

| Section | What goes in it |
|---|---|
| Title | ``# Feature `<id>` — Name``, then a quote line: state pill, **date added**, pull request, link back to [current.md](current.md) |
| Intro | two or three sentences: what the visitor gets |
| **At a glance** | a two-column table: where, configuration, logic, components, data, what is stored or sent, tests |
| **What the visitor sees** | screenshots in a table (390 px, mode and language in the caption), or KPI screenshots linked from `docs/kpi/` |
| **How it works** | a mermaid flowchart, then numbered steps from config to screen |
| **Configuration** | the YAML that drives it, when there is some |
| **Rules to keep** | the invariants of [CONTEXT.md](../../CONTEXT.md) §4 it depends on |
| **Edge cases** | loading, empty, refused, offline… when they matter |
| **Run and test** | the commands and tests that prove it works |
| **History** | dated steps and pull requests |
| **How to bring it back** | in test only: what turned it off and how to turn it on |
| **Limits and next** | known limits, links to its pages in [future/](future/) |
| **Code map** | file → role |

## The page of a future feature

Model: [future/resort-opening-status/resort-opening-status.md](future/resort-opening-status/resort-opening-status.md).

| Section | Specification | Framing | Idea |
|---|:---:|:---:|:---:|
| Title and quote line (pill, **date added**, feasibility 🟢 🟡 🔴, link to [future.md](future.md)) | ✓ | ✓ | ✓ |
| **At a glance** (state, feasibility, builds on, depends on, approval needed, next step) | ✓ | ✓ | ✓ |
| **Why** | ✓ | ✓ | |
| **What it would do** / **What the visitor would see** | ✓ | when useful | |
| **How it would work** (mermaid, steps, files to touch) | ✓ | ✓ | |
| **Data and approach** | | | ✓ |
| **Rules and constraints**, **Limits known** | ✓ | when useful | |
| **Open questions** | ✓ | ✓ | |
| **Next step** | ✓ | ✓ | ✓ |

A long plan goes in a folded `<details>` block.

## Writing for GitHub

- Pills are the SVGs of [badges/](badges/), linked with a relative path
  (`../../badges/<state>.svg` from a page).
- Dates in the index tables use non-breaking hyphens (U+2011) so they stay on
  one line on a phone.
- Two-column tables and short cells read well in the GitHub mobile app;
  long explanations go in lists under the table.
- Screenshots are taken at 390 px wide with a device pixel ratio of 2,
  through the Chrome DevTools protocol against `vite preview` with the
  demo payload and a frozen clock (CONTEXT.md §8 for the traps).

## Checks

`pipeline/tests/test_feature_docs.py` checks that every folder has its page
with the right title, that every page has one row in its index and the same
state pill as that row, that the index links resolve, and that every
picture a page shows exists.
