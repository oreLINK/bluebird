# Feature `navigation-bar` — Navigation bar and desktop rail

> ![Published](../../badges/published.svg) &nbsp; Added **2026-12-19** · PR #29 · [All current features](../../current.md)

A Liquid Glass capsule at the bottom of the phone screen with three tabs,
**Spot**, **KPI** and **Menu**, and a round search button beside it. A glass
lens slides between the tabs. From 1024 px wide it becomes a rail on the
left.

## At a glance

| | |
|---|---|
| Where | every view |
| Component | `web/src/components/AppNav.svelte` |
| Routes | `TAB_ROUTES`, `tabOf`, `tabTap` of `web/src/lib/routes.ts` |
| Shared state | `compact` (from App, with the header's island), `typing` |
| Tokens | `--nav-glass`, `--nav-active`, `--nav-lens-rim`, `--nav-shadow`, `--nav-h`, `--rail-w` |
| Tests | `web/src/lib/routes.test.ts`, `compactHeader.test.ts` |

## What the visitor sees

| Bar on a phone (fr, light) | Shrunk while scrolling (fr, dark) |
|---|---|
| <img src="screenshots/nav-light-fr.jpg" width="260" alt="Bottom bar: Spot, KPI (selected under the glass lens), Menu, and a round search button"> | <img src="screenshots/nav-compact-dark-fr.jpg" width="260" alt="The bar shrunk to the current tab and a smaller search button"> |

| Rail on a wide screen (fr, light) |
|---|
| <img src="screenshots/rail-light-fr.jpg" width="520" alt="Desktop: a glass rail on the left with search, Spot, KPI, Menu and a fold button, the tiles on the right"> |

- A tap moves the lens with a lift, a stretch and a settle; the new icon
  pops. A tap on the current tab leads back to the tab's own view, or
  scrolls smoothly to the top when already there.
- Scrolling down shrinks the bar to the current tab and a smaller search;
  scrolling up brings it back.
- Hidden while typing in the search on a touch screen.
- Desktop: search with ⌘K / Ctrl K, the three tabs and a fold button
  (icons only).

## How it works

1. `tabOf(view, from)` gives the tab of a view (a station page keeps the
   tab it was opened from; the list of resorts and favourites belong to
   Menu).
2. The lens is placed by index (`--lens-at`, a third of the capsule each),
   never by measuring a tab (CONTEXT.md §8).
3. `bubble` animates the lens with the Web Animations API; `press`
   squeezes it on the current tab.
4. App draws the bar outside the inert page (`.nav-layer`), above a Menu
   page sheet on a phone, inert under the expanded tiles.

## Rules to keep

- Still with reduced motion, opaque with reduced transparency.
- A fourth tab means changing the lens width.

## Run and test

```bash
cd web && npx vitest run src/lib/routes.test.ts src/lib/compactHeader.test.ts
```

## Limits and next

- [Drag the lens across the tabs](../../future/drag-the-lens/drag-the-lens.md), like iOS.

## Code map

| Part | File |
|---|---|
| Bar and rail | `web/src/components/AppNav.svelte` |
| Routes | `web/src/lib/routes.ts` (`NavTab`, `TAB_ROUTES`, `tabOf`, `tabTap`) |
| Scroll state | `web/src/lib/compactHeader.ts` (`nextScrollState`) |
| Host | `web/src/App.svelte` (`.nav-layer`) |
| Docs | README.md "Navigation bar and views", PROJECT.md "The navigation bar" |
