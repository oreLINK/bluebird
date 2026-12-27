/** Locale-aware formatting helpers (pure, unit-tested). */
import { type Locale, interpolate } from './i18n/core';

export const INTL_LOCALE: Record<Locale, string> = { fr: 'fr-FR', en: 'en-GB', es: 'es-ES' };

export function formatPercent(probability: number, locale: Locale): string {
  return new Intl.NumberFormat(INTL_LOCALE[locale], {
    style: 'percent',
    maximumFractionDigits: 0,
  }).format(probability);
}

/**
 * Decimal "odds" (1 / p), the way betting sites show them. Capped at 99 and
 * shown as "—" for a null probability.
 */
export function formatOdds(probability: number, locale: Locale): string {
  if (probability <= 0) return '—';
  const odds = Math.min(99, 1 / probability);
  return new Intl.NumberFormat(INTL_LOCALE[locale], {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(odds);
}

export function formatNumber(value: number, locale: Locale, decimals = 0): string {
  return new Intl.NumberFormat(INTL_LOCALE[locale], {
    minimumFractionDigits: 0,
    maximumFractionDigits: decimals,
  }).format(value);
}

/** Driver value with its unit, e.g. "12,5 cm". Strings are shown as-is. */
export function formatDriver(
  value: number | string | null | undefined,
  locale: Locale,
  unit?: string | null,
  decimals = 0,
): string | null {
  if (value === null || value === undefined) return null;
  const text = typeof value === 'number' ? formatNumber(value, locale, decimals) : value;
  return unit ? `${text} ${unit}` : text;
}

/** "dimanche 14 décembre" / "Sunday 14 December" for a YYYY-MM-DD date. */
export function formatLongDate(isoDate: string, locale: Locale): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1, 12));
  return new Intl.DateTimeFormat(INTL_LOCALE[locale], {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    timeZone: 'UTC',
  }).format(date);
}

/** Noon UTC of a YYYY-MM-DD date: the same calendar day in every time zone shown. */
function noonOf(isoDate: string): Date {
  const [year, month, day] = isoDate.split('-').map(Number);
  return new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1, 12));
}

/** "samedi 16" / "Saturday 16" / "sábado 16": the `{day}` of a period's `later_label`. */
export function formatWeekday(isoDate: string, locale: Locale): string {
  return new Intl.DateTimeFormat(INTL_LOCALE[locale], { weekday: 'long', day: 'numeric', timeZone: 'UTC' }).format(
    noonOf(isoDate),
  );
}

/** "sam. 16" / "Sat 16" / "sáb 16": the day cell of a later day's time badge (drawn in capitals). */
export function formatBadgeDay(isoDate: string, locale: Locale): string {
  return new Intl.DateTimeFormat(INTL_LOCALE[locale], { weekday: 'short', day: 'numeric', timeZone: 'UTC' }).format(
    noonOf(isoDate),
  );
}

/** "Janvier 2027" / "January 2027" / "Enero de 2027": the heading of the date menu. */
export function formatMonth(isoDate: string, locale: Locale): string {
  const text = new Intl.DateTimeFormat(INTL_LOCALE[locale], { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(
    noonOf(isoDate),
  );
  return text.charAt(0).toLocaleUpperCase(INTL_LOCALE[locale]) + text.slice(1);
}

/** Initials of the weekdays, Monday first ("L M M J V S D"), for the date menu. */
export function weekdayInitials(locale: Locale): string[] {
  const format = new Intl.DateTimeFormat(INTL_LOCALE[locale], { weekday: 'narrow', timeZone: 'UTC' });
  // 2027-01-04 is a Monday.
  return Array.from({ length: 7 }, (_, i) => format.format(new Date(Date.UTC(2027, 0, 4 + i, 12))));
}

/** Whether a YYYY-MM-DD date is a Saturday or a Sunday. */
export function isWeekend(isoDate: string): boolean {
  const day = noonOf(isoDate).getUTCDay();
  return day === 0 || day === 6;
}

/** Day of the week of a YYYY-MM-DD date, Monday = 0 … Sunday = 6. */
export function weekdayIndex(isoDate: string): number {
  return (noonOf(isoDate).getUTCDay() + 6) % 7;
}

/** "Sam. 16 janv." / "Sat 16 Jan" / "Sáb, 16 ene" for a YYYY-MM-DD date (the share image). */
export function formatShortDate(isoDate: string, locale: Locale): string {
  const text = formatShortDateInline(isoDate, locale);
  return text.charAt(0).toLocaleUpperCase(INTL_LOCALE[locale]) + text.slice(1);
}

/** "sam. 16 janv." / "Sat 16 Jan" / "sáb, 16 ene": the same inside a sentence. */
export function formatShortDateInline(isoDate: string, locale: Locale): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1, 12));
  return new Intl.DateTimeFormat(INTL_LOCALE[locale], {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    timeZone: 'UTC',
  }).format(date);
}

/** "1 déc. 2025" / "1 Dec 2025" for a YYYY-MM-DD date. */
export function formatDate(isoDate: string, locale: Locale): string {
  const [year, month, day] = isoDate.split('-').map(Number);
  const date = new Date(Date.UTC(year ?? 1970, (month ?? 1) - 1, day ?? 1, 12));
  return new Intl.DateTimeFormat(INTL_LOCALE[locale], {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(date);
}

/** "2025/2026" for a season from two YYYY-MM-DD dates (one year if both match). */
export function formatSeason(startIso: string, endIso: string): string {
  const start = startIso.slice(0, 4);
  const end = endIso.slice(0, 4);
  return start === end ? start : `${start}/${end}`;
}

/** "06:32" for an ISO datetime, in the given IANA timezone. */
export function formatTime(isoDateTime: string, locale: Locale, timeZone: string): string {
  return new Intl.DateTimeFormat(INTL_LOCALE[locale], {
    hour: '2-digit',
    minute: '2-digit',
    timeZone,
  }).format(new Date(isoDateTime));
}

/** "22:00 → 09:00", with the day when the window spans several days. */
export function formatWindow(
  startIso: string,
  endIso: string,
  locale: Locale,
  timeZone: string,
  /** YYYY-MM-DD of the data: a window on another day shows its weekday (e.g. tomorrow). */
  referenceDay?: string,
): string {
  const start = new Date(startIso);
  const end = new Date(endIso);
  const isoDay = (date: Date) => new Intl.DateTimeFormat('en-CA', { timeZone }).format(date);
  const sameDay = isoDay(start) === isoDay(end);
  const time = (date: Date) => formatTime(date.toISOString(), locale, timeZone);
  const day = new Intl.DateTimeFormat(INTL_LOCALE[locale], { weekday: 'short', timeZone });
  if (sameDay && referenceDay && isoDay(start) !== referenceDay) {
    return `${day.format(start)} ${time(start)} → ${time(end)}`;
  }
  if (sameDay) return `${time(start)} → ${time(end)}`;
  return `${day.format(start)} ${time(start)} → ${day.format(end)} ${time(end)}`;
}

/**
 * Fill the `{param}` placeholders of a KPI method text with its params,
 * numbers formatted for the locale (15.0 → "15", 0.5 → "0,5" in French).
 */
export function formatMethod(
  text: string,
  params: Record<string, unknown> | undefined,
  locale: Locale,
): string {
  const vars: Record<string, string> = {};
  for (const [key, value] of Object.entries(params ?? {})) {
    if (typeof value === 'number') vars[key] = formatNumber(value, locale, 2);
    else if (typeof value === 'string') vars[key] = value;
  }
  return interpolate(text, vars);
}
