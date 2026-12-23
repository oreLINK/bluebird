/**
 * The list of all resorts (Menu › Toutes les stations): pure, unit-tested.
 * Each massif with its rows, a row being a resort or a ski area with its
 * resorts, sorted alphabetically by the name shown in the locale of the site.
 */
import type { SiteSkiArea, SiteStation } from './config';
import type { Massif } from './generated/massifs';
import type { Locale } from './i18n/core';
import { INTL_LOCALE } from './format';

/** A row of the list: a resort, or a ski area with its resorts. */
export type StationEntry =
  | { id: string; name: string; station: SiteStation }
  | { id: string; name: string; area: SiteSkiArea; stations: SiteStation[] };

export interface StationSection {
  massif: Massif;
  /** Resorts of the massif (a ski area counts its stations). */
  count: number;
  entries: StationEntry[];
}

/** Name shown for a resort in the list. */
export const stationName = (station: SiteStation): string => station.shortName ?? station.name ?? station.id;

/**
 * Massifs in configuration order (those without a resort left out), each with
 * its resorts and ski areas in alphabetical order of their shown names, and
 * the resorts of a ski area in alphabetical order too. Accents and case are
 * ignored, numbers compared as numbers (the collation of `locale`).
 */
export function stationSections(
  massifs: Massif[],
  stations: SiteStation[],
  areas: SiteSkiArea[],
  locale: Locale,
): StationSection[] {
  const collator = new Intl.Collator(INTL_LOCALE[locale], { sensitivity: 'base', numeric: true });
  const byName = (a: { name: string }, b: { name: string }) => collator.compare(a.name, b.name);
  const sortStations = (list: SiteStation[]) =>
    list.map((station) => ({ name: stationName(station), station })).sort(byName).map((e) => e.station);
  return massifs
    .map((massif) => {
      const own = stations.filter((s) => s.massifId === massif.id);
      const entries: StationEntry[] = [];
      for (const station of own) {
        const area = areas.find((a) => a.massifId === massif.id && a.id === station.skiArea);
        if (!area) entries.push({ id: station.id, name: stationName(station), station });
        else if (!entries.some((e) => e.id === area.id)) {
          const members = sortStations(own.filter((s) => s.skiArea === area.id));
          entries.push({ id: area.id, name: area.shortName, area, stations: members });
        }
      }
      return { massif, count: own.length, entries: entries.sort(byName) };
    })
    .filter((s) => s.count > 0);
}
