# Feature `favourite-resorts` — Favourite resorts

> ![Published](../../badges/published.svg) &nbsp; Added **2026-12-22** · PR #39 · [All current features](../../current.md)

A star on every station and ski area page adds the place to the visitor's
favourites. Favourites are marked with a small gold star everywhere their
name appears, get their own row on the Spot page and a page in the Menu.
They live on the device only: no account, nothing sent.

## At a glance

| | |
|---|---|
| Where | the star of each station page; `/favorites/` (from Menu › Favoris); a Spot row |
| Logic | `web/src/lib/favorites.ts` (pure), `favorites.svelte.ts` (the store) |
| Components | `FavoriteToggle.svelte`, `PageFavorites.svelte`, `tiles/parts/BadgeFavorite.svelte` |
| Stored on the device | `favorites`: keys `<massif>/<id>` joined by commas, in the order added |
| Sent anywhere | nothing |
| Tests | `web/src/lib/favorites.test.ts`, `spot.test.ts` (`spotFavorites`) |

## What the visitor sees

| Favourites page (fr, light) | Star on a station page (fr, dark) |
|---|---|
| <img src="screenshots/favorites-page-light-fr.jpg" width="260" alt="Favoris page: Cauterets, Grand Tourmalet (Domaine · Pyrénées) and Gourette, each with a gold star"> | <img src="screenshots/favorite-star-dark-fr.jpg" width="260" alt="Gourette station page: the name with a filled gold star on its right"> |

- **Star** right of the name on a station or ski area page: a tap adds,
  a second tap removes; a status line tells screen readers.
- **Mark**: a small filled star after the name in the ranking tiles, the
  expanded ranking, the Spot cards and the list of all resorts.
- **Spot row** "Tes stations favorites": their Millésime of the day shown,
  best first, whatever the massif and the drive (a favourite beyond the
  longest drive keeps its card, the drive chip highlighted).
- **Page** `/favorites/`: the favourites in the order added, each a link
  to its page with a star that removes it; a removed row stays (empty star)
  until the next visit, so a mistaken tap can be undone.

## How it works

```mermaid
flowchart LR
  T["FavoriteToggle<br>(station page)"] --> S["favorites store<br>toggleFavorite"]
  S --> P[("localStorage<br>bluebird:favorites")]
  P --> R["readFavorites<br>known keys only"]
  R --> M["BadgeFavorite<br>rankings, cards, list"]
  R --> V["spotFavorites<br>+ favoritePayloads"]
  R --> G["PageFavorites"]
```

1. `toggleFavorite` adds the key at the end or removes it; the store writes
   the pref `favorites` (`writeFavorites`).
2. `readFavorites` keeps known keys only (a removed station disappears) and
   drops duplicates.
3. On the Spot page, `App.svelte` loads the payloads of the favourites'
   other massifs (`favoritePayloads`); `spotFavorites` values them with the
   hero KPI (a ski area valued like the rankings, `groupSkiAreas`).
4. `PageFavorites` fixes its rows when it opens.

## Rules to keep

- A ski area is a favourite of its own; its stations are not added.
- The pref is listed and deleted on the privacy page (`PREF_KEYS`).
- No favourite, or none with a value: no Spot row.

## Run and test

```bash
cd web && npx vitest run src/lib/favorites.test.ts src/lib/spot.test.ts
```

## Limits and next

- Favourites do not follow the visitor to another device (no account, by
  design).
- No alert when a favourite has a great day →
  [Alerts on favourites](../../future/favourite-alerts/favourite-alerts.md).

## Code map

| Part | File |
|---|---|
| Logic | `web/src/lib/favorites.ts` (`favoriteKey`, `parseFavoriteKey`, `readFavorites`, `writeFavorites`, `toggleFavorite`), `favorites.svelte.ts` |
| Components | `web/src/components/FavoriteToggle.svelte`, `PageFavorites.svelte`, `web/src/tiles/parts/BadgeFavorite.svelte` |
| Spot row | `web/src/lib/spot.ts` (`spotFavorites`), `App.svelte` (`favoritePayloads`) |
| Tokens | `--favorite`, `--favorite-on-image`, `--favorite-mark` |
| Docs | README.md "Favourite resorts", PROJECT.md "Favourite resorts" |
