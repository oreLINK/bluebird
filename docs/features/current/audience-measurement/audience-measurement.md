# Feature `audience-measurement` — Audience measurement

> ![Published](../../badges/published.svg) &nbsp; Added **2026-12-22** · PR #40 · [All current features](../../current.md)

Anonymous page views with **GoatCounter**: no cookie, no personal data, so
the owner can see which pages and resorts people actually use. It is the
only third-party call of the site, approved by the owner on 2026-12-22.

## At a glance

| | |
|---|---|
| Where | every view (counted in the background) |
| Script | `index.html` loads `https://gc.zgo.at/count.js` with `data-goatcounter` and `no_onload` |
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

## Rules to keep

- Any change to what is sent goes with the `audience` section of the
  privacy page (`config/pages.yaml`).
- No other tracking (README.md "Roadmap" constraints).

## Run and test

```bash
cd web && npx vitest run src/lib/analytics.test.ts
```

## Code map

| Part | File |
|---|---|
| Script tag | `web/index.html` |
| Counter | `web/src/lib/analytics.ts` |
| Host | `web/src/App.svelte` (feeds `pathOf(router.route, '/')`) |
| Privacy text | `config/pages.yaml` (`audience`) |
| Docs | README.md "Audience measurement" |
