/**
 * Periods (config/periods.yaml): one tile per configured tile of live KPIs and
 * period, shown until the period is over. Tiles of season KPIs (Rewinds)
 * are shown once, after them.
 *
 * The payload lists, for each KPI, the periods computed by the last refresh
 * (the time slots of today and tomorrow, the whole days of the 7 days of the
 * horizon, `config/periods.yaml`). The page turns every configured
 * tile into one tile per period: the title stays the tile's ("Chutes de neige") and the
 * period goes on its time badge (`TileTime`: "Dem. | Matin", "Auj.",
 * "Cette nuit"), coloured by the day and by the moment. A period is hidden as soon as it ends, by the visitor's
 * clock: "ce matin" disappears at 12:00 even if the page stays open.
 *
 * Pure helpers, unit-tested; `now` is always passed in (milliseconds).
 */
import periodsYaml from '@config/periods.yaml';
import type { Kpi, ResolvedTile, Tile } from './config';
import type { MassifDaily } from './data';
import type { BadgeDay, Localized, Period, PeriodsFile } from './generated/periods';
import { formatBadgeDay, formatLongDate, formatTime, formatWeekday, isWeekend } from './format';
import { type Locale, localizedFrom, sameInAll } from './i18n/core';

export type { Period };
/** Colour of the moment cell of the time badge (`--tone-<tone>-*` tokens). */
export type TimeTone = NonNullable<Period['tone']>;
/** Colour of the day cell of the time badge (`--when-<tone>` tokens). */
export type DayTone = BadgeDay['tone'];

export const periodsFile = periodsYaml as PeriodsFile;

/** One period of one ski day present in the payload. */
export interface Slot {
  /** Stable id, e.g. `evening@2026-12-14`. */
  key: string;
  periodId: string;
  skiDay: string;
  start: string;
  end: string;
}

/** Icon of each tone on the time badge (components/Icon.svelte). */
export const TONE_ICONS: Record<TimeTone, string> = {
  morning: 'sunrise',
  midday: 'sun-high',
  afternoon: 'sun-low',
  evening: 'sundown',
  night: 'moon',
};

/** What the time badge of a tile instance shows: "Dem. | Matin", "Auj.", "Cette nuit". */
export interface TileTime {
  /** Day cell: `badge_days`, `badge_tonight` or `badge_later` of periods.yaml ("Auj.", "Sam. 16"). */
  day: Localized;
  /** Colour of the day cell. */
  when: DayTone;
  /** Moment cell: the period `badge` ("Matin", "PM"); `null` for a whole day or tonight. */
  moment: Localized | null;
  /** Colour of the moment cell; `null` without a moment. */
  tone: TimeTone | null;
  /** Days after the reference day: 0 = today, 1 = tomorrow, up to the horizon. */
  offset: number;
  /** The period written out ("demain matin"): screen readers, tile back. */
  label: Localized;
}

/** A configured tile expanded for one period (or shown once, for a Rewind). */
export interface TileInstance {
  /** Unique DOM-safe id, e.g. `snowfall_today--evening-2026-12-14`. */
  id: string;
  /** Id of the configured tile (config/tiles.yaml), shared by its periods. */
  tileId: string;
  /** The configured tile with `id` and `title` resolved (the title has no period). */
  tile: Tile;
  kpis: Kpi[];
  /** The period shown; `null` for a tile of season KPIs. */
  slot: Slot | null;
  /** Its time badge; `null` for a tile of season KPIs. */
  time: TileTime | null;
}

/** Whether a tile shows live KPIs (expanded per period) rather than a Rewind. */
export function isLiveTile({ kpis }: Pick<ResolvedTile, 'kpis'>): boolean {
  return (kpis[0]?.kind ?? 'live') === 'live';
}

const DAY_MS = 86_400_000;

/** `YYYY-MM-DD` shifted by `days`. */
export function addDays(isoDate: string, days: number): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  return new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, (d ?? 1) + days)).toISOString().slice(0, 10);
}

/** Whole days from `from` to `to` (both `YYYY-MM-DD`). */
export function daysBetween(from: string, to: string): number {
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);
}

