/**
 * The date menu (components/PickerDay.svelte), pure: the calendar weeks
 * holding the days of the horizon and its heading. Tested in
 * dayCalendar.test.ts.
 */
import type { Locale } from './i18n/core';
import { INTL_LOCALE, formatMonth, isWeekend, weekdayIndex } from './format';
import { type DayTone, addDays } from './periods';

/** Day colours a day of the date menu can take (DayBadge.when). */
export const DAY_TINTS = ['today', 'tomorrow', 'weekend', 'later'] as const satisfies readonly DayTone[];

/**
 * Fill of the date menu's pill and foot band for a day colour: the exact
 * token of the time badge's day cell (`--when-<tone>`), white text on it.
 */
export function dayTint(when: DayTone): string {
  return `var(--when-${when})`;
}

/** One day of the calendar grid. */
export interface CalendarCell {
  /** YYYY-MM-DD. */
  iso: string;
  /** Day of the month. */
  date: number;
  /** Days after the reference day, or `null` outside the horizon (drawn, disabled). */
  offset: number | null;
  weekend: boolean;
}

/** Weeks always drawn, so the menu keeps its height whatever the weekday. */
export const CALENDAR_WEEKS = 2;

/**
 * Whole weeks, Monday first, from the week of `refDay` to the week of its
 * last day (`days` days from `refDay`), at least `CALENDAR_WEEKS`.
 */
export function calendarCells(refDay: string, days: number): CalendarCell[] {
  const lead = weekdayIndex(refDay);
  const weeks = Math.max(CALENDAR_WEEKS, Math.ceil((lead + days) / 7));
  const first = addDays(refDay, -lead);
  return Array.from({ length: weeks * 7 }, (_, i) => {
    const iso = addDays(first, i);
    const offset = i - lead;
    return {
      iso,
      date: Number(iso.slice(8, 10)),
      offset: offset >= 0 && offset < days ? offset : null,
      weekend: isWeekend(iso),
    };
  });
}

function monthOf(iso: string, locale: Locale, withYear: boolean): string {
  return new Intl.DateTimeFormat(INTL_LOCALE[locale], {
    month: 'long',
    ...(withYear ? { year: 'numeric' } : {}),
    timeZone: 'UTC',
  }).format(new Date(`${iso}T12:00:00Z`));
}

const capitalised = (text: string, locale: Locale) =>
  text.charAt(0).toLocaleUpperCase(INTL_LOCALE[locale]) + text.slice(1);

/**
 * Heading of the menu over the days of the horizon: "Janvier 2027", across
 * two months "Janvier – février 2027", across two years
 * "Décembre 2026 – janvier 2027".
 */
export function calendarTitle(refDay: string, days: number, locale: Locale): string {
  const last = addDays(refDay, Math.max(0, days - 1));
  if (last.slice(0, 7) === refDay.slice(0, 7)) return formatMonth(refDay, locale);
  const sameYear = last.slice(0, 4) === refDay.slice(0, 4);
  const start = sameYear ? capitalised(monthOf(refDay, locale, false), locale) : formatMonth(refDay, locale);
  return `${start} – ${monthOf(last, locale, true)}`;
}

/**
 * The day an arrow key moves to from `offset` among `available` (sorted):
 * ±1 day sideways, ±7 up and down, to the nearest available day that way;
 * `offset` itself when there is none.
 */
export function calendarStep(offset: number, key: string, available: readonly number[]): number {
  const step = ({ ArrowRight: 1, ArrowLeft: -1, ArrowDown: 7, ArrowUp: -7 } as Record<string, number>)[key];
  if (!step) return offset;
  if (key === 'ArrowUp' || key === 'ArrowDown') {
    const target = offset + step;
    if (available.includes(target)) return target;
    const ahead = step > 0 ? available.filter((d) => d > offset) : available.filter((d) => d < offset);
    return ahead.length ? (step > 0 ? ahead[ahead.length - 1]! : ahead[0]!) : offset;
  }
  const ahead = step > 0 ? available.filter((d) => d > offset) : available.filter((d) => d < offset).reverse();
  return ahead[0] ?? offset;
}
