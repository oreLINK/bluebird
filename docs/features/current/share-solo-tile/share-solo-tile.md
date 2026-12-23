# Feature `share-solo-tile` — Share a solo tile as an image

> ![Published](../../badges/published.svg) &nbsp; Added **2026-12-19** · PR #23 · [All current features](../../current.md)

Every solo tile of the station page has a share button. It makes an image
of the panel shown, **on the device**, as a post (4:5) or a story (9:16),
and hands it to the system share sheet (or downloads it). Nothing is sent
to a server.

## At a glance

| | |
|---|---|
| Where | bottom right of every solo tile with a value |
| Components | `tiles/solo/TileSoloShare.svelte` (button and menu), `tiles/solo/tileSoloShareRender.ts` (drawing) |
| Logic | `web/src/lib/shareImage.ts` (pure, tested) |
| Output | a 1080 px wide JPEG/PNG, shared with `navigator.share` or downloaded |
| Tests | `web/src/lib/shareImage.test.ts` |

## What the visitor sees

| Post 4:5 (fr, dark) | Post 4:5, Millésime (fr, light) | Story 9:16 (en, dark) |
|---|---|---|
| <img src="../../../kpi/current/avalanche_risk/screenshots/share-post-dark-fr.jpg" width="240" alt="Share image of the avalanche level 4 at Cauterets"> | <img src="../../../kpi/current/millesime/screenshots/share-post-light-fr.jpg" width="240" alt="Share image of a Millésime rating with its medal"> | <img src="../../../kpi/current/millesime/screenshots/share-story-dark-en.jpg" width="240" alt="Story image in English, dark mode"> |

- A tap opens a Liquid Glass menu growing out of the button: Publication,
  Story; a status line while the image is drawn.
- If the browser refuses because the tap is too old, a "Partager" button
  shares at once on a new tap.

## How it works

```mermaid
flowchart LR
  B["share button<br>popover menu"] --> R["renderShare(host, content)<br>canvas 1080 px"]
  R --> S["the tile's scene<br>SoloCanvas at SCENE_SCALE 3"]
  R --> I["icons, logo<br>svgImage with computed colours"]
  R --> F{"canShare(files)?"}
  F -->|yes| N["navigator.share"]
  F -->|no| D["download"]
```

1. `renderShare` reads the tile's tokens (appearance, `data-scale`), waits
   for the fonts, draws the effect at the tile's proportions, then the
   logo, the resort and massif, the KPI, value, sentence, time badge with
   the exact date, reliability, site address and sources (a `certified`
   KPI adds the issue date of its official source to every source line,
   `withIssue` of `lib/official.ts`, as the Licence Ouverte asks).
2. Icons, rosette and logo are mounted off screen and drawn as SVG images
   with their computed colours (`svgImage`); CSS gradients and shadows are
   turned into canvas ones (`cssGradient`, `gradientLine`, `cssShadow`).
3. A toned band (Millésime) shows the value in its metal with its medal.

## Rules to keep

- The menu positions from `offsetWidth` / `offsetHeight`, never the
  animated box; it sets its own `color`, `font` and `text-shadow`.
- Never retry `navigator.share` without a new tap (`NotAllowedError`).
- The issue date is stamped on every source line, so the line drawn or
  shrunk to fit still carries it (the licence name may drop first).
- See CONTEXT.md §8 for the headless Chrome share sheet and the menu that
  closes on scroll.

## Run and test

```bash
cd web && npx vitest run src/lib/shareImage.test.ts
```

## Limits and next

- Ranking tiles cannot be shared yet, nor a link to the same view →
  [Share a ranking tile and a view](../../future/share-ranking-and-view/share-ranking-and-view.md).

## Code map

| Part | File |
|---|---|
| Button and menu | `web/src/tiles/solo/TileSoloShare.svelte` |
| Drawing | `web/src/tiles/solo/tileSoloShareRender.ts` (`renderShare`, `svgImage`, `drawOvercast`) |
| Pure helpers | `web/src/lib/shareImage.ts` (`SHARE_LAYOUTS`, `sceneBox`, `splitValue`, `cssGradient`, `cssShadow`, `sourceLines`, `wrapLines`, `fitSize`, `menuPosition`, `shareFileName`), `web/src/lib/format.ts` (`formatShortDate`) |
| Issue date | `web/src/lib/official.ts` (`officialIssue`, `issueParts`, `withIssue`), string `share.issued` |
| Docs | README.md "Station page" (share button) |
