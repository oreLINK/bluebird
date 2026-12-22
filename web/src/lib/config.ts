/**
 * Site configuration, bundled at build time from the repository `config/` YAML.
 *
 * The pipeline validates these files (`bluebird validate`) and exports their
 * JSON Schemas, from which `src/lib/generated/*` types are produced. Pure
 * helpers take their inputs as arguments so they can be unit-tested.
 */
import filtersYaml from '@config/filters.yaml';
import kpisYaml from '@config/kpis.yaml';
import layoutYaml from '@config/layout.yaml';
import massifsYaml from '@config/massifs.yaml';
import pagesYaml from '@config/pages.yaml';
import rewindsYaml from '@config/rewinds.yaml';
import sourcesYaml from '@config/sources.yaml';
import tilesYaml from '@config/tiles.yaml';
import type { Filter, FiltersFile } from './generated/filters';
import type { Kpi, KpisFile } from './generated/kpis';
import type { LayoutFile } from './generated/layout';
import type { Continent, Massif, MassifsFile } from './generated/massifs';
import type { Route } from './routes';
import type { DiamondRewind } from './generated/diamond-rewind';
import type { Doc, DocBrowser, DocPage, DocPlatform, InstallRow, InstallScreen, MenuLinks, Page, PageSection, PagesFile } from './generated/pages';
import type { Rewind, RewindsFile } from './generated/rewinds';
import type { Attribution, Source, SourcesFile } from './generated/sources';
import type { StationsFile, Webcam } from './generated/stations';
import type { Tile, TilesFile } from './generated/tiles';

export type {
  Attribution,
  Continent,
  Doc,
  DocBrowser,
  DocPage,
  DocPlatform,
  InstallRow,
  InstallScreen,
  DiamondRewind,
  Filter,
  MenuLinks,
  Kpi,
  Massif,
  Page,
  PageSection,
  Rewind,
  Source,
  Tile,
  Webcam,
};

/** Enabled massifs, sorted by `order` then id. */
export function enabledMassifs(file: MassifsFile): Massif[] {
  return file.massifs
    .filter((m) => m.enabled !== false)
    .sort((a, b) => (a.order ?? 100) - (b.order ?? 100) || a.id.localeCompare(b.id));
}

/** A tile resolved with its KPI definitions. */
export interface ResolvedTile {
  tile: Tile;
  kpis: Kpi[];
}

/**
 * Tiles to show for a massif, in layout order. Unknown tile ids and tiles
 * whose KPIs are all disabled are dropped.
 */
export function resolveLayout(
  massifId: string,
  layout: LayoutFile,
  tiles: Tile[],
  kpis: Kpi[],
): ResolvedTile[] {
  const tilesById = new Map(tiles.map((t) => [t.id, t]));
  const kpisById = new Map(kpis.filter((k) => k.enabled !== false).map((k) => [k.id, k]));
  const order = layout.overrides?.[massifId] ?? layout.default;
  const resolved: ResolvedTile[] = [];
  for (const tileId of order) {
    const tile = tilesById.get(tileId);
    if (!tile) continue;
    const tileKpis = (tile.kpis ?? []).flatMap((id) => kpisById.get(id) ?? []);
    if ((tile.kpis ?? []).length > 0 && tileKpis.length === 0) continue;
    resolved.push({ tile, kpis: tileKpis });
  }
  return resolved;
}

/** Tiles matching a level-1 filter (a KPI tagged with its id); every tile without a filter. */
export function filterTiles(resolved: ResolvedTile[], filter: Filter | undefined): ResolvedTile[] {
  if (!filter) return resolved;
  if (filter.moods?.length) {
    const wanted = new Set(moodKpis(filter));
    return resolved.filter(({ kpis }) => kpis.some((kpi) => wanted.has(kpi.id)));
  }
  return resolved.filter(({ kpis }) => kpis.some((kpi) => kpi.filters?.includes(filter.id)));
}

/** Every KPI of a Mood filter's moods, once (they need no `filters:` tag). */
export function moodKpis(filter: Filter): string[] {
  return [...new Set((filter.moods ?? []).flatMap((g) => g.moods.flatMap((m) => m.kpis)))];
}

