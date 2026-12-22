import { describe, expect, it } from 'vitest';
import { readLastView, readStartPage, startView, writeLastView } from './lastView';
import { HOME, KPI, type Route } from './routes';

const station: Route = { kind: 'station', massif: 'pyrenees', station: 'cauterets' };

describe('lastView', () => {
  it('round-trips the views it remembers, with their tab', () => {
    for (const [route, tab] of [
      [HOME, 'spot'],
      [KPI, 'kpi'],
      [{ kind: 'stations' }, 'menu'],
      [station, 'kpi'],
      [{ kind: 'menu' }, 'menu'],
    ] as const) {
      expect(readLastView(writeLastView(route, tab))).toEqual({ route, tab });
    }
  });

  it('does not remember the search view nor a page', () => {
    expect(writeLastView({ kind: 'search' }, 'search')).toBeNull();
    expect(writeLastView({ kind: 'page', page: 'legal' }, 'menu')).toBeNull();
    expect(readLastView(JSON.stringify({ path: 'search/', tab: 'search' }))).toBeNull();
    expect(readLastView(JSON.stringify({ path: 'legal/', tab: 'menu' }))).toBeNull();
  });

  it('ignores absent, broken or foreign values', () => {
    expect(readLastView(null)).toBeNull();
    expect(readLastView('stations/')).toBeNull();
    expect(readLastView('{"path": 3}')).toBeNull();
    expect(readLastView(JSON.stringify({ path: 'stations/a/b/c/d/', tab: 'kpi' }))).toBeNull();
    expect(readLastView(JSON.stringify({ path: 'stations/', tab: 'nope' }))).toEqual({
      route: { kind: 'stations' },
      tab: 'spot',
    });
  });

  it('reads the former Stations tab as Menu', () => {
    expect(readLastView(JSON.stringify({ path: 'stations/', tab: 'stations' }))).toEqual({
      route: { kind: 'stations' },
      tab: 'menu',
    });
  });

  it('opens the start page only from the home address in a fresh entry', () => {
    const last = { route: station, tab: 'menu' as const };
    expect(startView(HOME, true, last, 'last')).toEqual(last);
    expect(startView(HOME, true, last, 'spot')).toBeNull();
    expect(startView(HOME, true, last, 'kpi')).toEqual({ route: KPI, tab: 'kpi' });
    expect(startView(HOME, false, last, 'kpi')).toBeNull();
    expect(startView({ kind: 'menu' }, true, last, 'last')).toBeNull();
    expect(startView(HOME, true, { route: HOME, tab: 'spot' }, 'last')).toBeNull();
    expect(startView(HOME, true, null, 'last')).toBeNull();
  });

  it('opens on the Spot page unless another start page was chosen', () => {
    expect(readStartPage(null)).toBe('spot');
    expect(readStartPage('kpi')).toBe('kpi');
    expect(readStartPage('last')).toBe('last');
    expect(readStartPage('home')).toBe('spot');
  });
});
