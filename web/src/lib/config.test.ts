import { describe, expect, it } from 'vitest';
import {
  areaPlace,
  stationCountriesOf,
  siteSkiAreas,
  skiAreaOf,
  skiAreaStations,
  stationSkiArea,
  placeRoute,
  stationCountries,
  siteStations,
  enabledMassifs,
  filterTiles,
  filters,
  enabledFilters,
  menu,
  menuLinks,
  menuPages,
  enabledRewinds,
  indexRewinds,
  kpis,
  layout,
  massifs,
  pages,
  resolveLayout,
  rewindOfFilter,
  rewinds,
  sourceAttributions,
  stationNames,
  tiles,
  usableFilters,
} from './config';
import type { Kpi } from './generated/kpis';
import type { Massif } from './generated/massifs';
import type { Tile } from './generated/tiles';

const name = { fr: 'x', en: 'x', es: 'x' };
const kpi = (id: string, enabled = true): Kpi => ({ id, aggregator: id, enabled, name, description: name });
const tile = (id: string, kpiIds: string[]): Tile => ({ id, format: 'compact', kpis: kpiIds });

describe('resolveLayout', () => {
  const allTiles = [tile('a', ['k1']), tile('b', ['k2']), tile('c', ['k3'])];
  const allKpis = [kpi('k1'), kpi('k2'), kpi('k3', false)];

  it('follows the default order and skips unknown tiles', () => {
    const result = resolveLayout('pyrenees', { default: ['b', 'missing', 'a'] }, allTiles, allKpis);
    expect(result.map((r) => r.tile.id)).toEqual(['b', 'a']);
    expect(result[0]?.kpis.map((k) => k.id)).toEqual(['k2']);
  });

  it('uses the massif override when present', () => {
    const result = resolveLayout(
      'alps',
      { default: ['a', 'b'], overrides: { alps: ['b'] } },
      allTiles,
      allKpis,
    );
    expect(result.map((r) => r.tile.id)).toEqual(['b']);
  });

  it('drops tiles whose KPIs are all disabled', () => {
    const result = resolveLayout('pyrenees', { default: ['a', 'c'] }, allTiles, allKpis);
    expect(result.map((r) => r.tile.id)).toEqual(['a']);
  });
});

describe('enabledMassifs', () => {
  it('filters disabled massifs and sorts by order then id', () => {
    const m = (id: string, order: number, enabled = true): Massif => ({
      id,
      name,
      continent: 'europe',
      bbox: [0, 0, 1, 1],
      order,
      enabled,
    });
    const result = enabledMassifs({ continents: [{ id: 'europe', name }], massifs: [m('b', 20), m('a', 20), m('c', 10), m('d', 1, false)] });
    expect(result.map((x) => x.id)).toEqual(['c', 'a', 'b']);
  });
});

describe('repository configuration', () => {
  it('bundles at least one massif and a resolvable layout', () => {
    expect(massifs.length).toBeGreaterThan(0);
    const resolved = resolveLayout(massifs[0]!.id, layout, tiles, kpis);
    expect(resolved.length).toBe(layout.default.length);
  });
});

describe('filters', () => {
  const name = { fr: 'x', en: 'x', es: 'x' };
  const snowKpi: Kpi = { id: 'k1', aggregator: 'a', name, description: name, filters: ['snow'] };
  const powderKpi: Kpi = { id: 'k2', aggregator: 'a', name, description: name, filters: ['powder'] };
  const resolved = [
    { tile: tile('t1', ['k1']), kpis: [snowKpi] },
    { tile: tile('t2', ['k2']), kpis: [powderKpi] },
  ];
  const snow = { id: 'snow', name };
  const wind = { id: 'wind', name };

  it('keeps the tiles tagged with a filter, every tile without one', () => {
    expect(filterTiles(resolved, snow).map((r) => r.tile.id)).toEqual(['t1']);
    expect(filterTiles(resolved, undefined)).toHaveLength(2);
  });

  it('hides filters that match no tile of the current layout', () => {
    expect(usableFilters([snow, wind], resolved).map((f) => f.id)).toEqual(['snow']);
  });

  it('bundles the repository filters with at least one usable filter', () => {
    expect(usableFilters(filters, resolveLayout(massifs[0]!.id, layout, tiles, kpis)).length).toBeGreaterThan(1);
  });
});

