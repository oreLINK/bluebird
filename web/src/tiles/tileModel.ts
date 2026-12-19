/**
 * Everything a ranking tile shows for one of its periods, derived from its
 * configuration and a KpiView (lib/kpiView.ts). Shared by every tile format
 * and the expanded tile, for live and season KPIs.
 */
import { type Filter, type Tile, allFilters as configFilters, massifs } from '../lib/config';
import type { Localized } from '../lib/generated/kpis';
import type { KpiView, RankItem } from '../lib/kpiView';
import { type Photo, tilePhoto } from '../lib/photos';
import { splitTop } from '../lib/ranking';
import { type BannerScene, bannerScene, stringOption } from './options';

/** Colour theme of a tile: token overrides on its card (styles/base.css `[data-tile-theme]`). */
export const TILE_THEMES = ['default', 'rewind'] as const;
export type TileTheme = (typeof TILE_THEMES)[number];

export interface TileModel {
  view: KpiView;
  items: RankItem[];
  /** The podium of the tile: the leader, then the second and the third. */
  top: RankItem[];
  scene: BannerScene;
  skyline: number[];
  /** Photo of the leading station (`visual: photo`), else undefined: the illustration. */
  photo: Photo | undefined;
  theme: TileTheme;
  /** Small label on the tile, e.g. the Rewind name for season KPIs. */
  badge: Localized | undefined;
  /** Live only: when the values were computed, if by an earlier refresh than the page's. */
  staleSince: string | null;
  /** i18n key of the message shown when the ranking is empty. */
  emptyMessage: 'tile.noRanking' | 'rewind.noData';
}

/** Stations on the front of a ranking tile: the leader and two more. */
export const PODIUM = 3;

/**
 * Theme of a tile: option `theme` when valid, else the theme of the Rewind's
 * filter for a season KPI (Christmas red for the Rewinds), else default.
 */
export function tileTheme(tile: Pick<Tile, 'options'>, view: KpiView, filters: Filter[]): TileTheme {
  const option = stringOption(tile.options, 'theme', '');
  if ((TILE_THEMES as readonly string[]).includes(option)) return option as TileTheme;
  if (view.kind === 'season') {
    const theme = filters.find((f) => f.id === view.rewind.filter)?.theme;
    if (theme && (TILE_THEMES as readonly string[]).includes(theme)) return theme as TileTheme;
  }
  return 'default';
}

export function tileModel(tile: Tile, view: KpiView, filters: Filter[] = configFilters): TileModel {
  const live = view.kind === 'live';
  return {
    view,
    items: view.items,
    top: splitTop(view.items, PODIUM).top,
    scene: bannerScene(tile),
    skyline: massifs.find((m) => m.id === view.massifId)?.skyline ?? [],
    photo: tilePhoto(tile.visual === 'photo' ? 'leader' : 'none', view.massifId, view.items[0]?.stationId),
    theme: tileTheme(tile, view, filters),
    badge: view.kind === 'season' ? view.rewind.name : undefined,
    staleSince: view.kind === 'live' && view.stale ? view.generatedAt : null,
    emptyMessage: live ? 'tile.noRanking' : 'rewind.noData',
  };
}
