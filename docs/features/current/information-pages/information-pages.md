# Feature `information-pages` — Information pages

> ![Published](../../badges/published.svg) &nbsp; Added **2026-10-04** · PR #5 · [All current features](../../current.md)

About, Legal notice and Privacy: full-window pages that slide up over a
blurred view, each with its own address. The privacy page lists the
settings kept on the device and can delete them.

## At a glance

| | |
|---|---|
| Where | Menu; `/about/`, `/legal/`, `/privacy/` (and `/status/`, see [Service status](../service-status/service-status.md)) |
| Configuration | `pages` of `config/pages.yaml`: `{fr, en, es}` sections and built-in blocks (`data_sources`, `photo_credits`, `local_data`, `service_*`) |
| Components | `PageInfo.svelte` in `AppSheet.svelte`, `PagePrivacyData.svelte` |
| Device data | `PREF_KEYS`, `storedPrefs`, `clearPrefs` of `web/src/lib/prefs.ts` |
| Tests | `web/src/lib/prefs.test.ts` |

## What the visitor sees

| Privacy (fr, dark) | About (en, light) |
|---|---|
| <img src="screenshots/privacy-dark-fr.jpg" width="260" alt="Confidentialité: no personal data, the LIVE badge, audience measurement with GoatCounter"> | <img src="screenshots/about-light-en.jpg" width="260" alt="About: what Bluebird is, how it is computed, disclaimer, data sources"> |

- A round back button left of the title; Escape or the back gesture close
  the page; a page opened from a link goes back to the Menu.
- The privacy page explains that no personal data is collected, the LIVE
  webcam link, the anonymous visit counter, then lists the preferences
  stored on the device with a button that deletes them and reloads.

## How it works

1. `sheets.open(id)` of `lib/router.svelte.ts` opens a page at `/<id>/`;
   the view under it stays.
2. `PageInfo` renders the sections and the built-in blocks.
3. `PagePrivacyData` lists `storedPrefs()` (only `bluebird:` keys) and
   `clearPrefs()` deletes them.

## Rules to keep

- A new preference key goes in `PREF_KEYS`, its label in
  `PagePrivacyData.svelte` (`localData.*` strings) and the privacy text.
- A change to what is sent goes with the `audience` section.
- Capture the opener in `$effect.pre` (focus back, CONTEXT.md §8).

## Code map

| Part | File |
|---|---|
| Config | `config/pages.yaml` (`pages`, `menu.pages`) |
| Sheet | `web/src/components/AppSheet.svelte`, `web/src/lib/router.svelte.ts` (`sheets`) |
| Pages | `web/src/components/PageInfo.svelte`, `PagePrivacyData.svelte` |
| Preferences | `web/src/lib/prefs.ts` |
| Docs | README.md "Pages and service status" |
