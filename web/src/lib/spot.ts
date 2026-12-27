/**
 * The Spot page (pure, tested): the site's home, the best resorts within
 * reach of a starting point (config/layout.yaml `spot`).
 *
 * The starting point is a city of `spot.origins` or the device's position
 * (asked on demand, kept in memory only: never stored nor sent). Driving
 * times are estimated from the distance as the crow flies (`driveMinutes`);
 * the resorts within `radius_min` are the candidates of every row, except
 * the "closest" row (`sort: drive`), which ranks them all by time. When no
 * resort is within reach, every resort of the massif is a candidate (`far`).
 *
 * Rows read the whole-day period (`day`) of the chosen day of their KPI,
 * through the same `liveView` as the tiles (values, bands, reliability), so a
 * card shows what the tiles show.
 */
import type { MassifDaily } from './data';
import type { SiteStation } from './config';
import type { Kpi, Localized } from './generated/kpis';
import type { SpotDrive, SpotPage, SpotSection } from './generated/layout';
import { type LiveView, type RankItem, displayOf, groupSkiAreas, liveView } from './kpiView';
import { type Slot, addDays, periodsFile, referenceDay } from './periods';
import { verdictOf } from './stationPage';
import { formatWeekday } from './format';
import type { Locale } from './i18n/core';

export interface LatLon {
  lat: number;
  lon: number;
}

/** A day the pages can show: days after today (0 today, 1 tomorrow… up to the horizon). */
export type SpotDay = number;
/** Every day of the horizon (`horizon_days` of config/periods.yaml): 0 … 6. */
export const SPOT_DAYS: readonly SpotDay[] = Array.from({ length: periodsFile.horizon_days ?? 2 }, (_, i) => i);

const EARTH_KM = 6371;
const rad = (deg: number) => (deg * Math.PI) / 180;

