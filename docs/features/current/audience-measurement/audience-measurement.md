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
| Explained | `audience` section of the privacy page, the first-steps doc |
| Tests | `web/src/lib/analytics.test.ts` |

## How it works

1. The address changes without a reload, so the site counts its own views
   (`no_onload`).
2. `viewCounter(api, title, clock)` counts a path once it has stayed
   `SETTLE_MS` (600 ms; an address replaced at once by the start page or a
   canonical address is not counted), never the same path twice in a row.
3. It waits for `count.js` (retry every second, ten times).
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
| Counter | `web/src/lib/analytics.ts` |
| Host | `web/src/App.svelte` (feeds `pathOf(router.route, '/')`) |
| Privacy text | `config/pages.yaml` (`audience`) |
| Docs | README.md "Audience measurement" |
