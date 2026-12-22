# Feature `real-addresses` — Real addresses

> ![Published](../../badges/published.svg) &nbsp; Added **2026-12-17** · PR #20 · [All current features](../../current.md)

Every view has its own address, so it can be shared, bookmarked and
refreshed, and the back gesture moves between views. GitHub Pages only
serves files, so the build writes one `index.html` per address.

## At a glance

| | |
|---|---|
| Addresses | `/` (Spot), `/kpi/`, `/stations/`, `/favorites/`, `/stations/<massif>/<station>/`, `/stations/<massif>/<area>/[<station>/]`, `/search/`, `/menu/`, `/<page>/`, `/<doc>/` |
| Logic | `web/src/lib/routes.ts` (pure, tested), `web/src/lib/router.svelte.ts` |
| Build | `web/scripts/prerender-routes.mjs` (run by `npm run build`) |
| Base | `BASE_PATH` at build (`/bluebird/` in production, `/` locally), `import.meta.env.BASE_URL` in code |
| Tests | `web/src/lib/routes.test.ts` |

## How it works

```mermaid
flowchart LR
  U["address bar"] --> P["parsePath → Route"]
  P --> A["App: view, canonical address<br>(placeRoute, skiAreaOf)"]
  A --> H["router.go / replace<br>history.pushState"]
  B["npm run build"] --> X["prerender-routes.mjs<br>index.html per view, station, page + 404"]
```

1. `parsePath` / `pathOf` read and write the paths (pure); a reserved first
   segment (`RESERVED_SEGMENTS`, the same as `RESERVED_PATHS` in
   `config.py`) can never be a page id.
2. The router keeps the view and the open page in step with the address
   (`router.go`, `router.replace`, `router.follow` for `<a>` clicks),
   restores the scroll on back and rewrites former `#<page>` links.
3. `router.back(fallback)`: `history.back()` when the site pushed the entry
   (marked `{ pushed: true }`), else the fallback in its place (`backStep`).
4. The build writes a copy of `index.html` (own title and description) for
   each view, station, ski area, page and doc, plus `404.html`.

## Rules to keep

- Never hard-code `/bluebird/` nor go back to `base: './'`
  (CONTEXT.md invariant 11 and §8).
- Internal links are real `<a href={router.href(r)}>` with `router.follow`.
- Pass `$state.snapshot(...)` to the History API (DataCloneError, §8).

## Run and test

```bash
cd web
npx vitest run src/lib/routes.test.ts
BASE_PATH=/bluebird/ npm run build && BASE_PATH=/bluebird/ npx vite preview
```

## Limits and next

- Place and filters are not in the address yet →
  [Share a ranking tile and a view](../../future/share-ranking-and-view/share-ranking-and-view.md).

## Code map

| Part | File |
|---|---|
| Paths | `web/src/lib/routes.ts` (`parsePath`, `pathOf`, `RESERVED_SEGMENTS`, `backStep`, `tabOf`) |
| Router | `web/src/lib/router.svelte.ts` (`router`, `sheets`) |
| Build step | `web/scripts/prerender-routes.mjs` |
| Canonical places | `web/src/lib/config.ts` (`placeRoute`) |
| Docs | README.md "Addresses", CONTEXT.md invariant 11 |