describe('pages and menu', () => {
  const title = { fr: 'x', en: 'x', es: 'x' };
  const page = (id: string) => ({ id, title, sections: [{ id: 's', title, paragraphs: [title] }] });

  it('lists menu pages in menu order and skips unknown ids', () => {
    const file = {
      menu: { repository: 'https://example.org', pages: ['b', 'missing', 'a'] },
      pages: [page('a'), page('b')],
    };
    expect(menuPages(file as never).map((p) => p.id)).toEqual(['b', 'a']);
  });

  it('hides disabled filters', () => {
    const name = { fr: 'x', en: 'x', es: 'x' };
    const file = { filters: [{ id: 'a', name }, { id: 'b', name, enabled: false }, { id: 'c', name, enabled: true }] };
    expect(enabledFilters(file as never).map((f) => f.id)).toEqual(['a', 'c']);
  });

  it('lists the attribution of enabled sources once', () => {
    const attribution = { name: 'Open-Meteo', url: 'https://open-meteo.com/', license: 'CC BY 4.0' };
    const source = (id: string, enabled = true) => ({ id, extractor: id, transformer: id, enabled, attribution });
    const other = { ...source('c'), attribution: { name: 'OSM', url: 'https://osm.org' } };
    expect(sourceAttributions([source('a'), source('b'), source('x', false), other])).toEqual([
      attribution,
      other.attribution,
    ]);
  });

  it('bundles a menu with a repository link and existing pages', () => {
    expect(menu.repository).toMatch(/^https:\/\/github\.com\//);
    expect(menuLinks.length).toBe(menu.pages.length);
    expect(pages.map((p) => p.id)).toEqual(expect.arrayContaining(['legal', 'privacy']));
  });

  it('knows station names by massif and id', () => {
    expect(stationNames.get('pyrenees/cauterets')).toMatch(/Cauterets/);
  });
});

describe('rewinds', () => {
  it('indexes Rewind payloads by rewind and massif from their file paths', () => {
    const payload = { rewind_id: '2025-26', massif_id: 'pyrenees' } as never;
    const index = indexRewinds({ '/config/rewind/2025-26/pyrenees.json': payload });
    expect(index.get('2025-26/pyrenees')).toBe(payload);
  });

  it('turns YAML dates (parsed as Date objects) back into YYYY-MM-DD strings', () => {
    const rewind = { id: 'x', name, start: new Date('2025-12-01') as never, end: '2026-05-01', massifs: ['m'] as [string], kpis: ['k'] as [string], filter: 'f' };
    expect(enabledRewinds({ rewinds: [rewind, { ...rewind, id: 'off', enabled: false }] })).toEqual([
      { ...rewind, start: '2025-12-01' },
    ]);
  });

  it('bundles the Rewind 25/26 with string dates', () => {
    const rewind = rewinds.find((r) => r.id === '2025-26');
    expect(rewind?.start).toBe('2025-12-01');
    expect(rewind?.end).toBe('2026-05-01');
  });

  it('keeps the Rewind 25/26 behind its filter, hidden for now with the Mood filter', () => {
    const rewind = rewinds.find((r) => r.id === '2025-26');
    expect(rewind).toBeDefined();
    expect(rewindOfFilter(rewind!.filter)).toBe(rewind);
    expect(filters.map((f) => f.id)).not.toContain(rewind!.filter);
    expect(filters.map((f) => f.id)).not.toContain('mood');
  });
});

describe('stations and countries', () => {
  it('knows the country of every station (FR by default)', () => {
    expect(stationCountries.size).toBe(siteStations.length);
    expect(new Set(stationCountries.values())).toEqual(new Set(['FR'])); // French Pyrenees only
    const countries = stationCountriesOf([
      { id: 'formigal', massifId: 'm', country: 'ES' },
      { id: 'piau', massifId: 'm' },
    ]);
    expect(countries.get('formigal')).toBe('ES');
    expect(countries.get('piau')).toBe('FR');
  });
});

describe('ski areas', () => {
  it('links Grand Tourmalet to La Mongie and Barèges', () => {
    const area = skiAreaOf('pyrenees', 'grand-tourmalet');
    expect(area?.shortName).toBe('Grand Tourmalet');
    expect(skiAreaStations(area!).map((s) => s.id)).toEqual(['la-mongie', 'bareges']);
    expect(stationSkiArea('pyrenees', 'bareges')?.id).toBe('grand-tourmalet');
    expect(stationSkiArea('pyrenees', 'cauterets')).toBeUndefined();
  });

  it('gives each place its canonical address', () => {
    expect(placeRoute('pyrenees', 'grand-tourmalet')).toEqual({ kind: 'area', massif: 'pyrenees', area: 'grand-tourmalet' });
    expect(placeRoute('pyrenees', 'la-mongie')).toEqual({
      kind: 'station',
      massif: 'pyrenees',
      station: 'la-mongie',
      area: 'grand-tourmalet',
    });
    expect(placeRoute('pyrenees', 'cauterets')).toEqual({ kind: 'station', massif: 'pyrenees', station: 'cauterets' });
  });

  it('reads a ski area as one place: lowest base, highest summit, no area of its own', () => {
    const area = { id: 't', massifId: 'm', name: 'Grand T', shortName: 'T' };
    const place = areaPlace(area, [
      { id: 'a', massifId: 'm', skiArea: 't', country: 'FR', elevation: { base: 1800, summit: 2500 } },
      { id: 'b', massifId: 'm', skiArea: 't', country: 'FR', elevation: { base: 1400, summit: 2350 } },
      { id: 'c', massifId: 'm', elevation: { base: 1000, summit: 3000 } },
    ]);
    expect(place).toMatchObject({ id: 't', massifId: 'm', shortName: 'T', skiArea: null, country: 'FR', countries: [] });
    expect(place.elevation).toEqual({ base: 1400, summit: 2500 });
  });

  it('never gives a ski area and a station the same id (they share an address)', () => {
    for (const area of siteSkiAreas) {
      expect(siteStations.some((s) => s.massifId === area.massifId && s.id === area.id), area.id).toBe(false);
    }
  });
});


describe('station page hero', () => {
  it('names the massif of every station (first item of the elevation line)', () => {
    for (const station of siteStations) {
      const massif = massifs.find((m) => m.id === station.massifId);
      expect(massif, station.id).toBeDefined();
      for (const locale of ['fr', 'en', 'es'] as const) expect(massif?.name[locale], station.id).toBeTruthy();
    }
  });
});
