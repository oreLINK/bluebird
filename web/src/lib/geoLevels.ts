/**
 * The place of the KPI view (unit-tested): one massif, its refreshed payload.
 * Places run Monde > Continent > Massif > Domaine > Station, but the KPI view
 * is chosen down to the massif only: continents just group the massifs in the
 * place menu (PickerPlace.svelte, a heading from two continents with
 * massifs), and the ski areas (domaines) and stations stay in the rankings
 * (`groupSkiAreas` of lib/kpiView.ts) and on their own pages. Tiles rank every
 * station of the massif.
 */
import type { Continent, Massif, SiteStation } from './config';
import type { Localized } from './generated/massifs';

/** The site's home country: its resorts carry no flag. */
export const HOME_COUNTRY = 'FR';

/** Flag emoji of an ISO 3166-1 alpha-2 code ('ES' → 🇪🇸); '' for anything else. */
export function flagOf(country: string | null | undefined): string {
  if (!country || !/^[A-Z]{2}$/.test(country)) return '';
  return String.fromCodePoint(...[...country].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

/** A massif of the place menu. */
export interface PlaceOption {
  id: string;
  name: Localized;
  /** Its number of resorts. */
  count: number;
  /** Countries of its resorts (ISO alpha-2), the most resorts first. */
  countries: string[];
  chosen: boolean;
}

/** The massifs of one continent; `continent` is null below two continents (no heading). */
export interface PlaceGroup {
  continent: Continent | null;
  massifs: PlaceOption[];
}

/**
 * Countries of a massif's resorts (ISO alpha-2): each resort's `country`
 * (FR by default) and the other countries of a cross-border ski area
 * (`countries`), ordered by number of resorts, then by first appearance.
 */
export function massifCountries(massifId: string, stations: SiteStation[]): string[] {
  const counts = new Map<string, number>();
  for (const s of stations) {
    if (s.massifId !== massifId) continue;
    for (const c of new Set([s.country ?? HOME_COUNTRY, ...(s.countries ?? [])])) counts.set(c, (counts.get(c) ?? 0) + 1);
  }
  // Map keeps first appearance; a stable sort keeps it among equal counts.
  return [...counts].sort((a, b) => b[1] - a[1]).map(([c]) => c);
}

/**
 * The massifs of the place menu, grouped by continent in configuration
 * order (continents without a massif left out; massifs of an unknown
 * continent last), the chosen one marked.
 */
export function placeGroups(
  massifs: Massif[],
  stations: SiteStation[],
  continents: Continent[],
  chosen: string,
): PlaceGroup[] {
  const option = (m: Massif): PlaceOption => ({
    id: m.id,
    name: m.name,
    count: stations.filter((s) => s.massifId === m.id).length,
    countries: massifCountries(m.id, stations),
    chosen: m.id === chosen,
  });
  const groups = continents
    .map((c) => ({ continent: c, massifs: massifs.filter((m) => m.continent === c.id).map(option) }))
    .filter((g) => g.massifs.length > 0);
  const known = new Set(groups.map((g) => g.continent.id));
  const others = massifs.filter((m) => !known.has(m.continent)).map(option);
  if (groups.length < 2) return [{ continent: null, massifs: massifs.map(option) }];
  return others.length ? [...groups, { continent: null, massifs: others }] : groups;
}

/**
 * The massif of the stored place: preference `geo` (a former path such as
 * `europe/pyrenees/grand-tourmalet` keeps its massif), else the former
 * `massif` preference, else the first massif.
 */
export function readGeoMassif(stored: string | null, legacyMassif: string | null, massifs: Massif[]): string {
  const ids = new Set(massifs.map((m) => m.id));
  const found = [...(stored ?? '').split('/'), legacyMassif ?? ''].find((id) => ids.has(id));
  return found ?? massifs[0]?.id ?? '';
}
