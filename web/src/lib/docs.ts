/**
 * The docs of the Menu (config/pages.yaml `docs`), pure and tested.
 *
 * A doc is a run of pages swiped one by one, all drawn on the same model
 * (docs/PageDoc.svelte): a visual, a title, then a short text or numbered
 * steps. Its visuals draw the real tiles of the site with today's data where
 * they can; this module builds what they need:
 *
 *   offersIntro      whether the first-visit prompt shows (pref `intro`)
 *   detectDevice     the visitor's phone and browser, from the user agent
 *   docChoice        the platform and browser a doc opens on (`platforms`)
 *   docPages         the pages of a doc for that choice
 *   docPageTitle     a page's title, with its step number when `numbered`
 *   docPageIndex     the page of a doc named by a search result
 *   rankingDeck      a ranking tile of the payload, as the KPI view draws it
 *   soloTileOf       a station tile of the resort leading its KPI today
 *   kpiLeader        the resort leading a KPI on its first whole day
 *   spotSample       the Spot page from its first starting city: hero, alerts
 */
import type { MassifDaily } from './data';
import { isDayGrain } from './filterLevels';
import { groupSkiAreas, liveView, type LiveView, type RankItem } from './kpiView';
import { spotAlerts, type FamilyAlerts } from './alerts';
import { reachOf, skiDayOf, spotDays, spotHero, type SpotDay, type SpotHeroCard } from './spot';
import { expandTiles, stackTiles } from './periods';
import type { Route } from './routes';
import { soloTiles, type SoloTile } from './stationPage';
import { kpis as allKpis, layout, siteStations, tiles as allTiles, type Doc, type DocBrowser, type DocPage, type DocPlatform, type Kpi, type SiteStation, type Tile } from './config';
import type { RankingPanel } from '../tiles/registry';

/** Value of the pref `intro` once the first-visit prompt was answered (yes or no). */
export const INTRO_DONE = 'done';

/**
 * The first-visit prompt shows while it was never answered, there is a doc to
 * offer, and no page or doc is open (a link to a page goes straight to it).
 */
export function offersIntro(stored: string | null, route: Route, doc: Doc | undefined): boolean {
  return !!doc && stored !== INTRO_DONE && route.kind !== 'page';
}

export type PlatformId = DocPlatform['id'];
export type BrowserId = DocBrowser['id'];

/** A platform and a browser of a doc with `platforms`. */
export interface DocChoice {
  platform: PlatformId;
  browser: BrowserId;
}

/**
 * The visitor's phone and browser, from the user agent, or null on a
 * computer. An iPad says "Macintosh" but has a touch screen. Every iOS
 * browser runs on WebKit and names itself (CriOS, FxiOS, EdgiOS); on
 * Android, Samsung Internet and Edge name themselves, and Chrome is the rest.
 */
export function detectDevice(ua: string, touchPoints = 0): DocChoice | null {
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && touchPoints > 1);
  if (ios) {
    const browser = /CriOS/.test(ua) ? 'chrome' : /FxiOS/.test(ua) ? 'firefox' : /EdgiOS/.test(ua) ? 'edge' : 'safari';
    return { platform: 'ios', browser };
  }
  if (/Android/.test(ua)) {
    const browser = /SamsungBrowser/.test(ua)
      ? 'samsung'
      : /Firefox\//.test(ua)
        ? 'firefox'
        : /EdgA\//.test(ua)
          ? 'edge'
          : 'chrome';
    return { platform: 'android', browser };
  }
  return null;
}

/**
 * The platform and browser a doc with `platforms` shows: the wanted one if
 * the doc has it, else the first browser of the wanted platform, else the
 * first of all. Null for a doc with plain `pages`.
 */
export function docChoice(doc: Doc, wanted: Partial<DocChoice> | null): DocChoice | null {
  const platforms = doc.platforms ?? [];
  const platform = platforms.find((p) => p.id === wanted?.platform) ?? platforms[0];
  const browser = platform?.browsers.find((b) => b.id === wanted?.browser) ?? platform?.browsers[0];
  return platform && browser ? { platform: platform.id, browser: browser.id } : null;
}

/** The pages of a doc: its `pages`, or those of the chosen platform and browser. */
export function docPages(doc: Doc, choice: DocChoice | null): DocPage[] {
  if (doc.pages?.length) return doc.pages;
  const found = docChoice(doc, choice);
  const platform = doc.platforms?.find((p) => p.id === found?.platform);
  return platform?.browsers.find((b) => b.id === found?.browser)?.pages ?? [];
}

/** A page's title; in a `numbered` doc every page but the last starts with its step number. */
export function docPageTitle(doc: Doc, index: number, count: number, title: string): string {
  return doc.numbered && index < count - 1 ? `${index + 1}. ${title}` : title;
}

/** Index of a doc page by id (a search result), else the first page. */
export function docPageIndex(doc: Doc, pageId: string | null | undefined): number {
  return Math.max(0, pageId ? (doc.pages ?? []).findIndex((p) => p.id === pageId) : 0);
}