/** The ski day running at `now` in `timeZone`: the local date, or the day before before `dayStart`. */
export function skiDayAt(
  now: number,
  timeZone: string,
  dayStart: string = periodsFile.day_start ?? '06:00',
): string {
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(new Date(now))
      .map((part) => [part.type, part.value]),
  );
  const date = `${parts.year}-${parts.month}-${parts.day}`;
  return `${parts.hour}:${parts.minute}` < dayStart ? addDays(date, -1) : date;
}

/**
 * Ski day the labels are relative to ("ce soir" vs "demain soir"): the
 * payload's, or the visitor's when the payload is older (a refresh is late).
 */
export function referenceDay(data: MassifDaily, now: number): string {
  const current = skiDayAt(now, data.timezone);
  return current > data.forecast_date ? current : data.forecast_date;
}

function periodOrder(periods: Period[]): Map<string, number> {
  return new Map(periods.map((p, index) => [p.id, index]));
}

/** Every period of the payload (any KPI) not over at `now`, by start time. */
export function payloadSlots(
  data: MassifDaily,
  now: number,
  periods: Period[] = periodsFile.periods,
): Slot[] {
  const slots = new Map<string, Slot>();
  for (const kpi of Object.values(data.kpis)) {
    for (const p of kpi.periods) {
      if (Date.parse(p.end) <= now || slots.has(p.key)) continue;
      slots.set(p.key, {
        key: p.key,
        periodId: p.period_id,
        skiDay: p.ski_day,
        start: p.start,
        end: p.end,
      });
    }
  }
  const order = periodOrder(periods);
  return [...slots.values()].sort(
    (a, b) =>
      Date.parse(a.start) - Date.parse(b.start) ||
      (order.get(a.periodId) ?? 99) - (order.get(b.periodId) ?? 99),
  );
}

/**
 * A period written out on day `offset` ("ce soir", "demain matin"): its
 * `labels` on the named days, then its `later_label` with the date
 * ("samedi 16 soir"); `undefined` before today or without a label.
 */
export function periodLabel(period: Period, offset: number, skiDay: string): Localized | undefined {
  if (offset < 0) return undefined;
  const named = period.labels[offset];
  if (named) return named;
  const later = period.later_label;
  return later ? localizedFrom((l) => later[l].replace('{day}', formatWeekday(skiDay, l))) : undefined;
}

/** Label of a slot ("ce soir", "demain matin", "samedi 16"), or `undefined` beyond the labels. */
export function slotLabel(
  slot: Slot,
  refDay: string,
  periods: Period[] = periodsFile.periods,
): Localized | undefined {
  const period = periods.find((p) => p.id === slot.periodId);
  return period ? periodLabel(period, daysBetween(refDay, slot.skiDay), slot.skiDay) : undefined;
}

/** The day cell of the time badge on a ski day, and the day's name (the date menu). */
export interface DayBadge {
  /** "Auj.", "Dem.", then the short date ("Sam. 16"), drawn in capitals. */
  label: Localized;
  when: DayTone;
  /** "Aujourd'hui", "Demain", then the date in words ("samedi 16 janvier"). */
  name: Localized;
  /** Days after the reference day. */
  offset: number;
}

/**
 * The day cell of `skiDay`: `badge_days` on the named days (today,
 * tomorrow), then `badge_later` (the short date, coloured `weekend` on a
 * Saturday or Sunday); `undefined` before today or without a badge.
 */
/**
 * Highest reliability shown `offset` days ahead (`reliability_caps` of
 * periods.yaml; the pipeline applies it, the tile back explains it), or
 * `undefined` without a cap.
 */
export function reliabilityCap(
  offset: number,
  file: Pick<PeriodsFile, 'reliability_caps'> = periodsFile,
): 'low' | 'medium' | 'high' | undefined {
  const caps = (file.reliability_caps ?? []).filter((cap) => cap.from_day <= offset);
  return caps.length ? caps.reduce((a, b) => (b.from_day > a.from_day ? b : a)).max : undefined;
}

export function dayBadge(
  skiDay: string,
  refDay: string,
  file: Pick<PeriodsFile, 'badge_days' | 'badge_later' | 'days'> = periodsFile,
): DayBadge | undefined {
  const offset = daysBetween(refDay, skiDay);
  if (offset < 0) return undefined;
  const named = file.badge_days?.[offset];
  if (named) return { label: named.label, when: named.tone, name: file.days?.[offset] ?? named.label, offset };
  const later = file.badge_later;
  if (!later) return undefined;
  return {
    label: localizedFrom((l) => formatBadgeDay(skiDay, l)),
    when: isWeekend(skiDay) ? later.weekend : later.weekday,
    name: localizedFrom((l) => formatLongDate(skiDay, l)),
    offset,
  };
}

