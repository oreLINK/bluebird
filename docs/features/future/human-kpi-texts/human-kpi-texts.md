# Feature `human-kpi-texts` — Human KPI texts

> ![Framing](../../badges/framing.svg) &nbsp; Added **2026-11-06** · Feasibility 🟢 · [All future features](../../future.md)

Warmer texts for every KPI without losing their information, written
natively in each language.

## At a glance

| | |
|---|---|
| State | framing: the need is clear, the approach is being chosen |
| Feasibility | 🟢: texts and fields |
| Builds on | `kpis.yaml` (description, `method`, `verdicts`), `TileBack` |
| Needs | the owner's choices on tone |
| Next step | the owner's choices on tone |

## Why

The descriptions and methods are exact but technical.

## What it would do

| Today | Tomorrow |
|---|---|
| A description | the skier's question: "Demain, neige fraîche et grand ciel bleu ?" |
| — | a practical tip: "Partez après 11 h, quand le soleil a ramolli la piste" |
| A percentage | a verdict in words beside it: "Foncez" / "Ça se tente" / "Pas cette fois" |
| The technical `method` | three plain steps, the technical text folded under "Détails techniques" |
| Reliability dots | "Les prévisions sont d'accord / hésitent / se contredisent" |
| Back labels | "En bref", "Quand ?", "Comment on le sait", "Peut-on s'y fier ?" |

Also the skier's vocabulary, a tone that follows the stakes, empty states
that talk, Rewind figures with telling comparisons.

## How it would work

1. New `{fr, en, es}` fields per KPI in `config/kpis.yaml` (`tagline`,
   `advice`, a plain `summary` beside `method`), validated like the `method`
   placeholders (invariant 17).
2. New labels in `lib/i18n/*.json`; `TileBack` with a folded technical
   section.
3. A short voice guide next to TILES.md §9.

The station page `verdicts` already exist.

## Open questions

- Tu or vous (the site says vous today), humour level.
- Order: back labels, descriptions and verdicts first.

## Next step

The owner's choices on tone.