/** Level-1 filters worth showing in the bar: those matching at least one tile. */
export function usableFilters(filters: Filter[], resolved: ResolvedTile[]): Filter[] {
  return filters.filter((f) => filterTiles(resolved, f).length > 0);
}

/**
 * YAML dates (`start: 2025-12-01`) reach the bundle as JavaScript `Date`
 * objects (YAML timestamps), whereas the generated types say `string`:
 * bring them back to `YYYY-MM-DD`.
 */
export function isoDate(value: string | Date): string {
  return value instanceof Date ? value.toISOString().slice(0, 10) : value;
}

/** Enabled Rewinds with their dates as `YYYY-MM-DD` strings. */
export function enabledRewinds(file: RewindsFile): Rewind[] {
  return (file.rewinds ?? [])
    .filter((r) => r.enabled !== false)
    .map((r) => ({ ...r, start: isoDate(r.start), end: isoDate(r.end) }));
}

/** Rewind payloads keyed `<rewind_id>/<massif_id>`, from `config/rewind/<id>/<massif>.json` paths. */
export function indexRewinds(files: Record<string, DiamondRewind>): Map<string, DiamondRewind> {
  const index = new Map<string, DiamondRewind>();
  for (const [path, payload] of Object.entries(files)) {
    const [rewindId, file] = path.split('/').slice(-2);
    if (rewindId && file) index.set(`${rewindId}/${file.replace(/\.json$/, '')}`, payload);
  }
  return index;
}

/** Attributions of the enabled sources, without duplicates (same name and URL), in file order. */
export function sourceAttributions(sources: Source[]): Attribution[] {
  const seen = new Set<string>();
  const result: Attribution[] = [];
  for (const source of sources) {
    if (source.enabled === false) continue;
    const key = `${source.attribution.name}|${source.attribution.url}`;
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(source.attribution);
  }
  return result;
}

/** Pages listed in the Menu view, in menu order; unknown ids are skipped. */
export function menuPages(file: PagesFile): Page[] {
  return file.menu.pages.flatMap((id) => file.pages.find((p) => p.id === id) ?? []);
}

/** Level-1 filters shown on the site: `enabled: false` hides one (and all under it). */
export function enabledFilters(file: FiltersFile): Filter[] {
  return file.filters.filter((f) => f.enabled !== false);
}

const massifsFile = massifsYaml as MassifsFile;
const kpisFile = kpisYaml as KpisFile;
const tilesFile = tilesYaml as TilesFile;
const layoutFile = layoutYaml as LayoutFile;
const filtersFile = filtersYaml as FiltersFile;
const pagesFile = pagesYaml as PagesFile;
const sourcesFile = sourcesYaml as SourcesFile;
const rewindsFile = rewindsYaml as RewindsFile;

export const massifs: Massif[] = enabledMassifs(massifsFile);
/** Continents, in file order (the level between the world and the massifs). */
export const continents: Continent[] = massifsFile.continents;
export const kpis: Kpi[] = kpisFile.kpis;
export const tiles: Tile[] = tilesFile.tiles;
export const layout: LayoutFile = layoutFile;
/** Every configured filter, shown or not (a Rewind's colours come from its filter). */
export const allFilters: Filter[] = filtersFile.filters;
export const filters: Filter[] = enabledFilters(filtersFile);
export const pages: Page[] = pagesFile.pages;
export const menu: MenuLinks = pagesFile.menu;
export const menuLinks: Page[] = menuPages(pagesFile);
/** The docs (config/pages.yaml `docs`): pages swiped one by one, opened like a page. */
export const docs: Doc[] = pagesFile.docs ?? [];
/** The docs of the Menu's Docs section, in menu order. */
export const menuDocs: Doc[] = (pagesFile.menu.docs ?? []).flatMap((id) => docs.find((d) => d.id === id) ?? []);
/** The doc offered once on the first visit, if any. */
export const firstVisitDoc: Doc | undefined = docs.find((d) => d.first_visit);
export const sources: Source[] = sourcesFile.sources;
export const attributions: Attribution[] = sourceAttributions(sourcesFile.sources);
export const rewinds: Rewind[] = enabledRewinds(rewindsFile);

