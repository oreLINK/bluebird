/**
 * Place levels of the KPI view, like the filter bar (lib/filterLevels.ts), but
 * for places (unit-tested). The places run Monde > Continent > Massif >
 * Domaine > Station; the world is the root and a station is never a level
 * (the rankings list them), so the levels are:
 *   1. continent     `continents` of config/massifs.yaml, skipped below two
 *                    continents with massifs (one today: Europe)
 *   2. massif        config/massifs.yaml (Pyrénées, Alpes du Nord…)
 *   3. ski area      `ski_areas` of config/stations/<massif>.yaml (domaine:
 *                    Grand Tourmalet, Portes du Soleil) with at least two
 *                    stations; choosing it keeps all its stations, whatever
 *                    their country
 * A skipped level takes no place in the path (`[massif, area]` today). The
 * page always shows one massif (its refreshed payload): removing the massif
 * chip lists the massifs again and keeps the last one on the page. Tiles keep
 * ranking stations, restricted to the chosen place (`stationIds`).
 */
import type { Continent, Massif, SiteSkiArea, SiteStation } from './config';
import type { FilterChip } from './filterLevels';
import type { Localized } from './generated/massifs';
import { sameInAll } from './i18n/core';

export interface GeoState {
  /** The path actually applied: `[massif]`, `[massif, ski area]`, the continent first when offered. */
  path: string[];
  chips: FilterChip[];
  /** The massif whose data the page shows. */
  massifId: string;
  /** Stations to rank; `null` for every station of the massif. */
  stationIds: Set<string> | null;
}

/** The site's home country: its resorts carry no flag. */
export const HOME_COUNTRY = 'FR';

/** Flag emoji of an ISO 3166-1 alpha-2 code ('ES' → 🇪🇸); '' for anything else. */
export function flagOf(country: string | null | undefined): string {
  if (!country || !/^[A-Z]{2}$/.test(country)) return '';
  return String.fromCodePoint(...[...country].map((c) => 0x1f1e6 + c.charCodeAt(0) - 65));
}

const chip = (level: number, id: string, name: Localized, pressed: boolean): FilterChip => ({
  key: `${level}:${id}`,
  id,
  level,
  name,
  pressed,
});

/** Continents with at least one massif, in configuration order. */
function shownContinents(continents: Continent[], massifs: Massif[]): Continent[] {
  return continents.filter((c) => massifs.some((m) => m.continent === c.id));
}

/**
 * What the place bar and the rankings show for a place path. `fallback` is
 * the massif kept on the page when no massif is chosen (the last one).
 */
export function geoState(
  path: string[],
  massifs: Massif[],
  stations: SiteStation[],
  skiAreas: SiteSkiArea[],
  fallback: string,
  continents: Continent[] = [],
): GeoState {
  const kept: string[] = [];
  const chips: FilterChip[] = [];
  const keepMassif = (list: Massif[]) =>
    list.some((m) => m.id === fallback) ? fallback : (list[0]?.id ?? massifs[0]?.id ?? '');

  // Level 1: continents, when there are two or more.
  let inContinent = massifs;
  const shown = shownContinents(continents, massifs);
  if (shown.length >= 2) {
    const continent = shown.find((c) => c.id === path[0]);
    if (!continent) {
      chips.push(...shown.map((c) => chip(1, c.id, c.name, false)));
      return { path: [], chips, massifId: keepMassif(massifs), stationIds: null };
    }
    kept.push(continent.id);
    chips.push(chip(1, continent.id, continent.name, true));
    inContinent = massifs.filter((m) => m.continent === continent.id);
  }

  // Level 2: massifs (always offered: the page shows one).
  const massifLevel = kept.length + 1;
  const massif = inContinent.find((m) => m.id === path[kept.length]);
  if (!massif) {
    chips.push(...inContinent.map((m) => chip(massifLevel, m.id, m.name, false)));
    return { path: [...kept], chips, massifId: keepMassif(inContinent), stationIds: null };
  }
  kept.push(massif.id);
  chips.push(chip(massifLevel, massif.id, massif.name, true));
  const done = (stationIds: Set<string> | null): GeoState => ({
    path: kept,
    chips,
    massifId: massif.id,
    stationIds,
  });

  // Level 3: ski areas with at least two stations.
  const ofMassif = stations.filter((s) => s.massifId === massif.id);
  const members = (areaId: string) => ofMassif.filter((s) => s.skiArea === areaId);
  const areas = skiAreas.filter((d) => d.massifId === massif.id && members(d.id).length >= 2);
  if (areas.length === 0) return done(null);
  const area = areas.find((d) => d.id === path[kept.length]);
  const level = kept.length + 1;
  if (!area) {
    chips.push(...areas.map((d) => chip(level, d.id, sameInAll(d.name), false)));
    return done(null);
  }
  kept.push(area.id);
  chips.push(chip(level, area.id, sameInAll(area.name), true));
  return done(new Set(members(area.id).map((s) => s.id)));
}

/** One level of the place view (PickerPlace.svelte): every option, the chosen one marked. */
export interface PlaceLevel {
  /** Position in the path. */
  depth: number;
  kind: 'continent' | 'massif' | 'area';
  /** Stations of the level above (the "every station" row of an area level). */
  total: number;
  options: { id: string; name: Localized; count: number; chosen: boolean }[];
}

/**
 * Every place level of `path` with all its options, not only the chosen
 * ones (geoState hides the siblings of a chosen chip): the continents (when
 * two or more), the massifs, the ski areas of the chosen massif, each with its
 * number of stations. Choosing option `id` of level `depth` gives the path
 * `[...path.slice(0, depth), id]`.
 */
export function placeLevels(
  path: string[],
  massifs: Massif[],
  stations: SiteStation[],
  skiAreas: SiteSkiArea[],
  fallback: string,
  continents: Continent[] = [],
): PlaceLevel[] {
  const state = (p: string[]) => geoState(p, massifs, stations, skiAreas, fallback, continents);
  const inMassif = (id: string) => stations.filter((x) => x.massifId === id).length;
  /** Stations of the place a path names (its last item: a continent, a massif or an area). */
  const count = (p: string[]) => {
    const s = state(p);
    if (s.stationIds) return s.stationIds.size;
    const last = p.at(-1);
    if (massifs.some((m) => m.id === last)) return inMassif(last ?? '');
    return massifs.filter((m) => m.continent === last).reduce((sum, m) => sum + inMassif(m.id), 0);
  };
  const massifDepth = shownContinents(continents, massifs).length >= 2 ? 1 : 0;
  const applied = state(path).path;
  const levels: PlaceLevel[] = [];
  for (let depth = 0; depth <= applied.length; depth++) {
    const prefix = applied.slice(0, depth);
    const chips = state(prefix).chips.filter((c) => !c.pressed && c.level === depth + 1);
    if (chips.length === 0) continue;
    const kind = depth < massifDepth ? 'continent' : depth === massifDepth ? 'massif' : 'area';
    levels.push({
      depth,
      kind,
      total: kind === 'area' ? count(prefix) : 0,
      options: chips.map((c) => ({
        id: c.id,
        name: c.name,
        count: count([...prefix, c.id]),
        chosen: applied[depth] === c.id,
      })),
    });
  }
  return levels;
}

/**
 * The place path stored in the preferences (`pyrenees/grand-tourmalet`), or
 * the former massif preference. Items that name no place any more (the
 * départements of the former zone level) are dropped by geoState.
 */
export function readGeoPath(stored: string | null, legacyMassif: string | null): string[] {
  if (stored) return stored.split('/').filter(Boolean);
  return legacyMassif ? [legacyMassif] : [];
}
