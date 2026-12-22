# Feature `header` — Header

> ![Published](../../badges/published.svg) &nbsp; Added **2026-10-03** · [All current features](../../current.md)

The ski goggle logo alone, centred at the top, its lens tinted by the phase
of the day in the resorts. No bar and no line: the page fades under it.
Scrolling down shrinks it into a Liquid Glass island; scrolling up brings it
back.

## At a glance

| | |
|---|---|
| Where | every view |
| Components | `AppHeader.svelte`, `AppLogo.svelte`, `AppLogoMark.svelte` |
| Logic | `web/src/lib/compactHeader.ts` (`nextScrollState`), `web/src/lib/timeOfDay.ts` (`dayPhase`), both tested |
| Tokens | `--header-h`, `--header-float-top`, `--logo-lens-<phase>-<1..3>`, `--hero-logo-*` |
| Tests | `web/src/lib/compactHeader.test.ts`, `timeOfDay.test.ts`, `brandIcons.test.ts` |

## What the visitor sees

| Shrunk on the KPI view (fr, light) | Station island (fr, dark) |
|---|---|
| <img src="screenshots/header-compact-light-fr.jpg" width="260" alt="The logo shrunk into a glass island above the floating row of pills"> | <img src="screenshots/header-station-dark-fr.jpg" width="260" alt="Station page scrolled: back button, the logo, and an island Pyrénées › Cauterets with the flag"> |

- **Lens**: peach and lavender at dawn (06:00), orange by day (09:00), pink
  and violet at dusk (17:00), deep blue at night (20:00), in the first
  massif's timezone.
- **KPI view**: the floating row of glass pills under the logo (place, day,
  filters), lifted with the island.
- **Station page**: the logo white over the photo until the page scrolls;
  a round back button on its left; once the name has scrolled away, an
  island with "massif › resort" and flags.

## How it works

1. `nextScrollState` shrinks after 12 px down below 96 px and grows after
   12 px up (the anchor is the lowest point while open, the highest while
   shrunk); App shares one `compact` with the [navigation bar](../navigation-bar/navigation-bar.md).
2. The header changes no height (fixed, transforms and opacity only), so
   the page never jumps (CONTEXT.md §8 "Folding header").
3. `PageStation` reports when its name crosses the line under the logo
   (`onheading`), and the island shows.

## Rules to keep

- The favicon and home-screen icons are copies of the day lens: change
  them together (CONTEXT.md §8 "Logo copies").
- Transforms and opacity only (`--ease-spring`, `--ease-out-soft`).

## History

| Date | Change |
|---|---|
| 2026-10-03 | Header with the logo |
| 2026-12-19 | Centred logo, the page fading under it, glass island (PRs #27, #29) |
| 2026-12-19 | Station island and back button |

## Code map

| Part | File |
|---|---|
| Header | `web/src/components/AppHeader.svelte` |
| Logo | `web/src/components/AppLogo.svelte`, `AppLogoMark.svelte`, `web/src/lib/timeOfDay.ts` |
| Scroll | `web/src/lib/compactHeader.ts` |
| Docs | README.md "Header, logo and language" |