/** Generated by `bluebird rewind` and committed; bundled at build time (no fetch). */
const rewindIndex = indexRewinds(
  import.meta.glob('@config/rewind/*/*.json', { eager: true, import: 'default' }) as Record<
    string,
    DiamondRewind
  >,
);

/** Ranked payload of a Rewind for a massif, if it was built. */
export function rewindPayload(rewindId: string, massifId: string): DiamondRewind | undefined {
  return rewindIndex.get(`${rewindId}/${massifId}`);
}

/** The Rewind shown by a level-1 filter (config/rewinds.yaml `filter`), if any. */
export function rewindOfFilter(filterId: string | undefined): Rewind | undefined {
  return rewinds.find((r) => r.filter === filterId);
}

const stationFiles = import.meta.glob('@config/stations/*.yaml', {
  eager: true,
  import: 'default',
}) as Record<string, StationsFile>;

/** Station names by `<massif_id>/<station_id>` (config/stations/<massif_id>.yaml). */
export const stationNames: Map<string, string> = new Map(
  Object.entries(stationFiles).flatMap(([path, file]) => {
    const massifId = path.split('/').at(-1)?.replace(/\.yaml$/, '') ?? '';
    return file.stations.map((s): [string, string] => [`${massifId}/${s.id}`, s.name]);
  }),
);

/** Webcams by `<massif_id>/<station_id>`, for stations that have some. */
export function webcamsOf(files: Record<string, StationsFile>): Map<string, Webcam[]> {
  return new Map(
    Object.entries(files).flatMap(([path, file]) => {
      const massifId = path.split('/').at(-1)?.replace(/\.yaml$/, '') ?? '';
      return file.stations
        .filter((s) => s.enabled !== false && (s.webcams?.length ?? 0) > 0)
        .map((s): [string, Webcam[]] => [`${massifId}/${s.id}`, s.webcams ?? []]);
    }),
  );
}

export const stationWebcams: Map<string, Webcam[]> = webcamsOf(stationFiles);

/** A station of the site with its place in the geography (massif, ski area). */
export interface SiteStation {
  id: string;
  massifId: string;
  /** Country (ISO 3166-1 alpha-2, FR by default): the flag of a resort abroad. */
  country?: string;
  /** Ski area (domaine, `ski_areas` of its stations file), if any. */
  skiArea?: string | null;
  /** Name shown in titles and lists: `short_name`, else the official name. */
  shortName?: string;
  /** Official name. */
  name?: string;
  /** Base and summit elevations, in metres (station page). */
  elevation?: { base: number; summit: number };
  /** Other countries of a cross-border ski area (`countries`), after its own. */
  countries?: string[];
  /** Where the resort is (its stations file), for driving times on the Spot page. */
  position?: { lat: number; lon: number };
}

/** A ski area (domaine) of a massif (config/stations/<massif>.yaml `ski_areas`). */
export interface SiteSkiArea {
  id: string;
  massifId: string;
  name: string;
  /** Name shown in titles and lists: `short_name`, else the name. */
  shortName: string;
}

/** Enabled stations of every stations file, in file order. */
export function siteStationsOf(files: Record<string, StationsFile>): SiteStation[] {
  return Object.entries(files).flatMap(([path, file]) => {
    const massifId = path.split('/').at(-1)?.replace(/\.yaml$/, '') ?? '';
    return file.stations
      .filter((s) => s.enabled !== false)
      .map((s) => ({
        id: s.id,
        massifId,
        country: s.country ?? 'FR',
        skiArea: s.ski_area,
        shortName: s.short_name ?? s.name,
        name: s.name,
        elevation: { base: s.elevation.base, summit: s.elevation.summit },
        countries: s.countries ?? [],
        position: { lat: s.lat, lon: s.lon },
      }));
  });
}

