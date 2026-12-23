# Feature `information-pages` — Information pages

> ![Published](../../badges/published.svg) &nbsp; Added **2026-10-04** · PR #5 · [All current features](../../current.md)

About, Legal notice and Privacy: full-window pages that slide up over a
blurred view, each with its own address. The privacy page lists the
settings kept on the device and can delete them.

## At a glance

| | |
|---|---|
| Where | Menu; `/about/`, `/legal/`, `/privacy/` (and `/status/`, see [Service status](../service-status/service-status.md)) |
| Configuration | `pages` of `config/pages.yaml`: `{fr, en, es}` sections and built-in blocks (`data_sources`, `photo_credits`, `local_data`, `audience_choice`, `service_*`) |
| Components | `PageInfo.svelte` in `AppSheet.svelte`, `PagePrivacyData.svelte`, `PagePrivacyCount.svelte` |
| Device data | `PREF_KEYS`, `storedPrefs`, `clearPrefs` of `web/src/lib/prefs.ts` |
| Links | `https://` (new tab) or `mailto:` (the mail app), `PageLinkUrl` of `config.py` |
| Tests | `web/src/lib/prefs.test.ts`; `pipeline/tests/test_config.py` (links, the anonymous legal notice) |

## What the visitor sees

| Privacy (fr, dark) | About (en, light) | Legal notice (fr, light) |
|---|---|---|
| <img src="screenshots/privacy-dark-fr.jpg" width="260" alt="Confidentialité: as little data as possible (GitHub and GoatCounter see the IP address), Around me stays on the device, the LIVE badge, then who is responsible"> | <img src="screenshots/about-light-en.jpg" width="260" alt="About: what Bluebird is, how it is computed, disclaimer, data sources"> | <img src="screenshots/legal-light-fr.jpg" width="260" alt="Mentions légales: anonymous publisher under article 1-1, II LCEN, contact email, GitHub issues, security policy, then the host GitHub, Inc. with its address"> |

- A round back button left of the title; Escape or the back gesture close
  the page; a page opened from a link goes back to the Menu.
- The privacy page (written for GDPR art. 13) says the site keeps nothing
  about the visitor but GitHub and GoatCounter see the IP address, that
  "Autour de moi" keeps the position on the device, the LIVE webcam link,
  who is responsible (the anonymous publisher and its email), the
  anonymous visit counter (what is sent, where GoatCounter keeps its
  totals, the legal basis, a box to refuse it on the device: see
  [Audience measurement](../audience-measurement/audience-measurement.md)),
  the preferences stored on the device with a button that deletes them
  and reloads, what GitHub logs and its transfers to the United States,
  and the visitor's rights.
- The legal notice names no person: the site is published on a
  non-professional basis by a private individual who stays anonymous, as
  article 1-1, II of the LCEN allows (identification given to the host).
  It gives a contact email (an alias, `bluebird.deferral125@passmail.com`,
  also in "Your rights" of the privacy page), GitHub issues and the
  security policy, then the host, GitHub, Inc., with its address (GitHub
  publishes no phone number; its online support is linked). Its
  "Propriété intellectuelle" section says Bluebird's code, texts, logo and
  design are © 2026 oreLINK, all rights reserved (public to be read, not
  reused without permission), credits the fonts (Sora and Barlow Semi
  Condensed, their authors, SIL OFL 1.1, the licence texts served under
  `licenses/`) and GoatCounter (ISC), and links the repository's `LICENSE`
  and the OFL; the photo credits follow.

## How it works

1. `sheets.open(id)` of `lib/router.svelte.ts` opens a page at `/<id>/`;
   the view under it stays.
2. `PageInfo` renders the sections and the built-in blocks.
3. `PagePrivacyData` lists `storedPrefs()` (only `bluebird:` keys) and
   `clearPrefs()` deletes them.

## Rules to keep

- A new preference key goes in `PREF_KEYS`, its label in
  `PagePrivacyData.svelte` (`localData.*` strings) and the privacy text.
- The privacy page names the controller without naming a person, and
  stays true to what the site sends: a new service, preference or field
  sent changes its text in the same task.
- A change to what is sent goes with the `audience` section.
- Capture the opener in `$effect.pre` (focus back, CONTEXT.md §8).
- The legal notice stays anonymous (the owner's choice, 2026-12-23): never
  add the owner's name, address or phone to the site; keep the host's name
  and address, and a working contact (tested in `test_config.py`).

## Code map

| Part | File |
|---|---|
| Config | `config/pages.yaml` (`pages`, `menu.pages`); `PageLink`, `PageLinkUrl` in `pipeline/src/bluebird_pipeline/config.py` |
| Sheet | `web/src/components/AppSheet.svelte`, `web/src/lib/router.svelte.ts` (`sheets`) |
| Pages | `web/src/components/PageInfo.svelte`, `PagePrivacyData.svelte`, `PagePrivacyCount.svelte` |
| Preferences | `web/src/lib/prefs.ts` |
| Docs | README.md "Pages and service status" |