/** Distance as the crow flies, in km (haversine). */
export function distanceKm(a: LatLon, b: LatLon): number {
  const dLat = rad(b.lat - a.lat);
  const dLon = rad(b.lon - a.lon);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Estimated driving time for a distance as the crow flies: fixed part + road length at a mean speed, rounded. */
export function driveMinutes(km: number, drive: SpotDrive): number {
  const minutes = drive.fixed_min + ((km * drive.road_factor) / drive.speed_kmh) * 60;
  return Math.max(drive.round_min, Math.round(minutes / drive.round_min) * drive.round_min);
}

/** Hours and minutes of a driving time ("2 h 20": `{ hours: 2, minutes: 20 }`). */
export function driveParts(total: number): { hours: number; minutes: number } {
  return { hours: Math.floor(total / 60), minutes: total % 60 };
}

/** A resort and its estimated driving time from the starting point. */
export interface Reach {
  station: SiteStation;
  minutes: number;
}

/** The massif of the resort nearest the starting point: the payload the page reads. */
export function nearestMassif(stations: readonly SiteStation[], from: LatLon): string | undefined {
  let best: { id: string; km: number } | undefined;
  for (const s of stations) {
    if (!s.position) continue;
    const km = distanceKm(from, s.position);
    if (!best || km < best.km) best = { id: s.massifId, km };
  }
  return best?.id;
}

/**
 * The resorts of `massifId` with their driving times, nearest first:
 * `within` the radius, `all` of them, and `far` when none is within reach
 * (`within` is then every resort).
 */
export function reachOf(
  stations: readonly SiteStation[],
  massifId: string,
  from: LatLon,
  spot: Pick<SpotPage, 'drive' | 'radius_min'>,
): { within: Reach[]; all: Reach[]; far: boolean } {
  const all = stations
    .filter((s) => s.massifId === massifId && s.position)
    .map((station) => ({ station, minutes: driveMinutes(distanceKm(from, station.position!), spot.drive) }))
    .sort((a, b) => a.minutes - b.minutes);
  const within = all.filter((r) => r.minutes <= spot.radius_min);
  return within.length > 0 ? { within, all, far: false } : { within: all, all, far: true };
}

/** The ski day shown for `day`: the payload's reference day plus `day` days. */
/** The eyebrow of the Spot hero: today, tomorrow, then "Ton spot de samedi 16". */
export function heroEyebrow(
  day: SpotDay,
  skiDay: string,
  locale: Locale,
  t: (key: 'spot.heroToday' | 'spot.heroTomorrow' | 'spot.heroLater', vars?: Record<string, string>) => string,
): string {
  if (day === 0) return t('spot.heroToday');
  if (day === 1) return t('spot.heroTomorrow');
  return t('spot.heroLater', { day: formatWeekday(skiDay, locale) });
}

export function skiDayOf(payload: MassifDaily, day: SpotDay, now: number): string {
  return addDays(referenceDay(payload, now), day);
}

/** The whole-day period of a KPI on a ski day, if published and not over at `now`. */
export function daySlot(payload: MassifDaily, kpiId: string, skiDay: string, now: number): Slot | null {
  const period = payload.kpis[kpiId]?.periods.find(
    (p) => p.period_id === 'day' && p.ski_day === skiDay && Date.parse(p.end) > now,
  );
  return period
    ? { key: period.key, periodId: period.period_id, skiDay: period.ski_day, start: period.start, end: period.end }
    : null;
}

/** Days the page can show: those where the hero's KPI still has its whole day. */
export function spotDays(payload: MassifDaily, spot: SpotPage, now: number): SpotDay[] {
  return SPOT_DAYS.filter((day) => daySlot(payload, spot.hero.kpi, skiDayOf(payload, day, now), now));
}

/** One card of a row: a resort, its value for the row's KPI and its driving time. */
export interface SpotCard {
  stationId: string;
  massifId: string;
  minutes: number;
  /** Rank in the row, from 1. */
  rank: number;
  view: LiveView;
  item: RankItem;
  verdict?: Localized;
}

export interface SpotRow {
  section: SpotSection;
  kpi: Kpi;
  /** Every card of the row, best first (the page shows `per_section` before "See all"). */
  cards: SpotCard[];
}

/** The view of a KPI on a ski day narrowed to the candidates, or null without data. */
function dayView(kpi: Kpi, payload: MassifDaily, skiDay: string, now: number, only: Set<string>): LiveView | null {
  const slot = daySlot(payload, kpi.id, skiDay, now);
  return slot ? liveView(kpi, payload, slot, only) : null;
}

const known = (item: RankItem | undefined): item is RankItem => !!item && Number.isFinite(item.value);

/** The rows of the page, in config order; a row without data or KPI is left out. */
export function spotRows(
  spot: SpotPage,
  kpis: readonly Kpi[],
  payload: MassifDaily,
  skiDay: string,
  now: number,
  reach: { within: Reach[]; all: Reach[] },
): SpotRow[] {
  const rows: SpotRow[] = [];
  for (const section of spot.sections) {
    const kpi = kpis.find((k) => k.id === section.kpi && k.enabled !== false);
    if (!kpi) continue;
    const pool = section.sort === 'drive' ? reach.all : reach.within;
    const minutes = new Map(pool.map((r) => [r.station.id, r.minutes]));
    const view = dayView(kpi, payload, skiDay, now, new Set(minutes.keys()));
    if (!view) continue;
    const byStation = new Map(view.items.map((item) => [item.stationId, item]));
    const ordered =
      section.sort === 'drive'
        ? pool.map((r) => byStation.get(r.station.id)).filter(known)
        : view.items.filter(known);
    const cards = ordered.map((item, index) => ({
      stationId: item.stationId,
      massifId: payload.massif_id,
      minutes: minutes.get(item.stationId) ?? 0,
      rank: index + 1,
      view,
      item,
      verdict: verdictOf(kpi, item),
    }));
    if (cards.length > 0) rows.push({ section, kpi, cards });
  }
  return rows;
}

/** A value explaining the hero's choice (a chip): the resort's value of another KPI. */
/**
 * The cards a row shows and whether it offers "See all": its top
 * (`per_section`), every card once opened. `see_all: false` (config) hides
 * "See all", so a row is its top alone (the site reads the raw YAML: no
 * `see_all` means on).
 */
export function rowCards<T>(
  cards: readonly T[],
  spot: Pick<SpotPage, 'per_section' | 'see_all'>,
  opened: boolean,
): { shown: readonly T[]; seeAll: boolean } {
  const seeAll = spot.see_all !== false && cards.length > spot.per_section;
  return { shown: seeAll && opened ? cards : cards.slice(0, spot.per_section), seeAll };
}

export interface SpotReason {
  kpi: Kpi;
  view: LiveView;
  item: RankItem;
}

export interface SpotHeroCard {
  card: SpotCard;
  kpi: Kpi;
  reasons: SpotReason[];
}

/**
 * "Ton spot du jour": the best value of the hero's KPI within reach once the
 * drive is counted (one point lost per `minutes_per_point` beyond `free_min`;
 * the value shown stays the real one).
 */
export function spotHero(
  spot: SpotPage,
  kpis: readonly Kpi[],
  payload: MassifDaily,
  skiDay: string,
  now: number,
  within: Reach[],
): SpotHeroCard | null {
  const kpi = kpis.find((k) => k.id === spot.hero.kpi && k.enabled !== false);
  if (!kpi || displayOf(kpi).kind !== 'value') return null;
  const minutes = new Map(within.map((r) => [r.station.id, r.minutes]));
  const view = dayView(kpi, payload, skiDay, now, new Set(minutes.keys()));
  if (!view) return null;
  const sign = kpi.order === 'asc' ? -1 : 1;
  const score = (item: RankItem) =>
    sign * item.value - Math.max(0, (minutes.get(item.stationId) ?? 0) - spot.hero.free_min) / spot.hero.minutes_per_point;
  let best: RankItem | undefined;
  for (const item of view.items.filter(known)) {
    if (!best || score(item) > score(best)) best = item;
  }
  if (!best) return null;
  const chosen = best;
  const reasons: SpotReason[] = [];
  for (const id of spot.hero.reasons ?? []) {
    const other = kpis.find((k) => k.id === id && k.enabled !== false);
    const otherView = other ? dayView(other, payload, skiDay, now, new Set([chosen.stationId])) : null;
    const item = otherView?.items.find((i) => i.stationId === chosen.stationId);
    if (other && otherView && known(item)) reasons.push({ kpi: other, view: otherView, item });
  }
  return {
    kpi,
    reasons,
    card: {
      stationId: chosen.stationId,
      massifId: payload.massif_id,
      minutes: minutes.get(chosen.stationId) ?? 0,
      rank: view.items.indexOf(chosen) + 1,
      view,
      item: chosen,
      verdict: verdictOf(kpi, chosen),
    },
  };
}

/**
 * The longest drive chosen (preference `drive`, minutes): one of
 * `radius_options`, else `radius_min`, the default.
 */
export function readSpotRadius(stored: string | null, spot: Pick<SpotPage, 'radius_min' | 'radius_options'>): number {
  const minutes = Number(stored);
  return (spot.radius_options ?? []).includes(minutes) ? minutes : spot.radius_min;
}

/** The stored starting point (preference `spot`): an origin id or `here` (the device's position). */
export function readSpotOrigin(stored: string | null, spot: Pick<SpotPage, 'origins'>): string {
  if (stored === 'here') return 'here';
  return spot.origins.some((o) => o.id === stored) ? stored! : spot.origins[0].id;
}

/** A favourite place (lib/favorites.ts): a station or a ski area of a massif. */
export interface FavoritePlace {
  massifId: string;
  id: string;
  position?: LatLon;
}

/**
 * The row of favourites of the Spot page: every favourite with a value of
 * the hero's KPI (the Millésime) on the day shown, whatever its massif
 * (`payloads`: the payload of each massif read) and its driving time, best
 * first. A ski area reads its value like the rankings (`groupSkiAreas`).
 */
export function spotFavorites(
  spot: SpotPage,
  kpis: readonly Kpi[],
  payloads: Readonly<Record<string, MassifDaily>>,
  day: SpotDay,
  now: number,
  from: LatLon,
  places: readonly FavoritePlace[],
): SpotCard[] {
  const kpi = kpis.find((k) => k.id === spot.hero.kpi && k.enabled !== false);
  if (!kpi) return [];
  const views = new Map<string, LiveView | null>();
  const viewOf = (massifId: string): LiveView | null => {
    if (!views.has(massifId)) {
      const payload = payloads[massifId];
      const slot = payload ? daySlot(payload, kpi.id, skiDayOf(payload, day, now), now) : null;
      views.set(massifId, payload && slot ? groupSkiAreas(liveView(kpi, payload, slot)) : null);
    }
    return views.get(massifId) ?? null;
  };
  const cards: SpotCard[] = [];
  for (const place of places) {
    const view = viewOf(place.massifId);
    const item = view?.items.find((i) => i.stationId === place.id);
    if (!view || !known(item)) continue;
    cards.push({
      stationId: place.id,
      massifId: place.massifId,
      minutes: place.position ? driveMinutes(distanceKm(from, place.position), spot.drive) : 0,
      rank: 0,
      view,
      item,
      verdict: verdictOf(kpi, item),
    });
  }
  const sign = kpi.order === 'asc' ? -1 : 1;
  return cards
    .sort((a, b) => sign * (b.item.value - a.item.value))
    .map((card, index) => ({ ...card, rank: index + 1 }));
}
