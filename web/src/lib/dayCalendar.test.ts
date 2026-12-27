import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CALENDAR_WEEKS, DAY_TINTS, calendarCells, calendarStep, calendarTitle, dayTint } from './dayCalendar';
import { luminance } from './shareImage';

describe('calendarCells', () => {
  it('draws two weeks from the Monday holding the seven days', () => {
    // 2027-01-13 is a Wednesday.
    const cells = calendarCells('2027-01-13', 7);
    expect(cells).toHaveLength(14);
    expect(cells[0]).toMatchObject({ iso: '2027-01-11', date: 11, offset: null, weekend: false });
    expect(cells[2]).toMatchObject({ iso: '2027-01-13', offset: 0 });
    expect(cells[8]).toMatchObject({ iso: '2027-01-19', offset: 6 });
    expect(cells[9]?.offset).toBeNull();
    expect(cells.filter((c) => c.weekend).map((c) => c.date)).toEqual([16, 17, 23, 24]);
  });

  it('keeps two weeks when the days start on a Monday', () => {
    expect(calendarCells('2027-01-11', 7)).toHaveLength(CALENDAR_WEEKS * 7);
  });

  it('adds a week when the days run past two', () => {
    expect(calendarCells('2027-01-17', 10)).toHaveLength(21);
  });
});

describe('calendarTitle', () => {
  it('names one month, two months, or two years', () => {
    expect(calendarTitle('2027-01-13', 7, 'fr')).toBe('Janvier 2027');
    expect(calendarTitle('2027-01-29', 7, 'fr')).toBe('Janvier – février 2027');
    expect(calendarTitle('2027-01-29', 7, 'en')).toBe('January – February 2027');
    expect(calendarTitle('2026-12-28', 7, 'fr')).toBe('Décembre 2026 – janvier 2027');
    expect(calendarTitle('2027-01-29', 7, 'es')).toBe('Enero – febrero de 2027');
  });
});

describe('calendarStep', () => {
  const days = [0, 1, 2, 3, 4, 5, 6];
  it('moves a day sideways and a week up and down, within the days', () => {
    expect(calendarStep(2, 'ArrowRight', days)).toBe(3);
    expect(calendarStep(0, 'ArrowLeft', days)).toBe(0);
    expect(calendarStep(6, 'ArrowRight', days)).toBe(6);
    expect(calendarStep(1, 'ArrowDown', days)).toBe(6); // the last day, no day 8
    expect(calendarStep(5, 'ArrowUp', days)).toBe(0);
    expect(calendarStep(3, 'Enter', days)).toBe(3);
  });

  it('skips the days that cannot be chosen', () => {
    expect(calendarStep(1, 'ArrowLeft', [1, 2, 3])).toBe(1);
    expect(calendarStep(1, 'ArrowRight', [1, 4])).toBe(4);
  });
});

describe('dayTint', () => {
  const tokens = readFileSync(fileURLToPath(new URL('../styles/tokens.css', import.meta.url)), 'utf8');
  const valuesOf = (name: string) => [...tokens.matchAll(new RegExp(`--${name}:\\s*(#[0-9a-f]{6});`, 'gi'))].map((m) => m[1]!);
  const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  const contrast = (a: string, b: string) => {
    const [hi, lo] = [luminance(rgb(a)), luminance(rgb(b))].sort((x, y) => y - x);
    return (hi! + 0.05) / (lo! + 0.05);
  };

  it('fills the pill and the band with the exact day token', () => {
    expect(dayTint('weekend')).toBe('var(--when-weekend)');
  });

  it('keeps the white text readable on every day colour, light and dark', () => {
    const [ink] = valuesOf('when-ink');
    expect(ink).toBe('#ffffff');
    for (const tone of DAY_TINTS) {
      const values = valuesOf(`when-${tone}`);
      // The light block, the dark media query and the forced dark theme.
      expect(values.length, tone).toBeGreaterThanOrEqual(3);
      for (const value of values) expect(contrast(ink!, value), `${tone} ${value}`).toBeGreaterThanOrEqual(4.5);
    }
  });
});
