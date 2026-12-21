import { describe, expect, it } from 'vitest';
import type { Kpi, Rewind } from './config';
import {
  bandRanges,
  fullName,
  groupSkiAreas,
  stationCount,
  seasonView,
  itemLabel,
  driverNote,
  itemNote,
  kpiSources,
  liveView,
  rewindOfKpi,
  shortName,
  showsPercent,
  viewFor,
} from './kpiView';

const name = { fr: 'x', en: 'x', es: 'x' };
const nbsp = (s: string) => s.replace(/[  ]/g, ' ');
const season: Kpi = {
  id: 'snow',
  aggregator: 'a',
  name,
  description: name,
  kind: 'season',
  value: { unit: 'm', decimals: 2, scale: 0.01 },
};
const liveKpi: Kpi = { id: 'chance', aggregator: 'a', name, description: name };
const rewind = { id: 's', name, start: '2025-12-01', end: '2026-05-01', massifs: ['m'], kpis: ['snow'], filter: 'f' } as Rewind;
const station = (id: string) => ({ id, name: `${id} long`, short_name: id });
const payload = {
  timezone: 'Europe/Paris',
  generated_at: '2026-10-04T10:00:00Z',
  stations: { a: station('a'), b: station('b') },
  sources: [],
  kpis: {
    snow: {
      kpi_id: 'snow',
      aggregator_version: '1',
      unit: 'm',
      ranking: [
        { station_id: 'a', value: 4.43, drivers: {} },
        { station_id: 'b', value: 2.215, drivers: {} },
      ],
    },
  },
} as never;

describe('kpi views', () => {
  it('ranks season values with bars relative to the best one', () => {
    const view = seasonView(season, rewind, 'm', payload);
    expect(view.items.map((i) => [i.stationId, i.share])).toEqual([
      ['a', 1],
      ['b', 0.5],
    ]);
    expect(view.items[0]?.reliability).toBeUndefined();
    expect(nbsp(itemLabel(view, view.items[0]!, 'fr'))).toBe('4,43 m');
  });

  it('scales bars to the KPI maximum when it has one (0-100 % for a percentage)', () => {
    const percent: Kpi = { ...season, value: { unit: '%', decimals: 0, scale: 100, max: 100 } };
    const view = seasonView(percent, rewind, 'm', payload);
    expect(view.items.map((i) => i.share)).toEqual([0.0443, 0.02215]);
  });

  it('shows a language-dependent unit and full bars for the highest value of an ascending ranking', () => {
    const days: Kpi = {
      ...season,
      order: 'asc',
      value: {
        unit: 'd',
        unit_label: { fr: 'jours', en: 'days', es: 'days' },
        unit_label_one: { fr: 'jour', en: 'day', es: 'day' },
        decimals: 0,
      },
    };
    const ascending = {
      ...(payload as object),
      kpis: {
        snow: {
          kpi_id: 'snow',
          aggregator_version: '1',
          unit: 'd',
          ranking: [
            { station_id: 'a', value: 5, drivers: {} },
            { station_id: 'b', value: 20, drivers: {} },
          ],
        },
      },
    } as never;
    const view = seasonView(days, rewind, 'm', ascending);
    expect(view.items.map((i) => i.share)).toEqual([0.25, 1]);
    expect(nbsp(itemLabel(view, view.items[0]!, 'fr'))).toBe('5 jours');
    expect(nbsp(itemLabel(view, view.items[0]!, 'en'))).toBe('5 days');
    const one = { ...view.items[0]!, value: 1 };
    expect(nbsp(itemLabel(view, one, 'fr'))).toBe('1 jour');
    expect(nbsp(itemLabel(view, one, 'en'))).toBe('1 day');
  });

  it('gives an empty season view until the Rewind is built', () => {
    const view = seasonView(season, rewind, 'm', undefined);
    expect(view.items).toEqual([]);
    expect(view.unit).toBe('m');
  });

  it('shows live probabilities as percentages with their reliability', () => {
    const period = {
      key: 'evening@2026-10-04',
      period_id: 'evening',
      ski_day: '2026-10-04',
      start: '2026-10-04T18:00:00+02:00',
      end: '2026-10-05T00:00:00+02:00',
      generated_at: '2026-10-04T04:30:00Z',
      ranking: [{ station_id: 'a', probability: 0.82, reliability: 'high' }],
    };
    const daily = {
      massif_id: 'm',
      forecast_date: '2026-10-04',
      timezone: 'Europe/Paris',
      generated_at: '2026-10-04T10:30:00Z',
      stations: {},
      sources: [],
      kpis: { chance: { periods: [period] } },
    } as never;
    const slot = {
      key: period.key,
      periodId: 'evening',
      skiDay: '2026-10-04',
      start: period.start,
      end: period.end,
    };
    const view = liveView(liveKpi, daily, slot);
    expect(view.items[0]).toMatchObject({ value: 0.82, share: 0.82, reliability: 'high' });
    expect(nbsp(itemLabel(view, view.items[0]!, 'fr'))).toBe('82 %');
    // Computed at 04:30 while the payload is from 10:30: kept from an earlier refresh.
    expect(view.stale).toBe(true);
    expect(view.generatedAt).toBe('2026-10-04T04:30:00Z');
    expect(liveView(liveKpi, daily).items).toEqual([]); // no period: no ranking
  });

  it('finds the Rewind of a KPI and waits for live data only', () => {
    expect(rewindOfKpi('snow', [rewind])).toBe(rewind);
    expect(viewFor(liveKpi, 'm', null, [rewind], () => payload)).toBeNull();
    expect(viewFor(season, 'm', null, [rewind], () => payload)?.kind).toBe('season');
    expect(viewFor(undefined, 'm', null, [rewind], () => payload)).toBeNull();
  });
});

