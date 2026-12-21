import { describe, expect, it } from 'vitest';
import { type Kpi, stationTiles } from './config';
import type { MassifDaily } from './data';
import { soloPanels } from './stationPage';
import {
  chartDays,
  chartFacts,
  chartOf,
  chartPoints,
  chartRefs,
  chartScale,
  columnPath,
  layoutX,
  localHour,
  profileDays,
  profileScale,
} from './zoomChart';

const name = { fr: 'x', en: 'x', es: 'x' };
const text = (fr: string) => ({ fr, en: fr, es: fr });
const wind: Kpi = {
  id: 'wind',
  aggregator: 'a',
  name,
  description: name,
  periods: ['day', 'morning', 'afternoon'],
  display: {
    kind: 'value',
    driver: 'p50',
    range: ['p10', 'p90'],
    tolerance: 10,
    bands: [
      { max: 29, label: text('faible') },
      { max: 44, label: text('soutenu') },
      { label: text('fort') },
    ],
  },
  value: { unit: 'km/h', decimals: 0 },
  verdict_driver: 'pct',
  verdicts: [{ text: text('v') }],
  visibility: { priority: 1, floor: 45, strong: 70 },
} as Kpi;
const tile = { id: 's', scope: 'station', format: 'solo', kpis: ['wind'], options: { chart: 'columns' } } as never;

const entry = (station_id: string, p50: number) => ({
  station_id,
  probability: 0.5,
  reliability: 'high',
  drivers: { p10: p50 - 5, p50, p90: p50 + 10, pct: 50 },
});
const period = (period_id: string, ski_day: string, start: string, end: string, value: number) => ({
  key: `${period_id}@${ski_day}`,
  period_id,
  ski_day,
  start,
  end,
  generated_at: '2026-12-16T05:00:00Z',
  ranking: [entry('a', value)],
});
const payload = {
  massif_id: 'pyrenees',
  timezone: 'Europe/Paris',
  forecast_date: '2026-12-16',
  generated_at: '2026-12-16T05:00:00Z',
  stations: { a: { id: 'a', name: 'A' } },
  sources: [],
  kpis: {
    wind: {
      kpi_id: 'wind',
      periods: [
        period('day', '2026-12-16', '2026-12-16T05:00:00Z', '2026-12-17T05:00:00Z', 20),
        period('morning', '2026-12-16', '2026-12-16T05:00:00Z', '2026-12-16T11:00:00Z', 10),
        period('afternoon', '2026-12-16', '2026-12-16T13:00:00Z', '2026-12-16T17:00:00Z', 20),
        period('day', '2026-12-17', '2026-12-17T05:00:00Z', '2026-12-18T05:00:00Z', 15),
        period('morning', '2026-12-17', '2026-12-17T05:00:00Z', '2026-12-17T11:00:00Z', 15),
      ],
    },
  },
} as unknown as MassifDaily;
const now = Date.parse('2026-12-16T04:30:00Z');
const panels = soloPanels(tile, wind, payload, 'a', now);

