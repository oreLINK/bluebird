# Feature `spot-see-all` — "Tout voir" on the Spot rows

> ![In test](../../badges/in-test.svg) &nbsp; Added **2026-12-20** · PR #32 · turned off since 2026-12-24 · [All current features](../../current.md)

A "Tout voir" button in the head of each row of the
[Spot page](../spot-page/spot-page.md): it showed every resort of the row
in a grid of full cards (one column on a phone) instead of the top of the
row scrolled sideways, and "Voir moins" folded it back.

## At a glance

| | |
|---|---|
| State | code kept and tested; **turned off**: `spot.see_all: false`, the button is not drawn, each row is its top 10 |
| Configuration | `see_all` (default on) and `per_section` of `spot` in `config/layout.yaml` (`SpotPage` in `config.py`) |
| Logic | `web/src/lib/spot.ts` (`rowCards`: the cards shown and whether "Tout voir" is offered), tested |
| Component | `web/src/components/PageSpot.svelte` (`.see-all`, `opened`, `.row.all` grid) |
| Strings | `spot.seeAll`, `spot.seeLess` (fr, en, es) |
| Tests | `web/src/lib/spot.test.ts` (`rowCards`) |

## How it works

- `rowCards(cards, spot, opened)` returns the cards to draw and `seeAll`:
  true only when `see_all` is not `false` and the row has more cards than
  `per_section`.
- With `seeAll`, the row head shows the button (`aria-expanded`); opened,
  the row becomes an auto-fill grid of `--tile-spot-w` columns and its
  cards keep their small rank chip (no big rank number in the grid).
- Turned off, a row draws its first `per_section` cards (10), each with
  its big rank number, and nothing else.

## How to bring it back

1. Remove `see_all: false` from `spot` in `config/layout.yaml` (or set it
   to `true`).
2. Check a row opened and folded at 390 px and 1440 px, in the three
   languages.
3. Move this feature to "Published" in [current.md](../../current.md) and
   update the [Spot page](../spot-page/spot-page.md).

## Rules to keep

- The rows never compute their cards twice: `rowCards` is the only place
  that slices a row.
- The site reads the raw YAML: a missing `see_all` means on.

## Limits and next

- Turned off with the top 10 (2026-12-24): the rows end at their tenth
  resort, the rest of the range is reached from the KPI view.

## Code map

| Part | File |
|---|---|
| Config model | `pipeline/src/bluebird_pipeline/config.py` (`SpotPage.see_all`) |
| Logic | `web/src/lib/spot.ts` (`rowCards`) |
| Page | `web/src/components/PageSpot.svelte` |
| Docs | README.md "Spot page", PROJECT.md "The Spot page" |
