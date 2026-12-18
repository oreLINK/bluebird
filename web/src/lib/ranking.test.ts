import { describe, expect, it } from 'vitest';
import type { RankingEntry } from './data';
import { reliability, sharedWindow, splitTop } from './ranking';

const entry = (station_id: string, probability: number, start = 'S', end = 'E'): RankingEntry => ({
  station_id,
  probability,
  reliability: 'high',
  window_start: start,
  window_end: end,
  members: 91,
  drivers: {},
});

describe('ranking helpers', () => {
  it('returns the window shared by every station, or null', () => {
    expect(sharedWindow([entry('a', 0.5), entry('b', 0.4)])).toEqual({ start: 'S', end: 'E' });
    expect(sharedWindow([entry('a', 0.5), entry('b', 0.4, 'X')])).toBeNull();
    expect(sharedWindow([])).toBeNull();
  });

  it('splits the top entries from the rest', () => {
    const ranking = ['a', 'b', 'c', 'd', 'e'];
    expect(splitTop(ranking, 3)).toEqual({ top: ['a', 'b', 'c'], rest: ['d', 'e'] });
    expect(splitTop(ranking.slice(0, 2), 3)).toEqual({ top: ['a', 'b'], rest: [] });
  });

});

describe('reliability', () => {
  const withLevel = (level: 'low' | 'medium' | 'high', members = 91) => ({
    ...entry('x', 0.5),
    reliability: level,
    members,
  });

  it('averages the station reliabilities into an index and a level', () => {
    const result = reliability([
      withLevel('high'),
      withLevel('high'),
      withLevel('medium', 80),
      withLevel('low'),
    ]);
    expect(result?.score).toBeCloseTo(0.625);
    expect(result?.level).toBe('medium');
    expect(result?.counts).toEqual({ high: 2, medium: 1, low: 1 });
    expect(result?.members).toBe(80);
  });

  it('is high when every station agrees and null without data', () => {
    expect(reliability([withLevel('high')])?.level).toBe('high');
    expect(reliability([])).toBeNull();
  });
});
