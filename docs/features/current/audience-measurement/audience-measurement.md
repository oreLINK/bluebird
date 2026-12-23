# Feature `audience-measurement` — Audience measurement

> ![Published](../../badges/published.svg) &nbsp; Added **2026-12-22** · PR #40 · [All current features](../../current.md)

Anonymous page views with **GoatCounter**: no cookie, no personal data, so
the owner can see which pages and resorts people actually use. It is the
only third-party call of the site, approved by the owner on 2026-12-22.

## At a glance

| | |
|---|---|
| Where | every view (counted in the background) |
| Script | `index.html` loads a self-hosted copy of GoatCounter's `count.js` (`web/public/vendor/goatcounter/count.js`, ISC licence) with `data-goatcounter` and `no_onload`; no script from another origin runs on the site |
| Logic | `web/src/lib/analytics.ts` (`viewCounter`, `goatCounter`), pure and tested |
| Sent | the path without the Pages base, the tab title, the referrer of the first view only |
| Not sent | no cookie, no identifier; GoatCounter keeps IP and user agent in memory 8 h at most to count a visit once |
| Explained | `audience` section of the privacy page (what is sent, where GoatCounter keeps it: Hetzner in Finland and Germany, legal basis: legitimate interest), the first-steps doc |
| Opt-out | a box on the privacy page (block `audience_choice`, `PagePrivacyCount.svelte`): pref `count` = `off` stops every count on the device |
| Tests | `web/src/lib/analytics.test.ts` |

## What the visitor sees

Nothing while browsing. On the privacy page, under the explanation, a box
"Ne pas compter mes visites sur cet appareil" with a status line above it;
ticked, nothing is counted any more on this device.

| Refused (fr, light) |
|---|
| <img src="screenshots/privacy-optout-light-fr.jpg" width="260" alt="Privacy page: the legal basis paragraph, the status line 'Vos visites ne sont plus comptées sur cet appareil.' and the ticked box 'Ne pas compter mes visites sur cet appareil'"> |

## How it works

1. The address changes without a reload, so the site counts its own views
   (`no_onload`).
2. `viewCounter(api, title, clock, allowed)` counts a path once it has stayed
   `SETTLE_MS` (600 ms; an address replaced at once by the start page or a
   canonical address is not counted), never the same path twice in a row.
3. It waits for `count.js` (retry every second, ten times).
   Nothing is scheduled or sent while `allowed()` is false: App passes
   `countAllowed(readPref('count'))`, read at every view, so a tick on the
   privacy page takes effect at once (the right to object, GDPR art. 21).
   Deleting the local data removes the refusal.
4. `count.js` skips localhost, frames and prerendering: development,
   previews and screenshot iframes count nothing. A content blocker stops
   it; the site works the same.
5. The script is Bluebird's own copy (since 2026-12-23, branch
   `fix/security-hardening`): only the counting request goes to
   goatcounter.com, so a change on GoatCounter's side cannot run code on
   the site. The copy is kept byte for byte (SHA-384 checked by the tests)
   and refreshed by hand with `web/scripts/update-goatcounter.sh`.

## Rules to keep

- Any change to what is sent goes with the `audience` section of the
  privacy page (`config/pages.yaml`).
- No other tracking (README.md "Roadmap" constraints).
- The refusal is always honoured: the counter checks it at every view,
  never once at start.
- Never edit the copy of `count.js`; update it with
  `web/scripts/update-goatcounter.sh`, read what the new version sends,
  then update `COUNT_JS_SHA384` and `COUNT_JS_FETCHED` in the test. The
  versioned `count.v5.js` sends the screen height and pixel ratio too:
  not used.

## Run and test

```bash
cd web && npx vitest run src/lib/analytics.test.ts
```

## Code map

| Part | File |
|---|---|
| Script tag | `web/index.html` |
| Script copy | `web/public/vendor/goatcounter/count.js`, `web/scripts/update-goatcounter.sh` |
| Counter | `web/src/lib/analytics.ts` (`viewCounter`, `countAllowed`, `COUNT_PREF`) |
| Opt-out | `web/src/components/PagePrivacyCount.svelte`, `web/src/lib/prefs.ts` (`removePref`) |
| Host | `web/src/App.svelte` (feeds `pathOf(router.route, '/')` and the refusal) |
| Privacy text | `config/pages.yaml` (`audience`) |
| Docs | README.md "Audience measurement" |
