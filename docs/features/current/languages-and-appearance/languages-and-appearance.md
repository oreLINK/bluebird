# Feature `languages-and-appearance` — Languages and appearance

> ![Published](../../badges/published.svg) &nbsp; Added **2026-10-03** · [All current features](../../current.md)

Every text of the site exists in **French** (default), **English** and
**Spanish**. The appearance is **System** (default, follows the device),
**Light** or **Dark**. Both are chosen in the Menu and remembered on the
device.

## At a glance

| | |
|---|---|
| Where | Menu › Réglages; the search finds both settings |
| UI strings | `web/src/lib/i18n/fr.json`, `en.json`, `es.json` (same keys and placeholders, tested) |
| Content labels | `{fr, en, es}` objects in `config/` (`Localized` in `config.py`, every field required) |
| Logic | `web/src/lib/i18n/core.ts`, `i18n.svelte.ts`; `web/src/lib/theme.ts`, `theme.svelte.ts` |
| Stored on the device | `locale`, `theme` |
| Tests | `web/src/lib/theme.test.ts`, the i18n key tests |

## What the visitor sees

| Settings in Spanish (dark) | A view in English (dark) |
|---|---|
| <img src="../menu-and-start-page/screenshots/menu-settings-dark-es.jpg" width="260" alt="Ajustes: Apariencia Sistema Claro Oscuro, Idioma Français English Español"> | <img src="../kpi-view/screenshots/kpi-home-dark-en.jpg" width="260" alt="KPI view in English, dark mode"> |

- The language follows the browser (`detectLocale`), French when none is
  supported, until one is chosen.
- A forced appearance never flashes: a small script in `index.html` applies
  it before the first paint.

## How it works

1. `localizedFrom` / `sameInAll` build labels; code never writes a literal
   `{ fr, en }` (invariant 8).
2. `applyTheme` sets `data-theme` on `<html>` (removed for System) and
   makes the `theme-color` metas follow a forced mode.
3. Flags are SVG (`Flag.svelte`), not emoji (Windows shows letters).

## Rules to keep

- Never add a string without its three languages (AGENTS.md §2).
- The word *tuile* only appears in French texts; code says *Tile*.
- A language added to `config/`: insert the key as text (CONTEXT.md §8).

## History

| Date | Change |
|---|---|
| 2026-10-03 | French and English |
| 2026-11-05 | Spanish |
| 2026-12-19 | Settings in the Menu view |

## Code map

| Part | File |
|---|---|
| Languages | `web/src/lib/i18n/core.ts` (`LOCALES`, `LOCALE_NAMES`, `LOCALE_FLAGS`, `localizedFrom`, `sameInAll`), `i18n.svelte.ts`, `*.json`, `web/src/lib/format.ts` (`INTL_LOCALE`) |
| Appearance | `web/src/lib/theme.ts` (`THEMES`, `parseTheme`, `applyTheme`), `theme.svelte.ts`, `web/index.html` |
| Flags | `web/src/components/Flag.svelte` |
| Docs | README.md "Add a UI language", "Header, logo and language" |
