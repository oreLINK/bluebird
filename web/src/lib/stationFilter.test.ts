import { describe, expect, it } from 'vitest';
import { type Filter, type Kpi, filters, stationTiles } from './config';
import { nextPath } from './filterLevels';
import { stationFilterState } from './stationFilter';
import { soloTiles } from './stationPage';

const name = (fr: string) => ({ fr, en: fr, es: fr });
const kpi = (id: string, tags: string[] = []) => ({ id, name: name(id), filters: tags }) as unknown as Kpi;
const solo = (id: string, tags: string[] = []) => ({
  tile: { id: `station_${id}`, scope: 'station', format: 'solo', kpis: [id] } as never,
  kpi: kpi(id, tags),
  panels: [],
});

const solos = [
  solo('millesime'),
  solo('snowfall', ['snow']),
  solo('cannons', ['snow']),
  solo('depth', ['snow']),
  solo('avalanche', ['safety']),
];
const testFilters: Filter[] = [
  {
    id: 'snow',
    name: name('Neige'),
    icon: 'snowflake',
    levels: ['subcategory'],
    subcategories: [
      { id: 'falls', name: name('Chutes'), kpis: ['snowfall', 'cannons'] },
      { id: 'ground', name: name('Au sol'), kpis: ['depth'] },
      { id: 'other', name: name('Autre'), kpis: ['no_solo'] },
    ],
  },
  {
    id: 'safety',
    name: name('Sécurité'),
    levels: ['subcategory'],
    subcategories: [{ id: 'offpiste', name: name('Hors-piste'), kpis: ['avalanche'] }],
  },
  { id: 'sky', name: name('Ciel') }, // no solo tile: not offered
  {
    id: 'mood',
    name: name('Humeur'),
    levels: ['mood_group', 'mood'],
    moods: [{ id: 'on-site', name: name('Sur place'), moods: [{ id: 'free', name: name('Free'), kpis: ['snowfall'] }] }],
  } as Filter,
];
const keys = (state: ReturnType<typeof stationFilterState>) =>
  state.chips.map((c) => `${c.level}:${c.id}${c.pressed ? '*' : ''}`);
const ids = (state: ReturnType<typeof stationFilterState>) => state.solos.map((s) => s.kpi.id);

describe('stationFilterState', () => {
  it('offers the filters with a solo tile and shows every tile with nothing chosen', () => {
    const state = stationFilterState([], testFilters, solos);
    expect(keys(state)).toEqual(['1:snow', '1:safety']);
    expect(ids(state)).toEqual(['millesime', 'snowfall', 'cannons', 'depth', 'avalanche']);
  });

  it('narrows to a filter, then to one of its sub-categories with a solo tile', () => {
    const snow = stationFilterState(['snow'], testFilters, solos);
    expect(keys(snow)).toEqual(['1:snow*', '2:falls', '2:ground']);
    expect(ids(snow)).toEqual(['snowfall', 'cannons', 'depth']);
    const falls = stationFilterState(['snow', 'falls'], testFilters, solos);
    expect(keys(falls)).toEqual(['1:snow*', '2:falls*']);
    expect(ids(falls)).toEqual(['snowfall', 'cannons']);
  });

  it('skips a single sub-category and drops unknown path items', () => {
    expect(keys(stationFilterState(['safety'], testFilters, solos))).toEqual(['1:safety*']);
    expect(stationFilterState(['snow', 'morning'], testFilters, solos).path).toEqual(['snow']);
    expect(stationFilterState(['sky'], testFilters, solos).path).toEqual([]);
    expect(stationFilterState(['mood', 'on-site'], testFilters, solos).path).toEqual([]);
  });

  it('follows a tap like the KPI view: a pressed chip removes its level and the ones after', () => {
    const falls = stationFilterState(['snow', 'falls'], testFilters, solos);
    expect(nextPath(falls.path, falls.chips[1]!)).toEqual(['snow']);
    expect(nextPath(falls.path, falls.chips[0]!)).toEqual([]);
  });

  it('gives every solo tile of the site to exactly one shown filter or none (the Millésime)', () => {
    const real = soloTiles(stationTiles(), null, 'cauterets', 0);
    const home = stationFilterState([], filters, real);
    expect(home.solos).toHaveLength(real.length);
    const counted = home.chips.flatMap((c) => stationFilterState([c.id], filters, real).solos.map((s) => s.kpi.id));
    expect(new Set(counted).size).toBe(counted.length);
    expect(counted).not.toContain('millesime');
    expect(counted.length).toBe(real.length - 1);
  });
});
