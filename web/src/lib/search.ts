/**
 * The search view (pure, tested): one index of everything a visitor can look
 * for, built from the configuration, and a matcher that ignores case, accents,
 * hyphens and the language (a name matches in French, English or Spanish,
 * whatever the language shown).
 *
 *   KPI       enabled live KPIs of a shown filter → its filter, tile spotlighted
 *   station   every station → its station page; every ski area (domaine) →
 *             its page, grouped with the stations
 *   page      every doc and each of its pages → the doc on that page; every
 *             page of config/pages.yaml and each section → the page,
 *             scrolled to the section
 *   setting   appearance (System, Light, Dark) and language → applied at once,
 *             then the Menu view with the setting spotlighted
 *
 * The last ten results chosen are kept on the device (preference `recent`,
 * lib/prefs.ts) and shown while the field is empty.
 */
import type { Doc, Filter, Kpi, Massif, Page, SiteSkiArea, SiteStation } from './config';
import { LOCALES, LOCALE_NAMES, type Locale, type Localized, type MessageKey, translate } from './i18n/core';
import { searchKey } from './stationPage';
import { THEMES, THEME_ICONS, type ThemeChoice } from './theme';

export type SearchKind = 'station' | 'kpi' | 'setting' | 'page';

export type SearchTarget =
  | { kind: 'kpi'; kpi: string; filter: string }
  | { kind: 'station'; massif: string; station: string }
  | { kind: 'page'; page: string; section?: string }
  | { kind: 'theme'; theme: ThemeChoice }
  | { kind: 'locale'; locale: Locale };

export interface SearchEntry {
  /** Unique and stable: what the recent searches keep (`station:pyrenees/cauterets`). */
  key: string;
  kind: SearchKind;
  /** The result's name, in each language (every language is matched). */
  label: Localized;
  /** Second line: what and where it is. */
  sub: Localized;
  /** More words matched, never shown (official name, id). */
  terms: string[];
  /** Icon of the row (components/Icon.svelte). */
  icon: string;
  target: SearchTarget;
}

export interface SearchHit {
  entry: SearchEntry;
  /** Lower is better: label starts with the query (0), a word of it does (1), contains it (2), elsewhere (3). */
  score: number;
  /** Matched part of the label in the shown language, `[start, end)`, if any. */
  hit: [number, number] | null;
}

export interface SearchGroup {
  kind: SearchKind;
  hits: SearchHit[];
}

/** Order of the groups when their best results tie. */
export const KIND_ORDER: SearchKind[] = ['station', 'kpi', 'setting', 'page'];
/** Results shown per group. */
export const GROUP_LIMIT = 5;
/** Recent searches kept (preference `recent`). */
export const RECENT_LIMIT = 10;

const THEME_KEYS: Record<ThemeChoice, MessageKey> = {
  system: 'theme.system',
  light: 'theme.light',
  dark: 'theme.dark',
};

const each = (text: (locale: Locale) => string): Localized =>
  Object.fromEntries(LOCALES.map((l) => [l, text(l)])) as Localized;

export interface IndexInput {
  kpis: Kpi[];
  filters: Filter[];
  stations: SiteStation[];
  massifs: Massif[];
  pages: Page[];
  /** The docs of the Menu: each doc, and each of its pages. */
  docs?: Doc[];
  /** Ski areas (domaines): their page, found by their name. */
  skiAreas?: SiteSkiArea[];
}

