# Feature `drag-the-lens` — Drag the lens across the tabs

> ![Idea](../../badges/idea.svg) &nbsp; Added **2026-12-19** · Feasibility 🟢 · [All future features](../../future.md)

Drag the glass lens of the [bottom bar](../../current/navigation-bar/navigation-bar.md) from tab to tab, like iOS.

## At a glance

| | |
|---|---|
| State | idea: not studied yet |
| Builds on | [Navigation bar](../../current/navigation-bar/navigation-bar.md) |

## Data and approach

- `AppNav.svelte`: the lens is placed by index (`--lens-at`, a third of the
  capsule each), never by measuring a tab (CONTEXT.md §8); a drag would set
  `--lens-at` from the pointer and snap to the nearest tab on release.
- Still with reduced motion; the tabs stay real links for the keyboard.

## Next step

Frame it when it is chosen: why, data, approach, open questions.