/**
 * Time badge of a slot, or `undefined` beyond the labels of the horizon:
 * a whole-day period (no `badge`) shows the day alone ("Auj.", "Sam. 16"), today's
 * periods of tone `night` show `badge_tonight` alone ("Cette nuit"), the
 * others the day and the moment ("Dem. | Matin").
 */
export function slotTime(
  slot: Slot,
  refDay: string,
  periods: Period[] = periodsFile.periods,
  file: Pick<PeriodsFile, 'badge_days' | 'badge_tonight' | 'badge_later' | 'days'> = periodsFile,
): TileTime | undefined {
  const offset = daysBetween(refDay, slot.skiDay);
  const period = periods.find((p) => p.id === slot.periodId);
  const label = period ? periodLabel(period, offset, slot.skiDay) : undefined;
  if (!period || !label) return undefined;
  if (offset === 0 && period.tone === 'night' && file.badge_tonight) {
    const { tone: when, label: day } = file.badge_tonight;
    return { day, when, moment: null, tone: null, offset, label };
  }
  const badgeDay = dayBadge(slot.skiDay, refDay, file);
  if (!badgeDay) return undefined;
  const moment = period.badge ?? null;
  const tone = moment ? (period.tone ?? null) : null;
  return { day: badgeDay.label, when: badgeDay.when, moment, tone, offset, label };
}

/** When a slot happens, for the tile back (`TileBack`): dates are `YYYY-MM-DD`, times ISO. */
export type SlotDates =
  /** A whole day (no moment): "samedi 16 janvier, toute la journée". */
  | { kind: 'day'; date: string }
  /** A whole night (native window, tone `night`): "nuit du 15 au 16". */
  | { kind: 'night'; date: string; next: string }
  /** Another day-grain period (sunset): its day; hours are in the time window. */
  | { kind: 'date'; date: string }
  /** A time slot: its calendar day and hours ("samedi 16 janvier, 06:00 – 12:00"). */
  | { kind: 'slot'; date: string; start: string; end: string };

/** The dates of a slot in the massif time zone (pure). */
export function slotDates(
  slot: Slot,
  timeZone: string,
  periods: Period[] = periodsFile.periods,
): SlotDates {
  const period = periods.find((p) => p.id === slot.periodId);
  if (period?.native_window) {
    if (!period.badge) return { kind: 'day', date: slot.skiDay };
    if (period.tone === 'night') return { kind: 'night', date: slot.skiDay, next: addDays(slot.skiDay, 1) };
    return { kind: 'date', date: slot.skiDay };
  }
  const date = new Intl.DateTimeFormat('en-CA', { timeZone }).format(new Date(slot.start));
  return { kind: 'slot', date, start: slot.start, end: slot.end };
}

type WhenKey = 'back.whenDay' | 'back.whenNight' | 'back.whenDate' | 'back.whenSlot';

/**
 * The exact date of a slot in words, capitalised: "Samedi 16 janvier, toute
 * la journée.", "Samedi 16 janvier, de 06:00 à 12:00." (the tile back and
 * the expanded solo tile). `t` is the translator (`i18n.t`).
 */
export function slotWhen(
  slot: Slot,
  timeZone: string,
  locale: Locale,
  t: (key: WhenKey, vars: Record<string, string>) => string,
  periods: Period[] = periodsFile.periods,
): string {
  const dates = slotDates(slot, timeZone, periods);
  const date = formatLongDate(dates.date, locale);
  const text =
    dates.kind === 'day'
      ? t('back.whenDay', { date })
      : dates.kind === 'night'
        ? t('back.whenNight', { date, next: formatLongDate(dates.next, locale) })
        : dates.kind === 'date'
          ? t('back.whenDate', { date })
          : t('back.whenSlot', {
              date,
              start: formatTime(dates.start, locale, timeZone),
              end: formatTime(dates.end, locale, timeZone),
            });
  return text.charAt(0).toLocaleUpperCase(locale) + text.slice(1);
}