/** Every entry of the search, in a stable order. */
export function buildSearchIndex({
  kpis,
  filters,
  stations,
  massifs,
  pages,
  docs = [],
  skiAreas = [],
}: IndexInput): SearchEntry[] {
  const entries: SearchEntry[] = [];
  const shown = new Map(filters.filter((f) => !f.moods?.length).map((f) => [f.id, f]));

  for (const area of skiAreas) {
    const massif = massifs.find((m) => m.id === area.massifId);
    entries.push({
      key: `station:${area.massifId}/${area.id}`,
      kind: 'station',
      label: each(() => area.shortName),
      sub: each((l) => [translate(l, 'place.area'), massif?.name[l]].filter(Boolean).join(' · ')),
      terms: [area.name, area.id],
      icon: 'piste',
      target: { kind: 'station', massif: area.massifId, station: area.id },
    });
  }

  for (const station of stations) {
    const massif = massifs.find((m) => m.id === station.massifId);
    const area = skiAreas.find((a) => a.massifId === station.massifId && a.id === station.skiArea);
    const where = (l: Locale) => [area?.shortName, massif?.name[l]].filter(Boolean).join(' · ');
    const name = station.shortName ?? station.name ?? station.id;
    entries.push({
      key: `station:${station.massifId}/${station.id}`,
      kind: 'station',
      label: each(() => name),
      sub: each(where),
      terms: [station.name ?? '', station.id, area?.name ?? ''].filter(Boolean),
      icon: 'mountain',
      target: { kind: 'station', massif: station.massifId, station: station.id },
    });
  }

  for (const kpi of kpis) {
    if (kpi.enabled === false || (kpi.kind ?? 'live') !== 'live') continue;
    const filter = (kpi.filters ?? []).map((id) => shown.get(id)).find(Boolean);
    if (!filter) continue;
    entries.push({
      key: `kpi:${kpi.id}`,
      kind: 'kpi',
      label: kpi.name,
      sub: each((l) => `KPI · ${filter.name[l]}`),
      terms: [],
      icon: filter.icon ?? 'sparkle',
      target: { kind: 'kpi', kpi: kpi.id, filter: filter.id },
    });
  }

  for (const choice of THEMES) {
    entries.push({
      key: `setting:theme:${choice}`,
      kind: 'setting',
      label: each((l) =>
        translate(l, 'search.setting', { name: translate(l, 'menu.appearance'), value: translate(l, THEME_KEYS[choice]) }),
      ),
      sub: each((l) => translate(l, 'search.applied')),
      terms: [],
      icon: THEME_ICONS[choice],
      target: { kind: 'theme', theme: choice },
    });
  }
  for (const locale of LOCALES) {
    entries.push({
      key: `setting:locale:${locale}`,
      kind: 'setting',
      label: each((l) => translate(l, 'search.setting', { name: translate(l, 'menu.language'), value: LOCALE_NAMES[locale] })),
      sub: each((l) => translate(l, 'search.applied')),
      terms: [locale],
      icon: 'globe',
      target: { kind: 'locale', locale },
    });
  }

  for (const doc of docs) {
    entries.push({
      key: `page:${doc.id}`,
      kind: 'page',
      label: doc.title,
      sub: each((l) => translate(l, 'search.doc')),
      terms: [],
      icon: 'doc',
      target: { kind: 'page', page: doc.id },
    });
    // A doc per phone and browser (`platforms`) is found by its title only.
    for (const page of doc.pages ?? []) {
      entries.push({
        key: `page:${doc.id}#${page.id}`,
        kind: 'page',
        label: page.title,
        sub: doc.title,
        terms: [],
        icon: 'doc',
        target: { kind: 'page', page: doc.id, section: page.id },
      });
    }
  }
  for (const page of pages) {
    entries.push({
      key: `page:${page.id}`,
      kind: 'page',
      label: page.title,
      sub: each((l) => translate(l, 'search.page')),
      terms: [],
      icon: 'info',
      target: { kind: 'page', page: page.id },
    });
    for (const section of page.sections) {
      entries.push({
        key: `page:${page.id}#${section.id}`,
        kind: 'page',
        label: section.title,
        sub: page.title,
        terms: [],
        icon: 'info',
        target: { kind: 'page', page: page.id, section: section.id },
      });
    }
  }
  return entries;
}

/**
 * Where `query` sits in `text`, as `[start, end)` indexes of `text`, compared
 * the way `searchKey` does (case, accents, punctuation ignored); null if not in it.
 */
export function highlight(text: string, query: string): [number, number] | null {
  const q = searchKey(query);
  if (!q) return null;
  let norm = '';
  const at: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const base = text[i]!.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
    for (const char of base) {
      const c = /[a-z0-9]/.test(char) ? char : ' ';
      if (c === ' ' && (norm === '' || norm.endsWith(' '))) continue;
      norm += c;
      at.push(i);
    }
  }
  const start = norm.indexOf(q);
  if (start < 0) return null;
  return [at[start]!, at[start + q.length - 1]! + 1];
}

/** Results for a query, grouped by kind, best group first; none for an empty query. */
export function searchIndex(index: SearchEntry[], query: string, locale: Locale, limit = GROUP_LIMIT): SearchGroup[] {
  const q = searchKey(query);
  if (!q) return [];
  const words = q.split(' ');
  const hits: SearchHit[] = [];
  for (const entry of index) {
    const label = searchKey(entry.label[locale]);
    const others = LOCALES.map((l) => searchKey(entry.label[l]));
    const all = ` ${[...others, searchKey(entry.sub[locale]), ...entry.terms.map(searchKey)].join(' ')}`;
    if (!words.every((w) => all.includes(w))) continue;
    const score = label.startsWith(q)
      ? 0
      : ` ${label}`.includes(` ${q}`)
        ? 1
        : label.includes(q)
          ? 2
          : 3;
    hits.push({ entry, score, hit: highlight(entry.label[locale], query) });
  }
  const groups = KIND_ORDER.map((kind) => ({
    kind,
    hits: hits
      .filter((h) => h.entry.kind === kind)
      .sort((a, b) => a.score - b.score || a.entry.label[locale].localeCompare(b.entry.label[locale], locale))
      .slice(0, limit),
  })).filter((g) => g.hits.length > 0);
  return groups.sort((a, b) => a.hits[0]!.score - b.hits[0]!.score);
}

/** The recent searches stored on the device (keys, newest first); bad values are dropped. */
export function readRecents(raw: string | null): string[] {
  if (!raw) return [];
  try {
    const value: unknown = JSON.parse(raw);
    if (!Array.isArray(value)) return [];
    return [...new Set(value.filter((v): v is string => typeof v === 'string'))].slice(0, RECENT_LIMIT);
  } catch {
    return [];
  }
}

/** The recent searches after choosing `key`: first, once, at most ten. */
export function pushRecent(recents: string[], key: string): string[] {
  return [key, ...recents.filter((k) => k !== key)].slice(0, RECENT_LIMIT);
}

/** The entries of the recent searches still in the index, newest first. */
export function recentEntries(index: SearchEntry[], recents: string[]): SearchEntry[] {
  const byKey = new Map(index.map((e) => [e.key, e]));
  return recents.flatMap((key) => byKey.get(key) ?? []);
}
