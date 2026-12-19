import { describe, expect, it } from 'vitest';
import { readLastView, startView, writeLastView } from './lastView';
import { HOME, type Route } from './routes';

const station: Route = { kind: 'station', massif: 'pyrenees', station: 'cauterets' };

describe('lastView', () => {
  it('round-trips the views it remembers, with their tab', () => {
    for (const [route, tab] of [
      [HOME, 'kpi'],
      [{ kind: 'stations' }, 'stations'],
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
    expect(readLastView(JSON.stringify({ path: 'stations/a/b/c/', tab: 'kpi' }))).toBeNull();
    expect(readLastView(JSON.stringify({ path: 'stations/', tab: 'nope' }))).toEqual({
      route: { kind: 'stations' },
      tab: 'kpi',
    });
  });

  it('opens the last view only from the home address in a fresh entry', () => {
    const last = { route: station, tab: 'stations' as const };
    expect(startView(HOME, true, last)).toEqual(last);
    expect(startView(HOME, false, last)).toBeNull();
    expect(startView({ kind: 'menu' }, true, last)).toBeNull();
    expect(startView(HOME, true, { route: HOME, tab: 'kpi' })).toBeNull();
    expect(startView(HOME, true, null)).toBeNull();
  });
});