/** One line of the time badge legend (page "Lire une tuile", block `time_badges`). */
export interface TimeLegendItem {
  time: TileTime;
  /** What the badge means: a day chip ("Aujourd'hui") or a slot chip ("Matin"). */
  name: Localized;
  /** Local hours of a time slot ("06:00", "12:00"); absent for a day. */
  hours?: [string, string];
}

/**
 * Every time badge, built from periods.yaml: the days alone (today, tonight,
 * tomorrow), then today's badge for each moment, with its slot hours.
 */
export function timeLegend(file: PeriodsFile = periodsFile): {
  days: TimeLegendItem[];
  moments: TimeLegendItem[];
} {
  const days: TimeLegendItem[] = [];
  const night = file.periods.find((p) => !p.native_window && p.tone === 'night');
  file.badge_days?.forEach((badgeDay, offset) => {
    const name = file.days?.[offset] ?? badgeDay.label;
    const time = { day: badgeDay.label, when: badgeDay.tone, moment: null, tone: null, offset, label: name };
    days.push({ time, name });
    if (offset === 0 && file.badge_tonight && night) {
      const label = night.labels[0];
      const tonight = { day: file.badge_tonight.label, when: file.badge_tonight.tone, moment: null, tone: null, offset, label };
      days.push({ time: tonight, name: localizedFrom((l) => label[l].charAt(0).toUpperCase() + label[l].slice(1)) });
    }
  });
  const today = file.badge_days?.[0];
  const moments: TimeLegendItem[] = [];
  for (const period of file.periods) {
    if (period.native_window || !period.badge || !period.tone || !today) continue;
    moments.push({
      time: { day: today.label, when: today.tone, moment: period.badge, tone: period.tone, offset: 0, label: period.labels[0] },
      name: period.name ?? period.badge,
      hours: [period.start, period.end],
    });
  }
  return { days, moments };
}

/** Period ids a tile is shown for: its own list, or every period of its KPIs. */
export function tilePeriods(tile: Tile, kpis: Kpi[]): string[] {
  if (tile.periods && tile.periods.length > 0) return tile.periods;
  return [...new Set(kpis.flatMap((kpi) => kpi.periods ?? ['day']))];
}

/** Title shown on a tile: its own, else its first KPI's name (never the period). */
export function tileTitle(tile: Tile, kpis: Kpi[]): Localized {
  return tile.title ?? kpis[0]?.name ?? sameInAll('');
}

/**
 * The title with the period written out ("Chutes de neige demain matin"), where no time
 * badge is drawn: accessible names, the service status page.
 */
export function instanceTitle(tile: Tile, kpis: Kpi[], label: Localized): Localized {
  const title = tileTitle(tile, kpis);
  return localizedFrom((l) => `${title[l]} ${label[l]}`.trim());
}

/**
 * One tile per configured tile of live KPIs and period not over at `now`, in
 * time order, then in layout order; then the tiles of season KPIs, once
 * each, in layout order. A tile whose KPI has no value for a period still
 * appears (it says the data is unavailable) as long as another KPI has it.
 * Without `data` (not loaded yet) only the season tiles are returned.
 */
export function expandTiles(
  resolved: ResolvedTile[],
  data: MassifDaily | null,
  now: number,
  periods: Period[] = periodsFile.periods,
): TileInstance[] {
  const live = resolved.filter(isLiveTile);
  const instances: TileInstance[] = [];
  if (data) {
    const refDay = referenceDay(data, now);
    for (const slot of payloadSlots(data, now, periods)) {
      const time = slotTime(slot, refDay, periods);
      if (!time) continue;
      for (const { tile, kpis } of live) {
        if (!tilePeriods(tile, kpis).includes(slot.periodId)) continue;
        const id = `${tile.id}--${slot.periodId}-${slot.skiDay}`;
        instances.push({
          id,
          tileId: tile.id,
          tile: { ...tile, id, title: tileTitle(tile, kpis) },
          kpis,
          slot,
          time,
        });
      }
    }
  }
  for (const { tile, kpis } of resolved.filter((r) => !isLiveTile(r))) {
    instances.push({ id: tile.id, tileId: tile.id, tile, kpis, slot: null, time: null });
  }
  return instances;
}

/** One period of a ranking tile (TileDeck); no period for a Rewind tile. */
export interface DeckPanel {
  /** Slot key (`evening@2026-12-14`), or the tile id for a Rewind. */
  key: string;
  slot: Slot | null;
  time: TileTime | null;
}

