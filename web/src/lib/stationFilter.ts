/**
 * The filter levels of the station page (unit-tested): the chips of the KPI
 * view (lib/filterLevels.ts) applied to the resort's solo tiles. Level 1 =
 * the filters of config/filters.yaml with at least one solo tile (tagged by
 * its KPI's `filters`), then their `subcategories` (skipped when fewer than
 * two have a solo tile). Nothing chosen: every solo tile. The Mood filter
 * (its own levels, ordered by a score) and the Rewind (season KPIs, no solo
 * tile) are not offered. Time is not a level: the date menu beside the chips
 * chooses the day. The path is kept by App for the visit, never stored, and
 * changed with `nextPath` of lib/filterLevels.ts.
 */
import { type Filter, filterTiles } from './config';
import type { FilterChip } from './filterLevels';
import type { SoloTile } from './stationPage';

export interface StationFilterState {
  /** The path actually applied (unknown items dropped). */
  path: string[];
  chips: FilterChip[];
  /** The solo tiles of the selection, in their page order. */
  solos: SoloTile[];
}

const asResolved = (solo: SoloTile) => ({ tile: solo.tile, kpis: [solo.kpi] });

/** The solo tiles a filter shows. */
const solosOf = (solos: SoloTile[], filter: Filter): SoloTile[] => {
  const kept = new Set(filterTiles(solos.map(asResolved), filter).map((r) => r.tile.id));
  return solos.filter((s) => kept.has(s.tile.id));
};

/** The chips and the solo tiles of a filter path on the station page. */
export function stationFilterState(path: string[], filters: Filter[], solos: SoloTile[]): StationFilterState {
  const offered = filters.filter((f) => !f.moods?.length && solosOf(solos, f).length > 0);
  const topic = offered.find((f) => f.id === path[0]);
  const chip = (f: Filter, pressed: boolean): FilterChip => ({
    key: `1:${f.id}`,
    id: f.id,
    level: 1,
    name: f.name,
    icon: f.icon,
    theme: f.theme,
    pressed,
  });
  if (!topic) return { path: [], chips: offered.map((f) => chip(f, false)), solos };

  let shown = solosOf(solos, topic);
  const chips = [chip(topic, true)];
  const kept = [topic.id];
  if (((topic.levels ?? []) as readonly string[]).includes('subcategory')) {
    const groups = (topic.subcategories ?? []).filter((g) => shown.some((s) => g.kpis.includes(s.kpi.id)));
    if (groups.length >= 2) {
      const chosen = groups.find((g) => g.id === path[1]);
      if (chosen) {
        shown = shown.filter((s) => chosen.kpis.includes(s.kpi.id));
        kept.push(chosen.id);
        chips.push({ key: `2:${chosen.id}`, id: chosen.id, level: 2, name: chosen.name, pressed: true });
      } else {
        chips.push(...groups.map((g) => ({ key: `2:${g.id}`, id: g.id, level: 2, name: g.name, pressed: false })));
      }
    }
  }
  return { path: kept, chips, solos: shown };
}
