# Feature `global-search` — Global search

> ![Published](../../badges/published.svg) &nbsp; Added **2026-12-19** · PR #29 · [All current features](../../current.md)

One large field that finds everything on the site: resorts and ski areas,
indicators, settings, pages and their sections, docs and their pages, in
any of the three languages, accents, case and hyphens ignored.

## At a glance

| | |
|---|---|
| Where | `/search/` (round button of the bar; ⌘K / Ctrl K on desktop) |
| Logic | `web/src/lib/search.ts` (pure, tested) |
| Component | `web/src/components/PageSearch.svelte` |
| Stored on the device | `recent` (the ten recent choices) |
| Tests | `web/src/lib/search.test.ts` |

## What the visitor sees

| Results for "tou" (fr, dark) |
|---|
| <img src="screenshots/search-dark-fr.jpg" width="260" alt="Search view: the field with tou, Stations: Grand Tourmalet, Barèges, La Mongie; Réglages: three appearance rows"> |

- The field is focused on opening, with the smallest phone keyboard
  (no autocorrect, `enterkeyhint=search`).
- Empty: the ten recent choices. Typing: results grouped by kind, the match
  highlighted; Enter picks the first.
- A choice: a resort opens its page; an indicator opens the KPI view on its
  filter with the tile outlined; a setting is applied and its Menu row
  outlined; a page or doc opens, on the section found.

## How it works

1. `buildSearchIndex` lists stations, live KPIs of a shown non-mood filter,
   theme and locale settings, pages and each section, docs and their pages,
   with labels and terms in the three languages.
2. `searchIndex` scores each entry 0–3 on `searchKey` (accents, case,
   hyphens ignored), groups by kind (`GROUP_LIMIT`).
3. `highlight` maps the match back to the original text for `<mark>`.
4. App `choose(target)` acts on the choice; `pushRecent` stores it.

## Rules to keep

- A word of any language finds the entry.
- An outlined tile needs a DOM id on its slot (CONTEXT.md §8).

## Run and test

```bash
cd web && npx vitest run src/lib/search.test.ts
```

## Code map

| Part | File |
|---|---|
| Index and scoring | `web/src/lib/search.ts` (`buildSearchIndex`, `searchIndex`, `highlight`, `readRecents`, `pushRecent`, `recentEntries`) |
| Keys | `web/src/lib/stationPage.ts` (`searchKey`) |
| View | `web/src/components/PageSearch.svelte` |
| Actions | `web/src/App.svelte` (`choose`) |
| Docs | README.md "Navigation bar and views" |
