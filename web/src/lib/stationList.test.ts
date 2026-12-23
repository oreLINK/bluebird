import { describe, expect, it } from 'vitest';
import { massifs, siteSkiAreas, siteStations, type SiteSkiArea, type SiteStation } from './config';
import type { Massif } from './generated/massifs';
import { stationSections } from './stationList';

const massif = (id: string) => ({ id, name: { fr: id, en: id, es: id }, continent: 'europe', bbox: [0, 0, 1, 1] }) as Massif;
const station = (id: string, name: string, massifId = 'pyrenees', skiArea?: string): SiteStation =>
  ({ id, name, massifId, skiArea }) as SiteStation;
const area = (id: string, shortName: string, massifId = 'pyrenees'): SiteSkiArea => ({ id, massifId, name: shortName, shortName });

const names = (entries: { name: string }[]) => entries.map((e) => e.name);

describe('stationSections', () => {
  const stations = [
    station('saint-lary', 'Saint-Lary'),
    station('la-mongie', 'La Mongie', 'pyrenees', 'grand-tourmalet'),
    station('bourg-d-oueil', "Bourg-d'Oueil"),
    station('ax-3-domaines', 'Ax 3 Domaines'),
    station('bareges', 'Barèges', 'pyrenees', 'grand-tourmalet'),
    station('ecrins', 'Écrins', 'alps'),
    station('avoriaz', 'Avoriaz', 'alps'),
  ];
  const areas = [area('grand-tourmalet', 'Grand Tourmalet')];

  it('sorts resorts and ski areas alphabetically, accents ignored', () => {
    const [pyrenees, alps] = stationSections([massif('pyrenees'), massif('alps')], stations, areas, 'fr');
    expect(names(pyrenees!.entries)).toEqual(['Ax 3 Domaines', "Bourg-d'Oueil", 'Grand Tourmalet', 'Saint-Lary']);
    expect(names(alps!.entries)).toEqual(['Avoriaz', 'Écrins']);
  });

  it('sorts the resorts of a ski area and counts them', () => {
    const [pyrenees] = stationSections([massif('pyrenees')], stations, areas, 'en');
    const tourmalet = pyrenees!.entries.find((e) => e.id === 'grand-tourmalet');
    expect(tourmalet && 'area' in tourmalet ? tourmalet.stations.map((s) => s.id) : []).toEqual(['bareges', 'la-mongie']);
    expect(pyrenees!.count).toBe(5);
  });

  it('keeps the massifs in configuration order and leaves out an empty one', () => {
    const sections = stationSections([massif('jura'), massif('alps'), massif('pyrenees')], stations, areas, 'es');
    expect(sections.map((s) => s.massif.id)).toEqual(['alps', 'pyrenees']);
  });

  it('lists every resort of the site once, the Pyrenees in alphabetical order', () => {
    const [pyrenees] = stationSections(massifs, siteStations, siteSkiAreas, 'fr');
    const shown = pyrenees!.entries.flatMap((e) => ('area' in e ? e.stations.map((s) => s.id) : [e.station.id]));
    expect(shown.sort()).toEqual(siteStations.filter((s) => s.massifId === 'pyrenees').map((s) => s.id).sort());
    const order = names(pyrenees!.entries);
    expect(order).toEqual([...order].sort((a, b) => a.localeCompare(b, 'fr', { sensitivity: 'base' })));
    expect(order[0]).toBe('Artouste');
  });
});