describe('sources on the back', () => {
  const all = [
    { id: 'ensemble', name: 'Open-Meteo', url: 'https://open-meteo.com' },
    { id: 'bra', name: 'Météo-France', url: 'https://meteofrance.com' },
  ];

  it('cites only the sources of the KPI', () => {
    expect(kpiSources(all, ['bra']).map((s) => s.id)).toEqual(['bra']);
  });

  it('cites every source for an older payload without source ids', () => {
    expect(kpiSources(all, undefined)).toEqual(all);
    expect(kpiSources(all, [])).toEqual(all);
  });

  it('reads the source ids of a Rewind KPI', () => {
    const withSources = { ...(payload as object), sources: all, kpis: { snow: { ...(payload as { kpis: { snow: object } }).kpis.snow, source_ids: ['ensemble'] } } } as never;
    const view = seasonView(season, rewind, 'm', withSources);
    expect(view.sources.map((s) => s.id)).toEqual(['ensemble']);
  });
});

describe('live displays', () => {
  const entry = (station: string, probability: number, drivers: Record<string, number | string | null>) => ({
    station_id: station,
    probability,
    reliability: 'medium' as const,
    window_start: '2026-10-04T06:00:00+02:00',
    window_end: '2026-10-04T12:00:00+02:00',
    members: 91,
    drivers,
  });
  const slot = {
    key: 'morning@2026-10-04',
    periodId: 'morning',
    skiDay: '2026-10-04',
    start: '2026-10-04T06:00:00+02:00',
    end: '2026-10-04T12:00:00+02:00',
  };
  const daily = (ranking: ReturnType<typeof entry>[]) =>
    ({
      massif_id: 'm',
      forecast_date: '2026-10-04',
      timezone: 'Europe/Paris',
      generated_at: '2026-10-04T04:30:00Z',
      stations: {},
      sources: [],
      kpis: {
        k: {
          periods: [{ key: slot.key, period_id: 'morning', ski_day: slot.skiDay, start: slot.start, end: slot.end, generated_at: '2026-10-04T04:30:00Z', ranking }],
        },
      },
    }) as never;
  const kpi = (display: Kpi['display'], extra: Partial<Kpi> = {}): Kpi => ({
    id: 'k',
    aggregator: 'a',
    name,
    description: name,
    display,
    ...extra,
  });

  it('shows the median of a value display, with bars relative to the best value', () => {
    const snow = kpi(
      { kind: 'value', driver: 'snow_p50', range: ['snow_p10', 'snow_p90'], tolerance: 3 },
      { value: { unit: 'cm', decimals: 0 } },
    );
    const view = liveView(snow, daily([entry('a', 0.9, { snow_p50: 8 }), entry('b', 0.4, { snow_p50: 2 }), entry('c', 0.1, { snow_p50: null })]), slot);
    expect(view.items.map((i) => [i.stationId, i.share])).toEqual([
      ['a', 1],
      ['b', 0.25],
      ['c', 0],
    ]);
    expect(nbsp(itemLabel(view, view.items[0]!, 'fr'))).toBe('8 cm');
    expect(itemLabel(view, view.items[2]!, 'fr')).toBe('—');
    expect(showsPercent(view)).toBe(false);
  });

  it('names the band of a value, coldest first for an ascending ranking', () => {
    const chill = kpi(
      {
        kind: 'value',
        driver: 'chill_p50',
        range: ['chill_p10', 'chill_p90'],
        tolerance: 6,
        bands: [
          { max: -28, label: { fr: 'risque élevé', en: 'high risk', es: 'high risk' } },
          { max: -10, label: { fr: 'risque modéré', en: 'moderate risk', es: 'moderate risk' } },
          { label: { fr: 'risque faible', en: 'low risk', es: 'low risk' } },
        ],
      },
      { value: { unit: '°C', decimals: 0 }, order: 'asc' },
    );
    const view = liveView(chill, daily([entry('a', 0.8, { chill_p50: -30 }), entry('b', 0.2, { chill_p50: -9.6 })]), slot);
    expect(view.items.map((i) => itemNote(i, 'fr'))).toEqual(['risque élevé', 'risque modéré']);
    expect(view.items[0]!.share).toBe(1);
    expect(view.items[1]!.share).toBeCloseTo(0.32);
    expect(nbsp(itemLabel(view, view.items[0]!, 'en'))).toBe('-30 °C');
  });

  it('gives each value the medal tone of its band', () => {
    const rating = kpi(
      {
        kind: 'value',
        driver: 'rating',
        range: ['rating_low', 'rating_high'],
        tolerance: 1,
        bands: [
          { max: 6.9, tone: 'bronze', label: { fr: 'bon cru', en: 'fine vintage', es: 'crianza' } },
          { max: 8.4, label: { fr: 'premier cru', en: 'premier cru', es: 'reserva' } },
          { tone: 'gold', label: { fr: 'grand cru', en: 'grand cru', es: 'gran reserva' } },
        ],
      },
      { value: { unit: '/10', decimals: 1, max: 10 } },
    );
    const view = liveView(
      rating,
      daily([entry('a', 0.9, { rating: 8.46 }), entry('b', 0.8, { rating: 8.2 }), entry('c', 0.5, { rating: 5 })]),
      slot,
    );
    // 8.46 shows 8.5, a grand cru; a band without a tone has none.
    expect(view.items.map((i) => i.tone)).toEqual(['gold', undefined, 'bronze']);
    expect(itemNote(view.items[0]!, 'es')).toBe('gran reserva');
  });

  it('lists toned bands best first, with their bounds and sentences', () => {
    const rating = kpi(
      {
        kind: 'value',
        driver: 'rating',
        range: ['lo', 'hi'],
        tolerance: 1,
        bands: [
          { max: 4.9, tone: 'wine', label: { fr: 'piquette', en: 'plonk', es: 'peleón' } },
          { max: 8.4, tone: 'silver', label: { fr: 'premier cru', en: 'premier cru', es: 'reserva' } },
          { tone: 'gold', label: { fr: 'grand cru', en: 'grand cru', es: 'gran reserva' } },
        ],
      },
      {
        value: { unit: '/10', decimals: 1, max: 10 },
        verdicts: [
          { max: 4.9, text: { fr: 'Piquette : attendre.', en: 'Plonk: wait.', es: 'Peleón: esperar.' } },
          { text: { fr: 'Grand cru : y aller.', en: 'Grand cru: go.', es: 'Gran reserva: ir.' } },
        ],
      },
    );
    const ranges = bandRanges(rating);
    expect(ranges.map((r) => [r.band.tone, r.low, r.high])).toEqual([
      ['gold', 8.5, 10],
      ['silver', 5, 8.4],
      ['wine', undefined, 4.9],
    ]);
    expect(ranges.map((r) => r.verdict?.en)).toEqual(['Grand cru: go.', undefined, 'Plonk: wait.']);
    // bands without tones (wind chill risk) are not listed
    expect(bandRanges(kpi({ kind: 'value', driver: 'v', bands: [{ label: rating.name }] }))).toEqual([]);
  });

  it('turns probabilities into levels', () => {
    const chains = kpi({
      kind: 'levels',
      levels: [
        { min: 0.6, label: { fr: 'Oui', en: 'Yes', es: 'Yes' } },
        { min: 0.25, label: { fr: 'Possible', en: 'Possible', es: 'Possible' } },
        { min: 0, label: { fr: 'Non', en: 'No', es: 'No' } },
      ],
    });
    const view = liveView(chains, daily([entry('a', 0.7, {}), entry('b', 0.3, {}), entry('c', 0.1, {})]), slot);
    expect(view.items.map((i) => itemLabel(view, i, 'fr'))).toEqual(['Oui', 'Possible', 'Non']);
    expect(view.items[0]!.share).toBe(0.7);
  });

  it('adds the note driver of a percent display', () => {
    const sunset = kpi({ kind: 'percent', note: 'sunset_time' });
    const view = liveView(sunset, daily([entry('a', 0.8, { sunset_time: '17:41' })]), slot);
    expect(nbsp(itemLabel(view, view.items[0]!, 'fr'))).toBe('80 %');
    expect(itemNote(view.items[0]!, 'fr')).toBe('17:41');
    expect(showsPercent(view)).toBe(true);
  });

  it('writes a number note rounded, with its unit and a real minus sign', () => {
    const label = { fr: 'x', en: 'x', es: 'x' };
    const cold = kpi({ kind: 'percent', note: 't' }, { drivers: { t: { label, unit: '°C' } } });
    const notes = (value: number | null) =>
      liveView(cold, daily([entry('a', 0.5, { t: value })]), slot).items[0]!.note;
    expect(notes(-3.4)).toBe('\u22123\u00a0°C');
    expect(notes(5.6)).toBe('+6\u00a0°C');
    expect(notes(-0.2)).toBe('0\u00a0°C');
    expect(notes(null)).toBeUndefined();
    const wind = kpi({ kind: 'percent', note: 'w' }, { drivers: { w: { label, unit: 'km/h' } } });
    const entryOf = entry('a', 0.5, { w: 44.6 });
    expect(driverNote(wind, entryOf)).toBe('45\u00a0km/h');
    // A value display keeps its band as the note, the sentence reads the driver.
    expect(driverNote(kpi({ kind: 'value', driver: 'w', range: ['w', 'w'], tolerance: 1, note: 'w' }, { drivers: wind.drivers }), entryOf)).toBe('45\u00a0km/h');
  });
});