/** A tile and its KPIs, from their ids. */
function resolve(tileId: string, tiles: readonly Tile[], kpis: readonly Kpi[]): { tile: Tile; kpis: Kpi[] } | null {
  const tile = tiles.find((t) => t.id === tileId);
  if (!tile) return null;
  const own = (tile.kpis ?? []).flatMap((id) => kpis.find((k) => k.id === id && k.enabled !== false) ?? []);
  return own.length ? { tile, kpis: own } : null;
}

export interface RankingDeck {
  tile: Tile;
  kpis: Kpi[];
  panels: RankingPanel[];
  start: number;
}

/**
 * A ranking tile as the KPI view draws it: every period of its KPI not over,
 * opening by the clock on a whole day, each ski area one row; no webcam
 * badge (a doc shows how to read a tile, not the live webcam). Null while the
 * data load or when the tile has nothing to show.
 */
export function rankingDeck(
  tileId: string,
  payload: MassifDaily | null,
  now: number,
  tiles: readonly Tile[] = allTiles,
  kpis: readonly Kpi[] = allKpis,
): RankingDeck | null {
  const resolved = resolve(tileId, tiles, kpis);
  if (!resolved || !payload) return null;
  const all = expandTiles([resolved], payload, now);
  const deck = stackTiles(
    all.filter((i) => isDayGrain(i)),
    all,
    undefined,
    { byClock: true },
  )[0];
  const kpi = resolved.kpis[0];
  if (!deck || !kpi) return null;
  const panels: RankingPanel[] = deck.panels.map((p) => ({
    ...p,
    view: groupSkiAreas(liveView(kpi, payload, p.slot)),
    webcam: null,
  }));
  const shown = panels.filter((p) => p.view.kind === 'live' && p.view.items.length);
  if (!shown.length) return null;
  const key = deck.panels[deck.start]?.key;
  return { tile: deck.tile, kpis: deck.kpis, panels: shown, start: Math.max(0, shown.findIndex((p) => p.key === key)) };
}

/**
 * A station tile (scope `station`) of the resort leading its KPI on the
 * first whole day not over, with that resort; null while the data load.
 */
export function soloTileOf(
  tileId: string,
  payload: MassifDaily | null,
  now: number,
  tiles: readonly Tile[] = allTiles,
  kpis: readonly Kpi[] = allKpis,
  stations: readonly SiteStation[] = siteStations,
): { solo: SoloTile; station: SiteStation } | null {
  const resolved = resolve(tileId, tiles, kpis);
  const kpi = resolved?.kpis[0];
  if (!resolved || !kpi || !payload) return null;
  const day = expandTiles([resolved], payload, now).find((i) => i.slot && isDayGrain(i));
  const ours = stations.filter((s) => s.massifId === payload.massif_id);
  const leader = day?.slot ? liveView(kpi, payload, day.slot).items.find((i) => ours.some((s) => s.id === i.stationId)) : undefined;
  const station = ours.find((s) => s.id === leader?.stationId) ?? ours[0];
  if (!station) return null;
  const solo = soloTiles([resolved], payload, station.id, now)[0];
  return solo?.panels.length ? { solo, station } : null;
}

/**
 * The resort leading a live KPI on its first whole day not over, read from
 * the first ranking tile showing that KPI; null while the data load.
 */
export function kpiLeader(
  kpiId: string,
  payload: MassifDaily | null,
  now: number,
  tiles: readonly Tile[] = allTiles,
  kpis: readonly Kpi[] = allKpis,
): { view: LiveView; item: RankItem } | null {
  const tile = tiles.find((t) => (t.scope ?? 'ranking') === 'ranking' && t.kpis?.includes(kpiId));
  const deck = tile ? rankingDeck(tile.id, payload, now, tiles, kpis) : null;
  const view = deck?.panels[deck.start]?.view;
  const item = view?.kind === 'live' ? view.items[0] : undefined;
  return view?.kind === 'live' && item ? { view, item } : null;
}

/**
 * The Spot page as a first visit sees it: from the first starting city of
 * `spot.origins`, its longest drive by default, on its first day; null while
 * the data load or without a Spot page.
 */
export function spotSample(
  payload: MassifDaily | null,
  now: number,
  kpis: readonly Kpi[] = allKpis,
  stations: readonly SiteStation[] = siteStations,
): { hero: SpotHeroCard | null; alerts: FamilyAlerts[]; day: SpotDay; skiDay: string; far: boolean } | null {
  const spot = layout.spot;
  const origin = spot?.origins[0];
  if (!spot || !origin || !payload) return null;
  const day = spotDays(payload, spot, now)[0];
  if (day === undefined) return null; // day 0 (today) is falsy
  const reach = reachOf(stations, payload.massif_id, { lat: origin.lat, lon: origin.lon }, spot);
  const skiDay = skiDayOf(payload, day, now);
  const ids = reach.within.map((r) => r.station.id);
  return {
    hero: spotHero(spot, kpis, payload, skiDay, now, reach.within),
    alerts: spotAlerts(layout.alerts?.families ?? [], kpis, payload, skiDay, now, ids),
    day,
    skiDay,
    far: reach.far,
  };
}
