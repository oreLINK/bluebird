import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { HOME, RESERVED_SEGMENTS, TAB_ROUTES, pageFromHash, parsePath, pathOf, sameRoute, tabOf } from './routes';

describe('parsePath', () => {
  it('reads the home page under any base', () => {
    expect(parsePath('/', '/')).toEqual(HOME);
    expect(parsePath('/bluebird/', '/bluebird/')).toEqual(HOME);
    expect(parsePath('/bluebird', '/bluebird/')).toEqual(HOME);
    expect(parsePath('/bluebird/index.html', '/bluebird/')).toEqual(HOME);
  });

  it('reads a station and a page, with or without the trailing slash', () => {
    const cauterets = { kind: 'station', massif: 'pyrenees', station: 'cauterets' };
    expect(parsePath('/bluebird/stations/pyrenees/cauterets/', '/bluebird/')).toEqual(cauterets);
    expect(parsePath('/bluebird/stations/pyrenees/cauterets', '/bluebird/')).toEqual(cauterets);
    expect(parsePath('/stations/pyrenees/cauterets/index.html', '/')).toEqual(cauterets);
    expect(parsePath('/bluebird/guide/', '/bluebird/')).toEqual({ kind: 'page', page: 'guide' });
  });

  it('reads the views of the bottom bar', () => {
    expect(parsePath('/bluebird/stations/', '/bluebird/')).toEqual({ kind: 'stations' });
    expect(parsePath('/search', '/')).toEqual({ kind: 'search' });
    expect(parsePath('/menu/index.html', '/')).toEqual({ kind: 'menu' });
  });

  it('names nothing outside the base, malformed or reserved paths', () => {
    expect(parsePath('/other/guide/', '/bluebird/')).toBeNull();
    expect(parsePath('/stations/pyrenees/', '/')).toBeNull();
    expect(parsePath('/stations/pyrenees/a/b/', '/')).toBeNull();
    expect(parsePath('/Guide Page/', '/')).toBeNull();
    expect(parsePath('/data/', '/')).toBeNull();
    expect(parsePath('/a/b/', '/')).toBeNull();
  });
});

describe('pathOf', () => {
  it('writes every route back to the path it was read from', () => {
    for (const path of [
      '/bluebird/',
      '/bluebird/stations/',
      '/bluebird/stations/pyrenees/font-romeu/',
      '/bluebird/search/',
      '/bluebird/menu/',
      '/bluebird/privacy/',
    ]) {
      const route = parsePath(path, '/bluebird/');
      expect(route).not.toBeNull();
      expect(pathOf(route!, '/bluebird/')).toBe(path);
    }
    expect(pathOf(HOME, '/bluebird')).toBe('/bluebird/');
  });
});

describe('pageFromHash', () => {
  it('reads the former hash links', () => {
    expect(pageFromHash('#legal')).toBe('legal');
    expect(pageFromHash('#/privacy')).toBe('privacy');
    expect(pageFromHash('')).toBeNull();
    expect(pageFromHash('#Not a page')).toBeNull();
    expect(pageFromHash('#stations')).toBeNull();
  });
});

describe('sameRoute', () => {
  it('compares routes by their address', () => {
    expect(sameRoute(HOME, { kind: 'home' })).toBe(true);
    expect(sameRoute({ kind: 'page', page: 'guide' }, { kind: 'page', page: 'legal' })).toBe(false);
  });
});

describe('RESERVED_SEGMENTS', () => {
  it('match the page ids refused by bluebird validate (config.py RESERVED_PATHS)', () => {
    const python = readFileSync(new URL('../../../pipeline/src/bluebird_pipeline/config.py', import.meta.url), 'utf8');
    const tuple = python.match(/^RESERVED_PATHS = \(([^)]*)\)/m)?.[1] ?? '';
    expect([...tuple.matchAll(/"([^"]+)"/g)].map((m) => m[1])).toEqual([...RESERVED_SEGMENTS]);
  });
});

describe('tabOf', () => {
  it('names the tab of each view, a station page keeping the tab it came from', () => {
    for (const [tab, route] of Object.entries(TAB_ROUTES)) expect(tabOf(route, 'menu')).toBe(tab);
    const station = { kind: 'station', massif: 'pyrenees', station: 'cauterets' } as const;
    expect(tabOf(station, 'kpi')).toBe('kpi');
    expect(tabOf(station, 'stations')).toBe('stations');
    expect(tabOf(station, 'search')).toBe('stations');
    expect(tabOf({ kind: 'page', page: 'guide' }, 'kpi')).toBe('menu');
  });
});
