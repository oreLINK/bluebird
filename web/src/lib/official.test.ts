import { describe, expect, it } from 'vitest';
import { type Kpi, kpis } from './config';
import type { RankingEntry } from './data';
import { issueParts, officialIssue, withIssue } from './official';

const avalanche = kpis.find((kpi) => kpi.id === 'avalanche_risk') as Kpi;
const snowfall = kpis.find((kpi) => kpi.id === 'snowfall_chance') as Kpi;

/** A ranking entry carrying only the drivers read here. */
function entry(drivers: Record<string, string | number | null>): RankingEntry {
  return { drivers } as unknown as RankingEntry;
}

describe('officialIssue', () => {
  it('reads the bulletin date of the avalanche danger', () => {
    expect(avalanche.certified_source?.issued_driver).toBe('issued_at');
    expect(officialIssue(avalanche, [entry({ issued_at: '2027-01-14T15:00:00+00:00' })])).toBe(
      '2027-01-14T15:00:00+00:00',
    );
  });

  it('keeps the latest bulletin of a ranking and skips missing or broken dates', () => {
    const entries = [
      entry({ issued_at: '2027-01-14T15:00:00+00:00' }),
      undefined,
      entry({ issued_at: 'not a date' }),
      entry({ issued_at: null }),
      entry({ issued_at: '2027-01-14T15:30:00+00:00' }),
      entry({ level: 3 }),
    ];
    expect(officialIssue(avalanche, entries)).toBe('2027-01-14T15:30:00+00:00');
    expect(officialIssue(avalanche, [undefined, entry({ level: 3 })])).toBeNull();
  });

  it('is null for a KPI that is not certified', () => {
    expect(officialIssue(snowfall, [entry({ issued_at: '2027-01-14T15:00:00+00:00' })])).toBeNull();
  });
});

describe('issueParts', () => {
  it('writes the date and time in the massif timezone', () => {
    expect(issueParts('2027-01-14T15:00:00+00:00', 'fr', 'Europe/Paris')).toEqual({
      date: 'jeu. 14 janv.',
      time: '16:00',
    });
    expect(issueParts('2027-01-14T15:00:00+00:00', 'en', 'Europe/Paris')).toEqual({ date: 'Thu 14 Jan', time: '16:00' });
    expect(issueParts('2027-01-14T15:00:00+00:00', 'es', 'Europe/Paris').date).toBe('jue, 14 ene');
  });

  it('takes the local day, not the UTC one', () => {
    // 23:30 UTC on the 14th is 00:30 on the 15th in Paris.
    expect(issueParts('2027-01-14T23:30:00+00:00', 'fr', 'Europe/Paris')).toEqual({
      date: 'ven. 15 janv.',
      time: '00:30',
    });
  });
});

describe('withIssue', () => {
  it('stamps every candidate line, so the drawn one keeps the date', () => {
    expect(withIssue(['Données : A (L)', 'Données : A'], 'publié le jeu. 14 janv. à 16:00')).toEqual([
      'Données : A (L) · publié le jeu. 14 janv. à 16:00',
      'Données : A · publié le jeu. 14 janv. à 16:00',
    ]);
    expect(withIssue(['Données : A'], null)).toEqual(['Données : A']);
  });
});
