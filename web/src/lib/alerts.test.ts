import { describe, expect, it } from 'vitest';
import {
  alertGauge,
  alertValue,
  alertQuantity,
  dangersOf,
  familyKpi,
  frontAlert,
  levelOf,
  spotAlerts,
  stationAlerts,
} from './alerts';
import { type Kpi, kpis as siteKpis, layout } from './config';
import type { MassifDaily } from './data';
import type { AlertFamily } from './generated/layout';

const text = (fr: string) => ({ fr, en: fr, es: fr });
const say = { none: text('ok'), warning: text('attention'), danger: text('danger') };
const family = (id: string, kpi: string, warning: number, danger: number): AlertFamily => ({
  id,
  kpi,
  icon: id,
  name: text(id),
  warning,
  danger,
  say,
});
const base = (id: string, display: Kpi['display'], extra: Partial<Kpi> = {}): Kpi =>
  ({ id, aggregator: id, name: text(id), description: text(id), periods: ['day'], display, ...extra }) as Kpi;

const avalanche = base('ava', {
  kind: 'scale',
  driver: 'level',
  steps: [1, 2, 3, 4, 5].map((value) => ({ value, label: text(`${value}`), tone: `danger-${value}` })),
} as Kpi['display']);
const wind = base('wind', { kind: 'value', driver: 'v', range: ['v', 'v'], tolerance: 1 } as Kpi['display'], {
  value: { unit: 'km/h', decimals: 0 },
});
const cold = base('cold', { kind: 'value', driver: 'v', range: ['v', 'v'], tolerance: 1 } as Kpi['display'], {
  value: { unit: '°C', decimals: 0 },
  order: 'asc',
});
const chains = base('chains', {
  kind: 'levels',
  levels: [
    { min: 0.6, label: text('Oui') },
    { min: 0.25, label: text('Possible') },
    { min: 0, label: text('Non') },
  ],
} as Kpi['display']);
const KPIS = [avalanche, wind, cold, chains];
const FAMILIES = [
  family('avalanche', 'ava', 3, 4),
  family('wind', 'wind', 45, 70),
  family('cold', 'cold', -15, -28),
  family('access', 'chains', 0.25, 0.6),
];

type Row = [station: string, value: number, reliability?: 'low' | 'medium' | 'high'];
const day = (skiDay: string, rows: Row[], driver = 'v', probability = false) => ({
  key: `day@${skiDay}`,
  period_id: 'day',
  ski_day: skiDay,
  start: `${skiDay}T07:00:00Z`,
  end: `${skiDay}T16:00:00Z`,
  generated_at: '2026-12-16T05:00:00Z',
  ranking: rows.map(([station_id, v, reliability = 'high']) => ({
    station_id,
    probability: probability ? v : 0.5,
    reliability,
    drivers: probability ? {} : { [driver]: v },
  })),
});
const D = '2026-12-16';
const T = '2026-12-17';
const payload = {
  massif_id: 'pyrenees',
  timezone: 'Europe/Paris',
  forecast_date: D,
  generated_at: '2026-12-16T05:00:00Z',
  stations: { a: { id: 'a', name: 'A' }, b: { id: 'b', name: 'B' }, c: { id: 'c', name: 'C' } },
  sources: [],
  kpis: {
    ava: { periods: [day(D, [['a', 4], ['b', 3], ['c', 2]], 'level'), day(T, [['a', 2], ['b', 2], ['c', 2]], 'level')] },
    // 69.6 shows as 70 km/h: a danger; b's danger is of low reliability.
    wind: { periods: [day(D, [['a', 69.6], ['b', 80, 'low'], ['c', 20]])] },
    cold: { periods: [day(D, [['c', -10], ['a', -16], ['b', -30]])] },
    chains: { periods: [day(D, [['a', 0.1], ['b', 0.3], ['c', 0.7]], 'v', true)] },
  },
} as unknown as MassifDaily;
const MORNING = Date.parse('2026-12-16T08:00:00Z');

describe('levels', () => {
  it('compares the quantity shown with the thresholds, both directions', () => {
    expect(levelOf({ warning: 45, danger: 70 }, 44)).toBe(0);
    expect(levelOf({ warning: 45, danger: 70 }, 45)).toBe(1);
    expect(levelOf({ warning: 45, danger: 70 }, 70)).toBe(2);
    expect(levelOf({ warning: -15, danger: -28 }, -14)).toBe(0);
    expect(levelOf({ warning: -15, danger: -28 }, -15)).toBe(1);
    expect(levelOf({ warning: -15, danger: -28 }, -30)).toBe(2);
    expect(levelOf({ warning: 3, danger: 4 }, Number.NaN)).toBe(0);
  });

  it('rounds a value display as it is shown', () => {
    expect(alertQuantity(wind, { stationId: 'a', value: 69.6, share: 0 })).toBe(70);
    expect(alertQuantity(chains, { stationId: 'a', value: 0.249, share: 0 })).toBe(0.249);
  });
});

