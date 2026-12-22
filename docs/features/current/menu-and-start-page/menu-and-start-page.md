# Feature `menu-and-start-page` — Menu, start page and last view

> ![Published](../../badges/published.svg) &nbsp; Added **2026-12-19** · PR #29 · [All current features](../../current.md)

The Menu tab gathers everything that is not a forecast: all resorts,
favourites, docs, appearance, start page and language, the information
pages, the GitHub link. The **start page** chosen there decides what opens
from the home address: the Spot page, the KPI view or the last view seen.

## At a glance

| | |
|---|---|
| Where | `/menu/` (tab Menu) |
| Component | `web/src/components/PageMenu.svelte` |
| Logic | `web/src/lib/lastView.ts` (pure, tested) |
| Configuration | `menu` of `config/pages.yaml` (pages, docs, repository link) |
| Stored on the device | `theme`, `locale`, `start` (`spot`, `kpi`, `last`), `view` (`{path, tab}`) |
| Tests | `web/src/lib/lastView.test.ts`, `theme.test.ts` |

## What the visitor sees

| Menu (fr, light) | Settings (es, dark) |
|---|---|
| <img src="screenshots/menu-light-fr.jpg" width="260" alt="Menu: Toutes les stations, Favoris, Docs with three guides, then Réglages: Apparence"> | <img src="screenshots/menu-settings-dark-es.jpg" width="260" alt="Ajustes in Spanish: Apariencia, Página de inicio (Spot, KPI, Última vista), Idioma, then the Bluebird pages"> |

- Sections in order: "Toutes les stations" (a row with the count),
  "Favoris", "Docs", "Réglages" (appearance, start page, language as
  segmented controls), the pages (a state dot on "État du service"), the
  GitHub link.

## How it works

```mermaid
flowchart LR
  A["App: view on screen"] --> W["writeLastView<br>pref view"]
  H["opened at the home address<br>history.state == null"] --> S["startView(current, fresh, last, start)"]
  W --> S
  S --> G["router.go: KPI or last view over home"]
```

1. App stores the view on screen and its tab in the pref `view`, except the
   search view and the pages (the view under a page sheet is kept).
2. At the home address in a fresh history entry (a typed address, the
   home-screen icon, a bookmark), `startView` pushes the chosen view over
   home, so "back" returns to the Spot page. A direct link, a reload or
   the back gesture keep their own view.
3. Place (`geo`) and filters (`filter`) have their own prefs.

## Run and test

```bash
cd web && npx vitest run src/lib/lastView.test.ts
```

## Code map

| Part | File |
|---|---|
| View | `web/src/components/PageMenu.svelte` |
| Start page | `web/src/lib/lastView.ts` (`StartPage`, `readStartPage`, `writeLastView`, `readLastView`, `startView`) |
| Config | `config/pages.yaml` (`menu`) |
| Docs | README.md "Addresses" (start page), "Navigation bar and views" |
