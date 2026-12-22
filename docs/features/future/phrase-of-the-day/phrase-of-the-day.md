# Feature `phrase-of-the-day` — Phrase of the day

> ![Framing](../../badges/framing.svg) &nbsp; Added **2026-11-06** · Feasibility 🟢 · [All future features](../../future.md)

At the top of the [station page](../../current/station-page/station-page.md),
one sentence summing up the resort's day ("Demain, grand beau après
20 cm"), in French, English and Spanish. Set aside from the station page v1.

## At a glance

| | |
|---|---|
| State | framing: the need is clear, the approach is being chosen |
| Feasibility | 🟢: rules over existing values |
| Overlaps | the [Millésime](../../current/millesime/millesime.md)'s sentence |
| Next step | decide whether it is still wanted |

## Why

One sentence sums up a day better than 22 tiles.

## How it would work

- Rule-based templates over the station's KPIs, wording in config
  `{fr, en, es}`, never generated text (like the `verdicts`, invariant 27).
- A priority between KPIs picks the one or two facts worth a sentence.

## Open questions

- Priority between KPIs.
- Whether it is still needed: the Millésime's sentence already sums up the
  day.

## Next step

Decide whether it is still wanted.