describe('zoom chart', () => {
  it('reads the chart option of a solo tile', () => {
    expect(chartOf(tile)).toEqual({ kind: 'columns' });
    expect(chartOf({ options: {} } as never)).toEqual({ kind: 'list' });
    expect(chartOf({ options: { chart: 'pie' } } as never)).toEqual({ kind: 'list' });
    expect(chartOf({ options: { chart: { kind: 'profile', low: 'l', high: 'h', limit: 'm' } } } as never)).toEqual({
      kind: 'profile',
      low: 'l',
      high: 'h',
      limit: 'm',
    });
  });

  it('every station tile of the site has a chart, but a levels one (no chart suits it)', () => {
    for (const { tile: t, kpis: [kpi] } of stationTiles()) {
      if (kpi?.display?.kind === 'levels') expect(chartOf(t).kind, t.id).toBe('list');
      else expect(chartOf(t).kind, t.id).not.toBe('list');
    }
  });

  it('plots the time slots, with their range, share and local hours', () => {
    const points = chartPoints(panels, wind);
    expect(points.map((p) => p.key)).toEqual(['morning@2026-12-16', 'afternoon@2026-12-16', 'morning@2026-12-17']);
    expect(points[0]).toMatchObject({ index: 1, day: 0, tone: 'morning', value: 10, low: 5, high: 20, share: 0.5 });
    expect(points[1]).toMatchObject({ start: 14, length: 4 });
    expect(points[2]).toMatchObject({ index: 4, day: 1, start: 6, length: 6 });
  });

  it('plots the days when the KPI has no slot', () => {
    const daily = panels.filter((p) => p.time.moment === null);
    expect(chartPoints(daily, wind).map((p) => p.key)).toEqual(['day@2026-12-16', 'day@2026-12-17']);
  });

  it('groups the points by day, each with its whole-day panel', () => {
    const days = chartDays(chartPoints(panels, wind), panels);
    expect(days.map((d) => [d.day, d.index, d.keys.length])).toEqual([
      [0, 0, 2],
      [1, 3, 1],
    ]);
  });

  it('names a threshold after its notable side', () => {
    expect(chartRefs(wind)).toEqual([
      { value: 29, sign: '>', label: text('soutenu') },
      { value: 44, sign: '>', label: text('fort') },
    ]);
    const cold = { ...wind, visibility: { priority: 1, floor: -15, strong: -30 } } as Kpi;
    expect(chartRefs(cold)[0]).toEqual({ value: 29, sign: '≤', label: text('faible') });
    expect(chartRefs({ ...wind, display: { kind: 'percent' } } as Kpi)).toEqual([]);
  });

  it('keeps the next threshold in sight and rounds the axis', () => {
    const points = chartPoints(panels, wind);
    const scale = chartScale(points, chartRefs(wind), true);
    expect(scale.min).toBe(0);
    // Data up to 30 km/h: 29 is inside, 44 is the next threshold beyond.
    expect(scale.max).toBeGreaterThanOrEqual(44);
    expect(scale.refs.map((r) => r.value)).toEqual([29, 44]);
    expect(scale.ticks[0]).toBe(0);
    expect(scale.ticks.at(-1)).toBe(scale.max);
  });

  it('extends a negative axis down to the next notable threshold', () => {
    const cold = {
      ...wind,
      display: {
        ...wind.display,
        bands: [{ max: -28, label: text('élevé') }, { max: -10, label: text('modéré') }, { label: text('faible') }],
      },
      visibility: { priority: 1, floor: -15, strong: -30 },
    } as Kpi;
    const points = [{ value: -12, low: -16, high: -8 }] as never;
    const scale = chartScale(points, chartRefs(cold), false);
    expect(scale.min).toBeLessThanOrEqual(-28);
    expect(scale.max).toBeGreaterThanOrEqual(-8);
    expect(scale.refs.map((r) => r.value)).toEqual([-28, -10]);
  });

  it('gives an empty forecast an axis', () => {
    expect(chartScale([{ value: 0 }] as never, [], true)).toMatchObject({ min: 0, max: 1 });
  });

  it('reads local hours in the massif time zone', () => {
    expect(localHour('2026-12-16T08:30:00Z', 'Europe/Paris')).toBe(9.5);
  });

  it('splits avalanche days at the elevation limit only when the levels differ', () => {
    const step = (value: number) => ({ value, tone: `danger-${value}`, label: text(`n${value}`) });
    const panel = (key: string, drivers: Record<string, number>) =>
      ({
        key,
        time: { day: text('d'), label: text('l') },
        item: { step: step(drivers.level!), entry: { drivers } },
      }) as never;
    const spec = { kind: 'profile' as const, low: 'lo', high: 'hi', limit: 'alt' };
    const days = profileDays(
      [
        panel('a', { level: 3, lo: 2, hi: 3, alt: 2000 }),
        panel('b', { level: 4, lo: 4, hi: 4, alt: 2200 }),
        { key: 'c', item: undefined } as never,
      ],
      spec,
    );
    expect(days.map((d) => [d.key, d.index, d.low, d.high, d.limit])).toEqual([
      ['a', 0, 2, 3, 2000],
      ['b', 1, 4, 4, null],
    ]);
    expect(profileScale(1730, 2415)).toEqual({ min: 1500, max: 2600 });
  });
});

describe('zoom chart geometry', () => {
  it('spaces the points by day and draws columns from the baseline', () => {
    const xs = layoutX([{ day: 0 }, { day: 0 }, { day: 1 }], 30, 6);
    expect(xs[1]! - xs[0]!).toBeCloseTo(((326 - 36 - 18) / 3), 5);
    expect(xs[2]! - xs[1]!).toBeCloseTo((326 - 36 - 18) / 3 + 18, 5);
    expect(columnPath(50, 20, 100, 100)).toBe('');
    expect(columnPath(50, 20, 60, 100)).toMatch(/^M40,100 V64 /);
  });

  it('lists the drivers with a unit beside a ring', () => {
    const kpi = {
      drivers: {
        snow: { label: text('neige'), unit: 'cm' },
        members: { label: text('scénarios') },
        sun: { label: text('soleil'), unit: 'h', decimals: 1 },
      },
    } as unknown as Kpi;
    const panel = { item: { entry: { drivers: { snow: 9, members: 51, sun: 2.5 } } } } as never;
    expect(chartFacts(kpi, panel).map((f) => [f.key, f.value, f.unit, f.decimals])).toEqual([
      ['snow', 9, 'cm', 0],
      ['sun', 2.5, 'h', 1],
    ]);
  });
});
