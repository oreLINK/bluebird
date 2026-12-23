/**
 * When the official source of a `certified` KPI was issued (e.g. the
 * Météo-France avalanche bulletin), read from the driver named by
 * `certified_source.issued_driver` (config/kpis.yaml). The expanded tiles
 * (`TileOfficialNote`) and the share image show it: the source's licence
 * (Licence Ouverte) asks for the date of the data reused, and the reader
 * must know which bulletin the level comes from. Pure, tested.
 */
import type { Kpi } from './config';
import { type RankingEntry, todayIn } from './data';
import { formatShortDateInline, formatTime } from './format';
import type { Locale } from './i18n/core';

/**
 * The latest issue time (ISO) among the entries shown: one resort on the
 * solo tile, every ranked station on the expanded ranking (their bulletins
 * may differ by massif). `null` when the KPI is not certified, names no
 * issue driver, or no entry carries a valid date.
 */
export function officialIssue(kpi: Kpi, entries: readonly (RankingEntry | undefined)[]): string | null {
  const driver = kpi.certified ? kpi.certified_source?.issued_driver : undefined;
  if (!driver) return null;
  let latest: string | null = null;
  let latestAt = -Infinity;
  for (const entry of entries) {
    const raw = entry?.drivers[driver];
    if (typeof raw !== 'string') continue;
    const at = Date.parse(raw);
    if (Number.isFinite(at) && at > latestAt) {
      latest = raw;
      latestAt = at;
    }
  }
  return latest;
}

/**
 * The source lines of the share image with the issue stamp on each
 * ("Données : Météo-France · publié le jeu. 14 janv. à 16:00"), so the
 * drawn line (the first that fits, else the last one shrunk) always keeps
 * the date. Unchanged without a stamp.
 */
export function withIssue(lines: readonly string[], stamp: string | null): string[] {
  return stamp ? lines.map((line) => `${line} · ${stamp}`) : [...lines];
}

/** `{ date: 'jeu. 14 janv.', time: '16:00' }` of an issue time (inside a sentence), in the massif's timezone. */
export function issueParts(iso: string, locale: Locale, timeZone: string): { date: string; time: string } {
  const day = todayIn(timeZone, new Date(iso));
  return { date: formatShortDateInline(day, locale), time: formatTime(iso, locale, timeZone) };
}