/** Linked ski areas of every stations file. */
export function siteSkiAreasOf(files: Record<string, StationsFile>): SiteSkiArea[] {
  return Object.entries(files).flatMap(([path, file]) => {
    const massifId = path.split('/').at(-1)?.replace(/\.yaml$/, '') ?? '';
    return (file.ski_areas ?? []).map((d) => ({
      id: d.id,
      massifId,
      name: d.name,
      shortName: d.short_name ?? d.name,
    }));
  });
}

export const siteStations: SiteStation[] = siteStationsOf(stationFiles);

/** Country of each station (ISO alpha-2, its `country`; FR by default). */
export function stationCountriesOf(list: SiteStation[]): Map<string, string> {
  return new Map(list.map((s) => [s.id, s.country ?? 'FR']));
}

export const stationCountries: Map<string, string> = stationCountriesOf(siteStations);

/** Every country of a station, its own first, then those of a cross-border area. */
export function stationFlags(station: SiteStation, countries: Map<string, string> = stationCountries): string[] {
  return [...new Set([countries.get(station.id) ?? 'FR', ...(station.countries ?? [])])];
}

/** The `solo` tiles of the station page, in `station` order of config/layout.yaml. */
export function stationTiles(): ResolvedTile[] {
  return resolveLayout('', { ...layout, default: layout.station ?? [], overrides: {} }, tiles, kpis);
}
export const siteSkiAreas: SiteSkiArea[] = siteSkiAreasOf(stationFiles);

/** The ski area `id` of a massif, if there is one. */
export function skiAreaOf(
  massifId: string,
  id: string | null | undefined,
  areas: SiteSkiArea[] = siteSkiAreas,
): SiteSkiArea | undefined {
  return id ? areas.find((a) => a.massifId === massifId && a.id === id) : undefined;
}

/** The enabled stations of a ski area, in file order. */
export function skiAreaStations(area: SiteSkiArea, list: SiteStation[] = siteStations): SiteStation[] {
  return list.filter((s) => s.massifId === area.massifId && s.skiArea === area.id);
}

/**
 * The canonical address of a place of a massif named by its id: a ski area's
 * page, a station of a ski area under it (stations/<massif>/<area>/<station>/),
 * else the station's own page. A route read from an address (lib/routes.ts
 * cannot tell a station from a ski area) goes through it in App.
 */
export function placeRoute(
  massifId: string,
  id: string,
  list: SiteStation[] = siteStations,
  areas: SiteSkiArea[] = siteSkiAreas,
): Route {
  if (skiAreaOf(massifId, id, areas)) return { kind: 'area', massif: massifId, area: id };
  const area = list.find((s) => s.massifId === massifId && s.id === id)?.skiArea;
  return area ? { kind: 'station', massif: massifId, station: id, area } : { kind: 'station', massif: massifId, station: id };
}

/**
 * A ski area read as one place (its page, lib/stationPage.ts): its name, the
 * lowest base and highest summit of its stations, their countries and the
 * position of the first one.
 */
export function areaPlace(area: SiteSkiArea, list: SiteStation[] = siteStations): SiteStation {
  const members = skiAreaStations(area, list);
  const elevations = members.flatMap((s) => (s.elevation ? [s.elevation] : []));
  const countries = [...new Set(members.flatMap((s) => [s.country ?? 'FR', ...(s.countries ?? [])]))];
  return {
    id: area.id,
    massifId: area.massifId,
    country: countries[0] ?? 'FR',
    countries: countries.slice(1),
    skiArea: null,
    shortName: area.shortName,
    name: area.name,
    elevation: elevations.length
      ? {
          base: Math.min(...elevations.map((e) => e.base)),
          summit: Math.max(...elevations.map((e) => e.summit)),
        }
      : undefined,
    position: members[0]?.position,
  };
}

/** The ski area of a station, if it belongs to one. */
export function stationSkiArea(massifId: string, stationId: string): SiteSkiArea | undefined {
  const station = siteStations.find((s) => s.massifId === massifId && s.id === stationId);
  return skiAreaOf(massifId, station?.skiArea);
}

export function tilesForMassif(massifId: string): ResolvedTile[] {
  return resolveLayout(massifId, layout, tiles, kpis);
}
