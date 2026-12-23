# Feature `design-and-accessibility` — Design and accessibility

> ![Published](../../badges/published.svg) &nbsp; Added **2026-11-06** · PR #10 · [All current features](../../current.md)

The look of the site, design **"Nuit étoilée"**: midnight and electric
blue, Liquid Glass cards with an opaque fallback, the Sora typeface, a plain
background, mobile first. And the accessibility rules every part follows.

## At a glance

| | |
|---|---|
| Reference | [TILES.md §9](../../../../TILES.md) (palette, type scale, sizes, glass recipes) |
| Tokens | `web/src/styles/tokens.css` (role colours light and dark, fonts, glass, radii, time badge tones) |
| Base | `web/src/styles/base.css` (cards, tile sizes, image tokens, navigation sizes, motion) |
| Fonts | `@fontsource-variable/sora` (titles and values 700, text 400–600), Barlow Semi Condensed ExtraBold Italic for the logo only; self-hosted, imported in `main.ts` |

## What the visitor sees

| Light (fr) | Dark (en) |
|---|---|
| <img src="../kpi-view/screenshots/kpi-home-light-fr.jpg" width="260" alt="KPI view in light mode"> | <img src="../kpi-view/screenshots/kpi-home-dark-en.jpg" width="260" alt="KPI view in dark mode"> |

- Glass cards, podium rows and chips; radius 24 px; no stripes; no
  background animation.
- Light and dark follow the device unless the visitor chooses one
  ([Languages and appearance](../languages-and-appearance/languages-and-appearance.md)).

## Rules to keep

- Components use role tokens from `tokens.css`, never raw colours
  (invariant 14).
- Text contrast ≥ 4.5:1 (`--ink*`, `--pill-*`, `--status-*`; `--prob-*` for
  bars only); marks on photos use the white text colour.
- Real `<button>`s with `aria-*` state; screen-reader summaries of tiles
  (`tiles/summary.ts`).
- `prefers-reduced-motion`: still frames, fades instead of morphs;
  `prefers-reduced-transparency`: opaque glass.
- Fonts and photos are self-hosted (invariant 15).
- Checked on a 390 px viewport, light and dark, in French, English and
  Spanish (AGENTS.md §5).

## History

| Date | Change |
|---|---|
| 2026-11-06 | Design rework (PR #10) |
| 2026-12-19 | Design "Nuit étoilée", Liquid Glass, Sora everywhere |
| 2026-12-23 | Full resort names; a name too long scrolls in a loop (`TileMarquee`), still with reduced motion |

## Code map

| Part | File |
|---|---|
| Tokens | `web/src/styles/tokens.css` |
| Base styles | `web/src/styles/base.css` |
| Fonts | `web/src/main.ts` |
| Transitions | `web/src/lib/transitions.ts` (`motion()`) |
| Docs | TILES.md §9, README.md "Design and accessibility" |