/**
 * A ranking tile of the page: one per configured tile, which swipes
 * through the periods of its KPI still to come, like the solo tiles.
 */
export interface TileDeck {
  /** Id of the configured tile: unique on the page, also its DOM id. */
  id: string;
  /** The configured tile, its title resolved (never the period). */
  tile: Tile;
  kpis: Kpi[];
  /** Its periods not over, day by day, the whole day first; one panel without a period for a Rewind. */
  panels: DeckPanel[];
  /** Panel shown first: the period the filters or the home feed chose. */
  start: number;
}

/**
 * The ranking tiles for the tile instances a page chose (filters, home
 * feed): one tile per configured tile, in the order of its first chosen
 * instance; its panels are every instance of the same tile in `all`
 * (`expandTiles`), day by day, the whole day first, then the time slots by
 * start time. A tile opens on the day of its chosen instance, on the
 * day-grain panel of that day (the whole day, like the solo tiles), so
 * finer periods are a swipe away; with `byClock` (today, no day chosen) on
 * today's whole day, then tonight, then the first whole day left.
 */
export function stackTiles(
  chosen: TileInstance[],
  all: TileInstance[],
  periods: Period[] = periodsFile.periods,
  { byClock = false }: { byClock?: boolean } = {},
): TileDeck[] {
  const dayGrain = new Set(periods.filter((p) => p.native_window).map((p) => p.id));
  const decks = new Map<string, TileDeck>();
  for (const instance of chosen) {
    if (decks.has(instance.tileId)) continue;
    const own = all.filter((i) => i.tileId === instance.tileId && i.slot);
    if (instance.slot && !own.some((i) => i.id === instance.id)) own.push(instance);
    const panels: DeckPanel[] = own
      .flatMap((i) => (i.slot && i.time ? [{ key: i.slot.key, slot: i.slot, time: i.time }] : []))
      .sort(
        (a, b) =>
          a.slot.skiDay.localeCompare(b.slot.skiDay) ||
          Number(!dayGrain.has(a.slot.periodId)) - Number(!dayGrain.has(b.slot.periodId)) ||
          Date.parse(a.slot.start) - Date.parse(b.slot.start),
      );
    if (panels.length === 0) panels.push({ key: instance.tileId, slot: null, time: null });
    const chosen = instance.slot ? panels.findIndex((p) => p.key === instance.slot?.key) : 0;
    const whole = (p: DeckPanel) => dayGrain.has(p.slot?.periodId ?? '');
    // Tonight: today's night slot, its badge the day alone ("Cette nuit").
    const tonight = (p: DeckPanel) => !whole(p) && p.time?.offset === 0 && p.time.moment === null;
    let day: number;
    if (byClock) {
      day = panels.findIndex((p) => whole(p) && p.time?.offset === 0);
      if (day < 0) day = panels.findIndex(tonight);
      if (day < 0) day = panels.findIndex(whole);
    } else day = panels.findIndex((p) => p.slot?.skiDay === instance.slot?.skiDay && whole(p));
    const start = Math.max(0, day >= 0 ? day : chosen);
    decks.set(instance.tileId, {
      id: instance.tileId,
      tile: { ...instance.tile, id: instance.tileId },
      kpis: instance.kpis,
      panels,
      start,
    });
  }
  return [...decks.values()];
}

/** When the next visible period ends (ms), to refresh the page then; `null` if none. */
/** The longest delay `setTimeout` keeps (about 24.8 days): a longer one fires at once. */
export const MAX_TIMER_MS = 2 ** 31 - 1;

/**
 * Delay of the timer that moves the clock at the next period end
 * (`nextBoundary`), a little after it; `null` when there is none. Capped:
 * data dated more than 24.8 days ahead (the demo payload) would otherwise
 * fire the timer at once, again and again, and reshuffle the page.
 */
export function boundaryDelay(next: number | null, now: number): number | null {
  if (next === null) return null;
  return Math.min(MAX_TIMER_MS, Math.max(0, next - now) + 250);
}

export function nextBoundary(data: MassifDaily | null, now: number): number | null {
  if (!data) return null;
  const ends = payloadSlots(data, now).map((slot) => Date.parse(slot.end));
  return ends.length > 0 ? Math.min(...ends) : null;
}