describe('views restricted to a place', () => {
  it('ranks and scales the chosen stations only', () => {
    const entry = (station: string, probability: number) => ({
      station_id: station,
      probability,
      reliability: 'high' as const,
      window_start: '2026-10-04T06:00:00+02:00',
      window_end: '2026-10-04T12:00:00+02:00',
      members: 91,
      drivers: { snow_p50: probability * 10 },
    });
    const slot = { key: 'day@2026-10-04', periodId: 'day', skiDay: '2026-10-04', start: '2026-10-04T06:00:00+02:00', end: '2026-10-04T18:00:00+02:00' };
    const daily = {
      massif_id: 'm',
      forecast_date: '2026-10-04',
      timezone: 'Europe/Paris',
      generated_at: '2026-10-04T04:30:00Z',
      stations: {},
      sources: [],
      kpis: {
        k: { periods: [{ key: slot.key, period_id: 'day', ski_day: slot.skiDay, start: slot.start, end: slot.end, generated_at: '2026-10-04T04:30:00Z', ranking: [entry('a', 0.9), entry('b', 0.6), entry('c', 0.3)] }] },
      },
    } as never;
    const snow: Kpi = {
      id: 'k',
      aggregator: 'a',
      name,
      description: name,
      display: { kind: 'value', driver: 'snow_p50', range: ['snow_p50', 'snow_p50'], tolerance: 3 },
      value: { unit: 'cm', decimals: 0 },
    };
    const view = liveView(snow, daily, slot, new Set(['b', 'c']));
    expect(view.items.map((i) => [i.stationId, i.share])).toEqual([
      ['b', 1],
      ['c', 0.5],
    ]);
    expect(view.ranking.map((e) => e.station_id)).toEqual(['b', 'c']);
    expect(viewFor(liveKpi, 'm', daily, [], () => undefined, slot, new Set(['c']))?.items).toEqual([]);
  });
});

