/**
 * Tile format registry: maps the `format` of a tile in `config/tiles.yaml` to
 * the Svelte component that renders it (the other axes, `scope` and `visual`,
 * are read by the components themselves).
 *
 * Naming convention: a format id in snake_case is rendered by `Tile` + its
 * PascalCase form: `full` → `ranking/TileFull.svelte`, `compact` →
 * `ranking/TileCompact.svelte` (checked by a test). Folders: `ranking/` holds
 * the ranking formats and their parts, `solo/` the station page format,
 * `parts/` what every format shares (the track and its arrows, the
 * expanded window, TileBack, Badge*). The three ranking formats are thin
 * wrappers of `ranking/TileRanking.svelte`.
 *
 * The `solo` format (scope `station`) is not in this registry:
 * solo/TileSolo.svelte is drawn by the station page with its own props
 * (`STATION_FORMATS`).
 *
 * Every format renders any KPI, live or season: it receives its panels (one
 * per period, lib/periods.ts `TileDeck`) with a KpiView each
 * (lib/kpiView.ts) built by App.svelte, and its look comes from TileModel
 * (tileModel.ts), including the colour theme (e.g. Rewind red). A tap on
 * a panel calls `onopen`: App opens the expanded tile
 * (ranking/TileRankingExpanded.svelte).
 *
 * To add a tile format:
 *   1. Create `ranking/TileXyz.svelte` accepting `TileProps` (a new layout of
 *      `TileRanking.svelte`, or a component of its own with the same track).
 *   2. Register it below under the id `xyz`.
 *   3. Map it to a loading placeholder in `skeletonVariant` below.
 *   4. Add `xyz` to `TileFormat` (pipeline config.py), run `bluebird schemas`
 *      and `npm run gen:types`, then use `format: xyz` in `config/tiles.yaml`.
 */
import type { Component } from 'svelte';
import type { Kpi, Tile } from '../lib/config';
import type { KpiView } from '../lib/kpiView';
import type { DeckPanel } from '../lib/periods';
import type { LiveWebcam } from '../lib/webcams';
import TileBanner from './ranking/TileBanner.svelte';
import TileCompact from './ranking/TileCompact.svelte';
import TileFull from './ranking/TileFull.svelte';

/** One period of a ranking tile, ready to draw. */
export interface RankingPanel extends DeckPanel {
  /** The tile's first KPI for that period, with its ranking (live or season). */
  view: KpiView;
  /** Live webcam link of the leading station, when the tile's `webcam` rule holds. */
  webcam: LiveWebcam | null;
}

export interface TileProps {
  tile: Tile;
  kpis: Kpi[];
  /** Its periods still to come (one panel for a Rewind), day by day, the whole day first. */
  panels: RankingPanel[];
  /** Panel shown first: the period the filters or the home feed chose. */
  start?: number;
  /** Open the expanded tile on a panel, growing from this tile's box. */
  onopen: (panel: number, from: DOMRect) => void;
}

export const TILE_COMPONENTS: Record<string, Component<TileProps>> = {
  full: TileFull,
  banner: TileBanner,
  compact: TileCompact,
};

/**
 * Formats of the station page (scope `station`): drawn by PageStation.svelte
 * with their own props (lib/stationPage.ts), never by the ranking grid.
 */
export const STATION_FORMATS = ['solo'] as const;

export function tileComponent(format: string): Component<TileProps> | undefined {
  return TILE_COMPONENTS[format];
}

/** Layout of the placeholder (TileSkeleton) shown while a tile of this type loads. */
export type SkeletonVariant = 'banner' | 'full' | 'compact';

const SKELETON_VARIANTS: Record<string, SkeletonVariant> = {
  full: 'full',
  banner: 'banner',
  compact: 'compact',
};

export function skeletonVariant(format: string): SkeletonVariant {
  return SKELETON_VARIANTS[format] ?? 'compact';
}

/**
 * Grid rows a tile of this format spans on wide screens (App.svelte): `full`
 * and `banner` tiles are as tall as two compact tiles and the gap between them
 * (`--tile-compact-h` in styles/base.css), so two compact tiles stack beside one.
 */
export function tileRows(format: string): 1 | 2 {
  return format === 'banner' || format === 'full' ? 2 : 1;
}