describe('the Spot page', () => {
  const summary = spotAlerts(FAMILIES, KPIS, payload, D, MORNING, ['a', 'b', 'c']);
  const byId = Object.fromEntries(summary.map((f) => [f.family.id, f]));

  it('lists the resorts concerned, worst first, and the worst level', () => {
    expect(byId.avalanche?.level).toBe(2);
    expect(byId.avalanche?.rows.map((r) => [r.item.stationId, r.level])).toEqual([
      ['a', 2],
      ['b', 1],
    ]);
    expect(byId.cold?.rows.map((r) => [r.item.stationId, r.level])).toEqual([
      ['b', 2],
      ['a', 1],
    ]);
    expect(byId.access?.rows.map((r) => [r.item.stationId, r.level])).toEqual([
      ['c', 2],
      ['b', 1],
    ]);
  });

  it('turns a danger of low reliability into a warning', () => {
    const rows = byId.wind?.rows.map((r) => [r.item.stationId, r.level, r.lowered]);
    expect(rows).toEqual([
      ['a', 2, false],
      ['b', 1, true],
    ]);
  });

  it('keeps to the resorts within reach and to the chosen day', () => {
    const near = spotAlerts(FAMILIES, KPIS, payload, D, MORNING, ['c']);
    expect(near.map((f) => f.level)).toEqual([0, 0, 0, 2]);
    const tomorrow = spotAlerts(FAMILIES, KPIS, payload, T, MORNING, ['a', 'b', 'c']);
    expect(tomorrow.map((f) => f.level)).toEqual([0, 0, 0, 0]);
  });

  it('gives each card its dangers only', () => {
    expect(dangersOf(summary, 'a').map((f) => f.id)).toEqual(['avalanche', 'wind']);
    expect(dangersOf(summary, 'b').map((f) => f.id)).toEqual(['cold']);
  });
});

describe('a station page', () => {
  it('reads every family for the resort, green included', () => {
    const alerts = stationAlerts(FAMILIES, KPIS, payload, D, MORNING, ['c']);
    expect(alerts.map((a) => a.level)).toEqual([0, 0, 0, 2]);
    expect(alerts[0]?.alert?.quantity).toBe(2);
    expect(alertValue(alerts[0]!.alert!, 'fr')).toBe('2/5');
    expect(alerts[0]?.alert?.via).toBeUndefined();
  });

  it('takes the worst station of a ski area', () => {
    const alerts = stationAlerts(FAMILIES, KPIS, payload, D, MORNING, ['b', 'c']);
    const avalanche = alerts[0]?.alert;
    expect([avalanche?.level, avalanche?.via]).toEqual([1, 'b']);
    expect(alerts[3]?.alert?.via).toBe('c');
  });

  it('counts the stations of a ski area concerned, none for one resort', () => {
    const area = stationAlerts(FAMILIES, KPIS, payload, D, MORNING, ['b', 'c']);
    expect(area.map((a) => a.rows?.map((r) => [r.item.stationId, r.level]))).toEqual([
      [['b', 1]],
      [['b', 1]],
      [['b', 2]],
      [
        ['c', 2],
        ['b', 1],
      ],
    ]);
    const one = stationAlerts(FAMILIES, KPIS, payload, D, MORNING, ['c']);
    expect(one.map((a) => a.rows)).toEqual([undefined, undefined, undefined, undefined]);
  });

  it('has no alert without data', () => {
    const alerts = stationAlerts(FAMILIES, KPIS, payload, T, MORNING, ['a']);
    expect(alerts.map((a) => a.alert === null)).toEqual([false, true, true, true]);
  });
});

describe('the gauge', () => {
  it('places a scale level on its steps, coloured by level', () => {
    const gauge = alertGauge({ family: FAMILIES[0]!, kpi: avalanche, quantity: 4 });
    expect(gauge.kind).toBe('steps');
    expect(gauge.segments.map((s) => s.level)).toEqual([0, 0, 1, 2, 2]);
    expect(gauge.at).toBeCloseTo(0.7);
  });

  it('places a levels display on its levels', () => {
    const gauge = alertGauge({ family: FAMILIES[3]!, kpi: chains, quantity: 0.3 });
    expect(gauge.segments.map((s) => s.level)).toEqual([0, 1, 2]);
    expect(gauge.ticks.map((t) => t.step)).toEqual([0, 0.25, 0.6]);
    expect(gauge.at).toBeCloseTo(0.5);
  });

  it('places a number between its thresholds, either direction', () => {
    const up = alertGauge({ family: FAMILIES[1]!, kpi: wind, quantity: 50 });
    expect(up.kind).toBe('range');
    expect(up.ticks.map((t) => t.value)).toEqual([45, 70]);
    expect(up.segments.reduce((n, s) => n + s.share, 0)).toBeCloseTo(1);
    expect(up.at).toBeCloseTo(50 / 95);
    const down = alertGauge({ family: FAMILIES[2]!, kpi: cold, quantity: -20 });
    expect(down.ticks[0]!.at).toBeLessThan(down.ticks[1]!.at);
    expect(down.at).toBeGreaterThan(down.ticks[0]!.at);
    expect(down.at).toBeLessThan(down.ticks[1]!.at);
  });
});

describe('the configured families', () => {
  it('each reads an enabled live KPI of the site', () => {
    const families = layout.alerts?.families ?? [];
    expect(families.map((f) => f.id)).toEqual(['avalanche', 'wind', 'access', 'visibility', 'cold']);
    for (const f of families) expect(familyKpi(f, siteKpis)?.id).toBe(f.kpi);
  });
});

describe('the capsule of the Spot page', () => {
  const at = (...levels: (0 | 1 | 2)[]) => levels.map((level) => ({ level }));

  it('puts the raised families in front in turn, in config order', () => {
    const levels = at(2, 0, 1, 0, 2);
    expect([0, 1, 2, 3, 4].map((step) => frontAlert(levels, step))).toEqual([0, 2, 4, 0, 2]);
  });

  it('keeps a single raised family in front', () => {
    expect(frontAlert(at(0, 0, 2, 0, 0), 7)).toBe(2);
  });

  it('has nothing in front when no family is raised', () => {
    expect(frontAlert(at(0, 0, 0, 0, 0), 3)).toBe(-1);
  });
});
