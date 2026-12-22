import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { HOME, RESERVED_SEGMENTS, TAB_ROUTES, backStep, pageFromHash, parsePath, pathOf, sameRoute, tabOf, tabTap, type Route } from './routes';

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
    expect(parsePath('/bluebird/kpi/', '/bluebird/')).toEqual({ kind: 'kpi' });
  });

  it('reads a station of a ski area under its area', () => {
    expect(parsePath('/bluebird/stations/pyrenees/grand-tourmalet/la-mongie/', '/bluebird/')).toEqual({
      kind: 'station',
      massif: 'pyrenees',
      station: 'la-mongie',
      area: 'grand-tourmalet',
    });
    // The area itself reads as a station: App sends it to its page (placeRoute).
    expect(parsePath('/stations/pyrenees/grand-tourmalet/', '/')).toEqual({
      kind: 'station',
      massif: 'pyrenees',
      station: 'grand-tourmalet',
    });
    expect(pathOf({ kind: 'area', massif: 'pyrenees', area: 'grand-tourmalet' }, '/')).toBe(
      '/stations/pyrenees/grand-tourmalet/',
    );
  });

  it('names nothing outside the base, malformed or reserved paths', () => {
    expect(parsePath('/other/guide/', '/bluebird/')).toBeNull();
    expect(parsePath('/stations/pyrenees/', '/')).toBeNull();
    expect(parsePath('/stations/pyrenees/a/b/c/', '/')).toBeNull();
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
      '/bluebird/favorites/',
      '/bluebird/stations/pyrenees/font-romeu/',
      '/bluebird/stations/pyrenees/grand-tourmalet/bareges/',
      '/bluebird/search/',
      '/bluebird/menu/',
      '/bluebird/kpi/',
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
    expect(tabOf(station, 'spot')).toBe('spot');
    expect(tabOf(station, 'menu')).toBe('menu');
    expect(tabOf(station, 'search')).toBe('menu');
    // the list of all resorts is a sub-view of Menu
    expect(tabOf({ kind: 'stations' }, 'spot')).toBe('menu');
    expect(tabOf({ kind: 'favorites' }, 'kpi')).toBe('menu');
    expect(tabOf({ kind: 'page', page: 'guide' }, 'kpi')).toBe('menu');
  });
});

describe('backStep', () => {
  it('steps back in the history only from an entry the site pushed', () => {
    const list = TAB_ROUTES.menu;
    expect(backStep({ pushed: true, scroll: 120 }, list)).toBe('history');
    // opened from outside (a shared link, a search engine): the tab's view instead
    expect(backStep(null, list)).toEqual(list);
    expect(backStep({ scroll: 40 }, HOME)).toEqual(HOME);
    expect(backStep({ pushed: 'yes' }, HOME)).toEqual(HOME);
  });
});

describe('tabTap', () => {
  const station: Route = { kind: 'station', massif: 'pyrenees', station: 'cauterets' };
  it('goes back to the view of the tab from a station page or a page sheet', () => {
    expect(tabTap('kpi', station)).toEqual({ kind: 'kpi' });
    expect(tabTap('spot', station)).toEqual(HOME);
    expect(tabTap('menu', station)).toEqual({ kind: 'menu' });
    expect(tabTap('menu', { kind: 'stations' })).toEqual({ kind: 'menu' });
    expect(tabTap('menu', { kind: 'page', page: 'about' })).toEqual({ kind: 'menu' });
  });

  it('scrolls to the top when the view of the tab is already shown', () => {
    expect(tabTap('spot', HOME)).toBe('top');
    expect(tabTap('kpi', { kind: 'kpi' })).toBe('top');
    expect(tabTap('menu', { kind: 'menu' })).toBe('top');
  });
});
