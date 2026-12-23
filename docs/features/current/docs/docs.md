# Feature `docs` — Docs (illustrated guides)

> ![Published](../../badges/published.svg) &nbsp; Added **2026-12-22** · PR #39 · [All current features](../../current.md)

Short guides read one screen at a time, swiped sideways or turned with the
buttons. Each screen shows the **real parts of the site drawn with today's
data**, so a guide follows the visitor's language, appearance and forecast.
Three today: **Premiers pas sur l'app** (offered once, on the first visit),
**Lire une tuile** and **Installer l'app**.

## At a glance

| | |
|---|---|
| Where | Menu › Docs; `/<doc id>/` (`/first-steps/`, `/guide/`, `/install/`); the search |
| Configuration | `docs` and `menu.docs` of `config/pages.yaml` (`Doc`, `DocPage`, `DocVisual`, `_doc_errors` in `config.py`) |
| Components | `web/src/docs/PageDoc.svelte`, `DocVisual.svelte`, `DocTileParts.svelte`, `DocInstall.svelte`, `DocPrompt.svelte` |
| Logic | `web/src/lib/docs.ts` (pure, tested) |
| Stored on the device | `intro` (`done` once the first-visit card was answered) |
| Tests | `web/src/lib/docs.test.ts` |

## What the visitor sees

| First steps (fr, light) | Install the app (fr, dark) | First-visit card (fr, light) |
|---|---|---|
| <img src="screenshots/doc-first-steps-light-fr.jpg" width="240" alt="Premiers pas sur l'app: the logo, Où skier aujourd'hui ou demain ?, a short text, dots and Suivant"> | <img src="screenshots/doc-install-dark-fr.jpg" width="240" alt="Installer l'app: iPhone / Android and browser toggles, a drawn phone with the button to tap ringed, step 1"> | <img src="screenshots/doc-prompt-light-fr.jpg" width="240" alt="Card above the bottom bar: Premiers pas ? Une présentation rapide de Bluebird ? with Non merci and Oui, montre-moi"> |

- A full window with the title centred, a round back button, dots, "‹" and
  "Suivant" ("C'est parti" or "Fermer" on the last screen), keys ← → and
  Escape.
- **First visit**: 1.2 s after the first load a discreet card above the
  bottom bar offers the first-steps doc; a ring around "Non merci" fills in
  10 s, then the card answers no by itself (paused on hover or focus).
- **Install**: opens on the visitor's own phone and browser (a green dot
  marks it), with toggles to see the others, and numbered steps with a
  drawing of the screen and the button to tap.

## How it works

```mermaid
flowchart LR
  Y["pages.yaml<br>docs, menu.docs"] --> V["bluebird validate<br>_doc_errors, DOC_VISUAL_NEEDS"]
  Y --> P["PageDoc<br>track of pages"]
  D["today's payload"] --> B["lib/docs.ts<br>rankingDeck, soloTileOf, spotSample"]
  B --> X["DocVisual<br>real tiles, scaled to fit"]
  X --> P
```

1. Each doc page names a `visual` and what it draws (`tiles`, `kpis`), then
   a `title` and a `text` or numbered `steps`.
2. `DocVisual` draws the real components with today's payload (ranking
   tiles scaled by `fitted`, solo tiles, the Spot hero, the alert capsule,
   rows, time badges, the crus); `DocTileParts` draws the example front and
   back with numbered marks.
3. A doc with `platforms` (install) holds `browsers`, each with its pages;
   `detectDevice` reads the user agent and `docChoice` picks the visitor's
   own; `DocInstall` draws the phone screen of each step (`screen.kind`:
   bar, sheet, popup, ios_add, android_add, home).
4. Docs open like pages (`sheets`, address `/<doc id>/`, prerendered); the
   search finds each doc and each of its pages (`docPageIndex`).

## Rules to keep

- A doc id is never a page id or a reserved path (validated).
- At most one `first_visit` doc; the card never shows over a page, a doc or
  an expanded tile.
- Numbered steps match the numbered marks of their visual (tested).
- Every text in French, English and Spanish.

## Run and test

```bash
cd web && npx vitest run src/lib/docs.test.ts
cd ../pipeline && uv run bluebird validate
```

## History

| Date | Change |
|---|---|
| 2026-12-15 | A single long "guide" page explaining the tiles |
| 2026-12-22 | Docs as swiped guides; first steps, reading a tile, installing the app (PR #39) |

## Limits and next

- None planned; a new guide follows the recipe "Add a doc" (CONTEXT.md §7).

## Code map

| Part | File |
|---|---|
| Config model | `config.py` (`Doc`, `DocPage`, `DocVisual`, `DocPlatform`, `DocBrowser`, `InstallScreen`, `DOC_VISUAL_NEEDS`, `_doc_errors`) |
| Window | `web/src/docs/PageDoc.svelte` |
| Visuals | `web/src/docs/DocVisual.svelte`, `DocTileParts.svelte`, `DocInstall.svelte` (tokens `--install-*`, `--doc-visual-h`) |
| First visit | `web/src/docs/DocPrompt.svelte` (`CLOSE_AFTER_S`) |
| Logic | `web/src/lib/docs.ts` (`offersIntro`, `detectDevice`, `docChoice`, `docPages`, `docPageTitle`, `docPageIndex`, `rankingDeck`, `soloTileOf`, `kpiLeader`, `spotSample`) |
| Docs | README.md "Docs" |
