import { describe, expect, it } from 'vitest';
import {
  type Continent,
  type Massif,
  type SiteSkiArea,
  type SiteStation,
  continents,
  massifs,
  siteSkiAreas,
  siteStations,
} from './config';
import { nextPath } from './filterLevels';
import { flagOf, geoState, placeLevels, readGeoPath } from './geoLevels';

const name = (fr: string) => ({ fr, en: fr, es: fr });
const massif = (id: string, continent: string): Massif =>
  ({ id, name: name(id), continent, bbox: [0, 0, 1, 1] }) as Massif;
const alps = massif('alpes-du-nord', 'europe');
const jura = massif('jura', 'europe');
const rockies = massif('rocheuses', 'amerique-du-nord');
const all = [alps, jura];
const world: Continent[] = [
  { id: 'europe', name: name('Europe') },
  { id: 'amerique-du-nord', name: name('Amérique du Nord') },
  { id: 'asie', name: name('Asie') }, // no massif: no chip
];
const st = (id: string, massifId: string, skiArea?: string): SiteStation => ({ id, massifId, skiArea });
const stations = [
  st('avoriaz', 'alpes-du-nord', 'portes-du-soleil'),
  st('morzine', 'alpes-du-nord', 'portes-du-soleil'),
  st('champery', 'alpes-du-nord', 'portes-du-soleil'),
  st('la-clusaz', 'alpes-du-nord'),
  st('val-thorens', 'alpes-du-nord', 'trois-vallees'),
  st('meribel', 'alpes-du-nord', 'trois-vallees'),
  st('la-plagne', 'alpes-du-nord', 'solo'), // a ski area of one station: no chip
  st('metabief', 'jura'),
  st('aspen', 'rocheuses'),
];
const area = (id: string, massifId: string, areaName: string): SiteSkiArea => ({
  id,
  massifId,
  name: areaName,
  shortName: areaName,
});
const skiAreas: SiteSkiArea[] = [
  area('portes-du-soleil', 'alpes-du-nord', 'Portes du Soleil'),
  area('trois-vallees', 'alpes-du-nord', 'Les 3 Vallées'),
  area('solo', 'alpes-du-nord', 'Solo'),
];
const keys = (s: ReturnType<typeof geoState>) => s.chips.map((c) => `${c.key}${c.pressed ? '*' : ''}`);
const ids = (s: ReturnType<typeof geoState>) => (s.stationIds ? [...s.stationIds].sort() : null);

describe('geoState', () => {
  it('lists the massifs and keeps the last one on the page when none is chosen', () => {
    const state = geoState([], all, stations, skiAreas, 'jura', world);
    expect(keys(state)).toEqual(['1:alpes-du-nord', '1:jura']); // one continent: skipped
    expect(state.massifId).toBe('jura');
    expect(state.stationIds).toBeNull();
  });

  it('offers the ski areas of two stations or more, then narrows to one', () => {
    const alpes = geoState(['alpes-du-nord'], all, stations, skiAreas, '', world);
    expect(keys(alpes)).toEqual(['1:alpes-du-nord*', '2:portes-du-soleil', '2:trois-vallees']);
    expect(alpes.stationIds).toBeNull();
    const pds = geoState(['alpes-du-nord', 'portes-du-soleil'], all, stations, skiAreas, '', world);
    expect(ids(pds)).toEqual(['avoriaz', 'champery', 'morzine']);
    expect(pds.chips.at(-1)?.name.fr).toBe('Portes du Soleil');
  });

  it('offers the continents once there are two with massifs', () => {
    const three = [alps, jura, rockies];
    const top = geoState([], three, stations, skiAreas, 'jura', world);
    expect(keys(top)).toEqual(['1:europe', '1:amerique-du-nord']);
    expect(top.massifId).toBe('jura');
    const europe = geoState(['europe'], three, stations, skiAreas, '', world);
    expect(keys(europe)).toEqual(['1:europe*', '2:alpes-du-nord', '2:jura']);
    const tv = geoState(['europe', 'alpes-du-nord', 'trois-vallees'], three, stations, skiAreas, '', world);
    expect(tv.path).toEqual(['europe', 'alpes-du-nord', 'trois-vallees']);
    expect(ids(tv)).toEqual(['meribel', 'val-thorens']);
  });

  it('drops unknown path items, such as a former département', () => {
    expect(geoState(['jura', 'doubs'], all, stations, skiAreas, '', world).path).toEqual(['jura']);
    expect(geoState(['pyrenees', 'hautes-pyrenees'], massifs, siteStations, siteSkiAreas, '', continents).path).toEqual([
      'pyrenees',
    ]);
  });

  it('removes a chosen place with the levels after it', () => {
    const pds = geoState(['alpes-du-nord', 'portes-du-soleil'], all, stations, skiAreas, '', world);
    expect(nextPath(pds.path, pds.chips[0]!)).toEqual([]);
  });

  it('lists every option of every chosen level, with station counts', () => {
    const view = (path: string[], list = all) =>
      placeLevels(path, list, stations, skiAreas, '', world).map((l) => [
        l.kind,
        l.total,
        l.options.map((o) => `${o.id}:${o.count}${o.chosen ? '*' : ''}`),
      ]);
    expect(view([])).toEqual([['massif', 0, ['alpes-du-nord:7', 'jura:1']]]);
    expect(view(['alpes-du-nord', 'trois-vallees'])).toEqual([
      ['massif', 0, ['alpes-du-nord:7*', 'jura:1']],
      ['area', 7, ['portes-du-soleil:3', 'trois-vallees:2*']],
    ]);
    expect(view(['jura'])).toEqual([['massif', 0, ['alpes-du-nord:7', 'jura:1*']]]);
    expect(view(['europe', 'jura'], [alps, jura, rockies])).toEqual([
      ['continent', 0, ['europe:8*', 'amerique-du-nord:1']],
      ['massif', 0, ['alpes-du-nord:7', 'jura:1*']],
    ]);
  });

  it('turns a country code into its flag', () => {
    expect(flagOf('ES')).toBe('🇪🇸');
    expect(flagOf('AD')).toBe('🇦🇩');
    expect(flagOf('es')).toBe('');
    expect(flagOf(null)).toBe('');
  });

  it('reads the stored place, or the former massif preference', () => {
    expect(readGeoPath('pyrenees/grand-tourmalet', null)).toEqual(['pyrenees', 'grand-tourmalet']);
    expect(readGeoPath(null, 'pyrenees')).toEqual(['pyrenees']);
    expect(readGeoPath(null, null)).toEqual([]);
  });

  it('offers Grand Tourmalet under the Pyrenees', () => {
    const state = geoState(['pyrenees'], massifs, siteStations, siteSkiAreas, '', continents);
    expect(state.chips.map((c) => c.name.fr)).toEqual(['Pyrénées', 'Grand Tourmalet']);
    const gt = geoState(['pyrenees', 'grand-tourmalet'], massifs, siteStations, siteSkiAreas, '', continents);
    expect(ids(gt)).toEqual(['bareges', 'la-mongie']);
  });
});