describe('ski areas in a ranking', () => {
  const entry = (station: string, probability: number) => ({
    station_id: station,
    probability,
    reliability: 'high' as const,
    window_start: '2026-10-04T06:00:00+02:00',
    window_end: '2026-10-04T18:00:00+02:00',
    members: 91,
    drivers: {},
  });
  const slot = { key: 'day@2026-10-04', periodId: 'day', skiDay: '2026-10-04', start: '2026-10-04T06:00:00+02:00', end: '2026-10-04T18:00:00+02:00' };
  const daily = {
    massif_id: 'm',
    forecast_date: '2026-10-04',
    timezone: 'Europe/Paris',
    generated_at: '2026-10-04T04:30:00Z',
    stations: { a: station('a'), b: station('b'), c: station('c') },
    sources: [],
    kpis: {
      k: { periods: [{ key: slot.key, period_id: 'day', ski_day: slot.skiDay, start: slot.start, end: slot.end, generated_at: '2026-10-04T04:30:00Z', ranking: [entry('a', 0.9), entry('c', 0.6), entry('b', 0.3)] }] },
    },
  } as never;
  const areas = [{ id: 't', massifId: 'm', name: 'Grand T', shortName: 'T' }];
  const list = [
    { id: 'a', massifId: 'm', skiArea: 't' },
    { id: 'b', massifId: 'm', skiArea: 't' },
    { id: 'c', massifId: 'm' },
  ];
  const kpi = (domain?: 'max' | 'min'): Kpi => ({ id: 'k', aggregator: 'a', name, description: name, domain });

  it('takes the best station of an asset, at its place, its stations folded under it', () => {
    const view = groupSkiAreas(liveView(kpi(), daily, slot), areas, list);
    expect(view.items.map((i) => [i.stationId, i.value, i.area?.via])).toEqual([
      ['t', 0.9, 'a'],
      ['c', 0.6, undefined],
    ]);
    expect(view.items[0]?.area?.members.map((m) => m.stationId)).toEqual(['a', 'b']);
    expect(view.stations.t?.short_name).toBe('T');
    expect(view.stations.t?.name).toBe('Grand T');
    expect(stationCount(view.items)).toBe(3);
  });

  it('takes the lowest value of a nuisance (domain: min)', () => {
    const view = groupSkiAreas(liveView(kpi('min'), daily, slot), areas, list);
    expect(view.items.map((i) => [i.stationId, i.value, i.area?.via])).toEqual([
      ['c', 0.6, undefined],
      ['t', 0.3, 'b'],
    ]);
  });

  it('keeps the stations of an area with one station ranked', () => {
    const view = liveView(kpi(), daily, slot, new Set(['a', 'c']));
    expect(groupSkiAreas(view, areas, list).items.map((i) => i.stationId)).toEqual(['a', 'c']);
  });
});

describe('names in the tiles', () => {
  it('flags a resort abroad, never a French one nor the full name', () => {
    const view = {
      stations: {
        baqueira: { short_name: 'Baqueira', name: 'Baqueira Beret' },
        cauterets: { short_name: 'Cauterets', name: 'Cauterets – Cirque du Lys' },
      },
    } as never;
    const countries = new Map([
      ['baqueira', 'ES'],
      ['cauterets', 'FR'],
    ]);
    expect(shortName(view, 'baqueira', countries)).toBe('🇪🇸 Baqueira');
    expect(shortName(view, 'cauterets', countries)).toBe('Cauterets');
    expect(fullName(view, 'baqueira')).toBe('Baqueira Beret');
  });
});

