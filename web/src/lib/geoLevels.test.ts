import { describe, expect, it } from 'vitest';
import { type Continent, type Massif, type SiteStation, continents, massifs, siteStations } from './config';
import { flagOf, placeGroups, readGeoMassif } from './geoLevels';

const name = (fr: string) => ({ fr, en: fr, es: fr });
const massif = (id: string, continent: string): Massif =>
  ({ id, name: name(id), continent, bbox: [0, 0, 1, 1] }) as Massif;
const alps = massif('alpes-du-nord', 'europe');
const jura = massif('jura', 'europe');
const rockies = massif('rocheuses', 'amerique-du-nord');
const world: Continent[] = [
  { id: 'europe', name: name('Europe') },
  { id: 'amerique-du-nord', name: name('Amérique du Nord') },
  { id: 'asie', name: name('Asie') }, // no massif: no group
];
const st = (id: string, massifId: string): SiteStation => ({ id, massifId });
const stations = [st('avoriaz', 'alpes-du-nord'), st('morzine', 'alpes-du-nord'), st('metabief', 'jura'), st('aspen', 'rocheuses')];

describe('placeGroups', () => {
  it('lists the massifs with their resorts, the chosen one marked, no heading for one continent', () => {
    expect(placeGroups([alps, jura], stations, world, 'jura')).toEqual([
      {
        continent: null,
        massifs: [
          { id: 'alpes-du-nord', name: alps.name, count: 2, chosen: false },
          { id: 'jura', name: jura.name, count: 1, chosen: true },
        ],
      },
    ]);
  });

  it('groups the massifs by continent from two continents, in configuration order', () => {
    const groups = placeGroups([rockies, alps, jura], stations, world, 'alpes-du-nord');
    expect(groups.map((g) => [g.continent?.id, g.massifs.map((m) => m.id)])).toEqual([
      ['europe', ['alpes-du-nord', 'jura']],
      ['amerique-du-nord', ['rocheuses']],
    ]);
  });

  it('lists the Pyrenees with every resort of the site', () => {
    const [group] = placeGroups(massifs, siteStations, continents, 'pyrenees');
    expect(group!.massifs.find((m) => m.id === 'pyrenees')).toMatchObject({ count: 28, chosen: true });
  });
});

describe('readGeoMassif', () => {
  it('keeps the massif of a stored place, a former path included', () => {
    expect(readGeoMassif('jura', null, [alps, jura])).toBe('jura');
    expect(readGeoMassif('europe/alpes-du-nord/portes-du-soleil', null, [alps, jura])).toBe('alpes-du-nord');
  });

  it('falls back on the former massif preference, then the first massif', () => {
    expect(readGeoMassif(null, 'jura', [alps, jura])).toBe('jura');
    expect(readGeoMassif('nowhere', null, [alps, jura])).toBe('alpes-du-nord');
    expect(readGeoMassif(null, null, [])).toBe('');
  });
});

describe('flagOf', () => {
  it('turns a country code into its flag', () => {
    expect(flagOf('ES')).toBe('🇪🇸');
    expect(flagOf('es')).toBe('');
    expect(flagOf(undefined)).toBe('');
  });
});
