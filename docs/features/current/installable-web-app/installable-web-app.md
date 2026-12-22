# Feature `installable-web-app` — Installable web app

> ![Published](../../badges/published.svg) &nbsp; Added **2026-12-22** · PR #39 · [All current features](../../current.md)

The site can be added to the phone's home screen and then opens full
screen, like an app. Nothing is downloaded from a store: it is the site
itself, with a web app manifest and home-screen icons. The
[Install the app](../docs/docs.md) doc shows how on each phone and browser.

## At a glance

| | |
|---|---|
| Manifest | `web/public/manifest.webmanifest` (`start_url` and `scope` `./`, `display: standalone`) |
| Icons | `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png` (from `web/scripts/*.svg`) |
| Linked from | `web/index.html` (the base is added at build) |
| Guide | doc `install` of `config/pages.yaml` |
| Tests | `web/src/lib/brandIcons.test.ts` (icons, links, manifest in sync with the logo) |

## What the visitor sees

| Install the app, iPhone with Safari (en, light) |
|---|
| <img src="screenshots/install-light-en.jpg" width="260" alt="Install the app: iPhone and Android toggles, Safari Chrome Firefox Edge, a drawn phone with the share button ringed, step 1 Tap ..."> |

- On Android the browser offers "Install"; on iPhone, "Add to Home Screen"
  from the share menu.
- Once installed, the doc says "already installed" (`display-mode:
  standalone`).

## How it works

1. `index.html` links the manifest and the icons; `npm run build` adds the
   Pages base to their paths.
2. The manifest declares the name, colours, `start_url`, `scope` and the
   icons (a maskable one with a smaller mark inside Android's safe circle).
3. The icons are rendered from their SVG sources by
   `web/scripts/make-apple-icon.sh` (headless Chrome + `sips`, macOS), the
   day lens of the logo.

## Rules to keep

- The icons are copies of `AppLogoMark.svelte` (day lens): change them
  together and rerun the script (CONTEXT.md §8 "Logo copies").
- No service worker yet: the installed site still needs the network.

## Run and test

```bash
cd web && npx vitest run src/lib/brandIcons.test.ts
web/scripts/make-apple-icon.sh     # after a logo change
```

## Limits and next

- No offline use →
  [Offline mode](../../future/offline-mode/offline-mode.md).

## Code map

| Part | File |
|---|---|
| Manifest | `web/public/manifest.webmanifest` |
| Icons | `web/public/apple-touch-icon.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, sources `web/scripts/apple-touch-icon.svg`, `icon-maskable.svg` |
| Script | `web/scripts/make-apple-icon.sh` |
| Test | `web/src/lib/brandIcons.test.ts` |
| Docs | CONTEXT.md §2 (`web/public/…` row) |
