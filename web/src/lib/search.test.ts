import { describe, expect, it } from 'vitest';
import { filters, kpis, massifs, pages, siteSkiAreas, siteStations } from './config';
import {
  RECENT_LIMIT,
  buildSearchIndex,
  highlight,
  pushRecent,
  readRecents,
  recentEntries,
  searchIndex,
} from './search';

const index = buildSearchIndex({ kpis, filters, stations: siteStations, massifs, pages, skiAreas: siteSkiAreas });
const keys = (query: string, locale: 'fr' | 'en' | 'es' = 'fr') =>
  searchIndex(index, query, locale).flatMap((g) => g.hits.map((h) => h.entry.key));

describe('buildSearchIndex', () => {
  it('indexes every station, the live KPIs of shown filters, the settings and every page and section', () => {
    // Every station and every ski area (a place with its own page).
    expect(index.filter((e) => e.kind === 'station')).toHaveLength(siteStations.length + siteSkiAreas.length);
    const pageEntries = pages.length + pages.reduce((n, p) => n + p.sections.length, 0);
    expect(index.filter((e) => e.kind === 'page')).toHaveLength(pageEntries);
    expect(index.filter((e) => e.kind === 'setting')).toHaveLength(6);
    const kpiEntries = index.filter((e) => e.kind === 'kpi');
    expect(kpiEntries.length).toBeGreaterThan(5);
    expect(kpiEntries.every((e) => e.target.kind === 'kpi' && filters.some((f) => e.target.kind === 'kpi' && f.id === e.target.filter))).toBe(true);
    expect(new Set(index.map((e) => e.key)).size).toBe(index.length);
  });

  it('leaves out season KPIs and hidden filters', () => {
    expect(index.some((e) => e.key.startsWith('kpi:season_'))).toBe(false);
  });
});

describe('searchIndex', () => {
  it('ignores case, accents and hyphens', () => {
    expect(keys('CAUTERETS')[0]).toBe('station:pyrenees/cauterets');
    expect(keys('superbagneres')[0]).toBe('station:pyrenees/superbagneres');
    expect(keys('font romeu')[0]).toBe('station:pyrenees/font-romeu');
  });

  it('finds a name in another language than the one shown', () => {
    expect(keys('avalanche', 'es')).toContain('kpi:avalanche_risk');
    expect(keys('nieve', 'fr').some((k) => k.startsWith('kpi:'))).toBe(true);
  });

  it('finds settings and page sections', () => {
    expect(keys('sombre')).toContain('setting:theme:dark');
    expect(keys('español')).toContain('setting:locale:es');
    expect(keys('confidentialite')).toContain('page:privacy');
  });

  it('puts names starting with the query first and the best group first', () => {
    const groups = searchIndex(index, 'cau', 'fr');
    expect(groups[0]?.kind).toBe('station');
    expect(groups[0]?.hits[0]?.score).toBe(0);
  });

  it('returns nothing for an empty query or no match', () => {
    expect(searchIndex(index, '  ', 'fr')).toEqual([]);
    expect(searchIndex(index, 'zzzz', 'fr')).toEqual([]);
  });
});

describe('highlight', () => {
  it('maps the match back onto the text shown, accents and punctuation included', () => {
    expect(highlight('Superbagnères', 'bagneres')).toEqual([5, 13]);
    expect(highlight('Font-Romeu', 'font rom')).toEqual([0, 8]);
    expect(highlight("Risque d'avalanche", 'AVAL')).toEqual([9, 13]);
    expect(highlight('Cauterets', 'x')).toBeNull();
  });
});

describe('recent searches', () => {
  it('keep the newest first, once, ten at most', () => {
    let list: string[] = [];
    for (let i = 0; i < 12; i++) list = pushRecent(list, `k${i}`);
    expect(list).toHaveLength(RECENT_LIMIT);
    expect(list[0]).toBe('k11');
    expect(pushRecent(list, 'k5')[0]).toBe('k5');
    expect(pushRecent(list, 'k5').filter((k) => k === 'k5')).toHaveLength(1);
  });

  it('read only a list of strings and resolve keys still in the index', () => {
    expect(readRecents(null)).toEqual([]);
    expect(readRecents('{bad')).toEqual([]);
    expect(readRecents('[1, "a", "a", "b"]')).toEqual(['a', 'b']);
    expect(recentEntries(index, ['gone', 'station:pyrenees/cauterets']).map((e) => e.key)).toEqual([
      'station:pyrenees/cauterets',
    ]);
  });
});
