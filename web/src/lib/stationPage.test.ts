import { describe, expect, it } from 'vitest';
import { type Kpi, type SiteStation, kpis, stationFlags, stationTiles, tiles } from './config';
import type { MassifDaily } from './data';
import type { RankItem } from './kpiView';
import {
  bandOf,
  breakdownOf,
  dayStep,
  effectStrength,
  favourableScenarios,
  panelRange,
  searchKey,
  soloPanels,
  soloTiles,
  splitsDays,
  verdictOf,
} from './stationPage';

const name = { fr: 'x', en: 'x', es: 'x' };
const text = (fr: string) => ({ fr, en: fr, es: fr });
const snow: Kpi = {
  id: 'snow',
  aggregator: 'a',
  name,
  description: name,
  periods: ['day', 'morning', 'afternoon'],
  display: { kind: 'value', driver: 'cm', range: ['lo', 'hi'], tolerance: 3 },
  value: { unit: 'cm', decimals: 0 },
  verdicts: [
    { max: 0, text: text('rien') },
    { max: 4, text: text('un peu') },
    { text: text('beaucoup') },
  ],
};
const tile = { id: 'station_snow', scope: 'station', format: 'solo', kpis: ['snow'] } as never;

const entry = (station_id: string, cm: number) => ({
  station_id,
  probability: 0.5,
  reliability: 'high',
  drivers: { cm },
});
const period = (period_id: string, ski_day: string, start: string, end: string) => ({
  key: `${period_id}@${ski_day}`,
  period_id,
  ski_day,
  start,
  end,
  generated_at: '2026-12-16T05:00:00Z',
  ranking: [entry('a', 12), entry('b', 3.4)],
});
const payload = {
  massif_id: 'pyrenees',
  timezone: 'Europe/Paris',
  forecast_date: '2026-12-16',
  generated_at: '2026-12-16T05:00:00Z',
  stations: { a: { id: 'a', name: 'A' }, b: { id: 'b', name: 'B' } },
  sources: [],
  kpis: {
    snow: {
      kpi_id: 'snow',
      periods: [
        period('afternoon', '2026-12-16', '2026-12-16T11:00:00Z', '2026-12-16T17:00:00Z'),
        period('day', '2026-12-17', '2026-12-17T05:00:00Z', '2026-12-18T05:00:00Z'),
        period('morning', '2026-12-16', '2026-12-16T05:00:00Z', '2026-12-16T11:00:00Z'),
        period('day', '2026-12-16', '2026-12-16T05:00:00Z', '2026-12-17T05:00:00Z'),
        period('morning', '2026-12-17', '2026-12-17T05:00:00Z', '2026-12-17T11:00:00Z'),
      ],
    },
  },
} as unknown as MassifDaily;

describe('station page', () => {
  it('lists the periods of a solo tile day by day, the whole day first', () => {
    const now = Date.parse('2026-12-16T07:00:00Z');
    const panels = soloPanels(tile, snow, payload, 'b', now);
    expect(panels.map((p) => p.key)).toEqual([
      'day@2026-12-16',
      'morning@2026-12-16',
      'afternoon@2026-12-16',
      'day@2026-12-17',
      'morning@2026-12-17',
    ]);
    expect(panels[0]).toMatchObject({ rank: 2, count: 2, verdict: text('un peu') });
    expect(panels[0]?.time.offset).toBe(0);
    expect(panels[3]?.time.offset).toBe(1);
  });

  it('adds an empty whole day for the days other KPIs cover and the KPI does not', () => {
    const now = Date.parse('2026-12-16T07:00:00Z');
    const later = {
      ...payload,
      kpis: {
        ...payload.kpis,
        other: {
          kpi_id: 'other',
          periods: [period('day', '2026-12-18', '2026-12-18T05:00:00Z', '2026-12-19T05:00:00Z')],
        },
      },
    } as unknown as MassifDaily;
    const panels = soloPanels(tile, snow, later, 'b', now);
    expect(panels.map((p) => [p.key, p.noData])).toEqual([
      ['day@2026-12-16', false],
      ['morning@2026-12-16', false],
      ['afternoon@2026-12-16', false],
      ['day@2026-12-17', false],
      ['morning@2026-12-17', false],
      ['day@2026-12-18', true],
    ]);
    expect(panels[5]?.item).toBeUndefined();
    expect(panels[5]?.time.offset).toBe(2);
  });

  it('shows a ski area the value of its best station, ranked as one place', () => {
    const now = Date.parse('2026-12-16T07:00:00Z');
    const ranking = [entry('la-mongie', 12), entry('cauterets', 6), entry('bareges', 3)];
    const areaPayload = {
      ...payload,
      stations: {
        cauterets: { id: 'cauterets', name: 'Cauterets' },
        bareges: { id: 'bareges', name: 'Barèges' },
        'la-mongie': { id: 'la-mongie', name: 'La Mongie' },
      },
      kpis: { snow: { kpi_id: 'snow', periods: [{ ...period('day', '2026-12-16', '2026-12-16T05:00:00Z', '2026-12-17T05:00:00Z'), ranking }] } },
    } as unknown as MassifDaily;
    const [panel] = soloPanels(tile, snow, areaPayload, 'grand-tourmalet', now);
    expect(panel).toMatchObject({ rank: 1, count: 2, verdict: text('beaucoup') });
    expect(panel?.item?.area?.via).toBe('la-mongie');
    // A station of the area keeps its own rank among the stations.
    expect(soloPanels(tile, snow, areaPayload, 'bareges', now)[0]).toMatchObject({ rank: 3, count: 3 });
  });

  it('jumps from day to day in the head, back to the start of the day first', () => {
    const now = Date.parse('2026-12-16T07:00:00Z');
    // Auj., Auj. matin, Auj. aprèm, Dem., Dem. matin.
    const panels = soloPanels(tile, snow, payload, 'a', now);
    expect(splitsDays(panels)).toBe(true);
    expect([0, 1, 2].map((i) => dayStep(panels, i, 1))).toEqual([3, 3, 3]);
    expect(dayStep(panels, 3, 1)).toBeNull();
    expect(dayStep(panels, 4, 1)).toBeNull();
    // Back: the whole day shown first, then the day before.
    expect(dayStep(panels, 2, -1)).toBe(0);
    expect(dayStep(panels, 4, -1)).toBe(3);
    expect(dayStep(panels, 3, -1)).toBe(0);
    expect(dayStep(panels, 0, -1)).toBeNull();
    expect(dayStep([], 0, 1)).toBeNull();
    // Whole days only: one gesture.
    const dayOnly = { ...(tile as object), periods: ['day'] } as never;
    expect(splitsDays(soloPanels(dayOnly, snow, payload, 'a', now))).toBe(false);
  });

  it('drops the periods that are over and the stations without a value', () => {
    const noon = Date.parse('2026-12-16T11:30:00Z');
    expect(soloPanels(tile, snow, payload, 'a', noon).map((p) => p.key)[1]).toBe('afternoon@2026-12-16');
    const missing = soloPanels(tile, snow, payload, 'zz', noon)[0];
    expect(missing).toMatchObject({ item: undefined, rank: null, verdict: undefined });
  });

  it('keeps only the periods the tile shows', () => {
    const dayOnly = { ...(tile as object), periods: ['day'] } as never;
    const keys = soloPanels(dayOnly, snow, payload, 'a', Date.parse('2026-12-16T07:00:00Z')).map((p) => p.key);
    expect(keys).toEqual(['day@2026-12-16', 'day@2026-12-17']);
  });

  it('picks the verdict of the shown value, or the sentence of the scale step', () => {
    const item = (value: number) => ({ stationId: 'a', value, share: 0 });
    expect(verdictOf(snow, item(0.4))).toEqual(text('rien')); // shown "0 cm"
    expect(verdictOf(snow, item(4.4))).toEqual(text('un peu'));
    expect(verdictOf(snow, item(30))).toEqual(text('beaucoup'));
    expect(verdictOf(snow, item(Number.NaN))).toBeUndefined();
    const scale: Kpi = { ...snow, display: { kind: 'scale', driver: 'level' } };
    const step = { value: 3, tone: 'danger-3' as const, label: text('marqué') };
    // A step without a sentence falls back to its name; with one, the sentence.
    expect(verdictOf(scale, { ...item(3), step })).toEqual(text('marqué'));
    const told = { ...step, verdict: text('un seul skieur suffit') };
    expect(verdictOf(scale, { ...item(3), step: told })).toEqual(text('un seul skieur suffit'));
    const percent: Kpi = { ...snow, display: { kind: 'percent' }, verdicts: [{ max: 0.5, text: text('bof') }, { text: text('oui') }] };
    expect(verdictOf(percent, item(0.82))).toEqual(text('oui'));
    // Shown "50 %": the band of 0.50, not of the raw 0.5049.
    expect(verdictOf(percent, item(0.5049))).toEqual(text('bof'));
    expect(verdictOf(percent, item(0.506))).toEqual(text('oui'));
  });

  it('fills {note} of a verdict with the note driver, a dash without one', () => {
    const sunset: Kpi = {
      ...snow,
      display: { kind: 'percent', note: 'time' },
      verdicts: [{ text: { fr: 'Coucher à {note} !', en: 'Sunset at {note}!', es: 'Puesta a las {note}.' } }],
    };
    const entry = { drivers: { time: '17:49' } } as unknown as RankItem['entry'];
    const item = { stationId: 'a', value: 0.8, share: 0, entry };
    expect(verdictOf(sunset, item)).toEqual({ fr: 'Coucher à 17:49 !', en: 'Sunset at 17:49!', es: 'Puesta a las 17:49.' });
    expect(verdictOf(sunset, { ...item, entry: undefined })?.fr).toBe('Coucher à – !');
    // The config's sentence is never changed in place.
    expect(sunset.verdicts?.[0]?.text.fr).toBe('Coucher à {note} !');
  });

  it('picks the verdict from the verdict driver when the KPI sets one', () => {
    // Sunny hours shown, sentence from the sunny share of the slot: 2 h of a
    // 2-hour slot is full sun.
    const sun: Kpi = {
      ...snow,
      verdict_driver: 'pct',
      verdicts: [{ max: 0, text: text('non') }, { max: 35, text: text('un peu') }, { text: text('grand') }],
    };
    const item = (hours: number, pct?: number): RankItem => ({
      stationId: 'a',
      value: hours,
      share: 0,
      entry: { drivers: pct === undefined ? {} : { pct } } as unknown as RankItem['entry'],
    });
    expect(verdictOf(sun, item(2, 100))).toEqual(text('grand'));
    expect(verdictOf(sun, item(2, 25))).toEqual(text('un peu'));
    expect(bandOf(sun, item(0, 0))).toMatchObject({ index: 0, count: 3 });
    expect(bandOf(sun, item(1, 35.4))).toMatchObject({ index: 1, count: 3 });
    expect(verdictOf(sun, item(3))).toBeUndefined();
  });

  it('gives the band of the value, which sets the strength of the effect', () => {
    const item = (value: number) => ({ stationId: 'a', value, share: 0 });
    expect(bandOf(snow, item(0.4))).toEqual({ index: 0, count: 3 });
    expect(bandOf(snow, item(30))).toEqual({ index: 2, count: 3, at: 2 });
    expect(bandOf(snow, item(Number.NaN))).toBeUndefined();
    const tones = ['danger-1', 'danger-2', 'danger-3', 'danger-4', 'danger-5'] as const;
    const steps = tones.map((tone, i) => ({ value: i + 1, tone, label: text(tone) }));
    const scale: Kpi = { ...snow, display: { kind: 'scale', driver: 'level', steps } };
    expect(bandOf(scale, { ...item(3), step: steps[2] })).toEqual({ index: 2, count: 5 });
    // No snow draws nothing, the last band the strongest scene; the cold grows downwards.
    expect(effectStrength('snow', { index: 0, count: 3 })).toBe(0);
    expect(effectStrength('snow', { index: 1, count: 3 })).toBe(0.5);
    expect(effectStrength('snow', { index: 2, count: 3 })).toBe(1);
    expect(effectStrength('cold', { index: 0, count: 4 })).toBe(1);
    expect(effectStrength('cold', { index: 3, count: 4 })).toBe(0);
    expect(effectStrength('sun', undefined)).toBeNull();
  });

  it('lets the windsock follow the speed shown between the verdict bounds', () => {
    // Bands of the summit wind: up to 29, 44, 69 km/h, then a storm.
    const wind: Kpi = {
      ...snow,
      verdicts: [
        { max: 29, text: text('faible') },
        { max: 44, text: text('soutenu') },
        { max: 69, text: text('fermetures') },
        { text: text('tempête') },
      ],
    };
    const item = (value: number) => ({ stationId: 'a', value, share: 0 });
    const strength = (kmh: number) => effectStrength('wind', bandOf(wind, item(kmh)));
    expect(strength(0)).toBe(0);
    // The value shown (rounded like the tile): 14.6 km/h reads 15.
    expect(strength(14.6)).toBeCloseTo(15 / 29 / 3);
    expect(strength(29)).toBeCloseTo(1 / 3);
    expect(strength(44)).toBeCloseTo(2 / 3);
    expect(strength(56)).toBeCloseTo((2 + 12 / 25) / 3);
    expect(strength(69)).toBe(1);
    expect(strength(110)).toBe(1);
    // Rising with every km/h; other effects stay band by band.
    expect(strength(31)!).toBeGreaterThan(strength(30)!);
    expect(effectStrength('snow', bandOf(wind, item(40)))).toBeCloseTo(1 / 3);
    // The snow stakes sink with the depth shown too.
    expect(effectStrength('stake', bandOf(wind, item(56)))).toBeCloseTo((2 + 12 / 25) / 3);
    expect(effectStrength('summit_stake', bandOf(wind, item(14.6)))).toBeCloseTo(15 / 29 / 3);
    // Bounds below zero (the felt cold) give no position.
    const cold: Kpi = { ...wind, verdicts: [{ max: -15, text: text('a') }, { text: text('b') }] };
    expect(bandOf(cold, item(-20))?.at).toBeUndefined();
  });

  it('builds every solo tile of config/layout.yaml, even before the data arrive', () => {
    const resolved = stationTiles();
    expect(resolved.map((r) => r.tile.id).slice(0, 2)).toEqual(['station_millesime', 'station_bluebird']);
    expect(resolved.every((r) => r.tile.format === 'solo')).toBe(true);
    expect(soloTiles(resolved, null, 'a', 0).every((s) => s.panels.length === 0)).toBe(true);
  });

  it('breaks the Millésime down: five pillars, their total, the cap, the rating', () => {
    const resolved = stationTiles().find((r) => r.tile.id === 'station_millesime')!;
    const kpi = resolved.kpis[0]!;
    const drivers = {
      rating: 70,
      rating_before_cap: 88,
      cap: 'lift_wind',
      cap_value: 70,
      snow_cover_score: 80,
      snow_quality_score: 65,
      sky_score: 90,
      wind_score: 20,
      comfort_score: 70,
    };
    const item = { stationId: 'a', value: 70, share: 0.4, entry: { drivers } } as unknown as RankItem;
    const parts = breakdownOf(resolved.tile, kpi, item)!;
    expect(parts.parts.map((p) => [p.driver, p.value, p.share, p.weight])).toEqual([
      ['snow_cover_score', 80, 0.8, 30],
      ['snow_quality_score', 65, 0.65, 25],
      ['sky_score', 90, 0.9, 20],
      ['wind_score', 20, 0.2, 15],
      ['comfort_score', 70, 0.7, 10],
    ]);
    expect(parts.parts[0]!.label.fr).toBe('Enneigement');
    expect([parts.total, parts.cap?.value, parts.value]).toEqual([88, 70, 70]);
    // 0.3 × 80 + 0.25 × 65 + 0.2 × 90 + 0.15 × 20 + 0.1 × 70, set on the 50–100 scale
    expect(parts.mean).toBeCloseTo(68.25);
    expect(parts.floor).toBe(50);
    expect(parts.cap?.reason?.fr).toBe('Remontées gênées par le vent');
    // no cap when the rating is the one of the pillars; nothing without the option
    const plain = { ...item, value: 88 } as RankItem;
    expect(breakdownOf(resolved.tile, kpi, plain)!.cap).toBeUndefined();
    expect(breakdownOf(resolved.tile, kpi, plain)!.total).toBe(88);
    expect(breakdownOf(stationTiles()[1]!.tile, kpi, item)).toBeNull();
  });

  it('writes a verdict for every value of every KPI on the station page', () => {
    const kpiIds = stationTiles().map((r) => r.kpis[0]!.id);
    for (const id of kpiIds) {
      const kpi = kpis.find((k) => k.id === id)!;
      expect(kpi.verdicts?.length || kpi.display?.kind === 'scale', id).toBeTruthy();
      for (const verdict of kpi.verdicts ?? []) {
        expect(verdict.text.fr && verdict.text.en && verdict.text.es, id).toBeTruthy();
      }
    }
    expect(tiles.filter((t) => t.format === 'solo').every((t) => t.scope === 'station')).toBe(true);
  });
});

describe('expanded solo tile facts', () => {
  const item = (value: number, drivers: Record<string, number>, members = 51) =>
    ({ stationId: 'a', value, share: value, entry: { station_id: 'a', probability: value, reliability: 'high', members, drivers } }) as unknown as RankItem;
  const chance = { ...snow, display: { kind: 'percent' } } as Kpi;
  const scale = { ...snow, display: { kind: 'scale', steps: [] } } as unknown as Kpi;

  it('gives the likely range of a value KPI, lowest first', () => {
    expect(panelRange(snow, item(0.5, { cm: 2, lo: 0, hi: 6 }))).toEqual({ low: 0, high: 6 });
    // The felt cold: p10 is the colder side.
    expect(panelRange(snow, item(0.5, { cm: -12, lo: -18, hi: -9 }))).toEqual({ low: -18, high: -9 });
    expect(panelRange(snow, item(0.5, { cm: 2, lo: 0 }))).toBeNull();
    expect(panelRange(chance, item(0.5, { lo: 0, hi: 6 }))).toBeNull();
    expect(panelRange(snow, undefined)).toBeNull();
  });

  it('counts the scenarios giving the condition, only where the probability is shown', () => {
    expect(favourableScenarios(chance, item(0.41, {}))).toEqual({ count: 21, of: 51 });
    expect(favourableScenarios(chance, item(0.41, {}, 0))).toBeNull();
    expect(favourableScenarios(snow, item(0.41, {}))).toBeNull();
    expect(favourableScenarios(scale, item(3, {}))).toBeNull();
  });
});

describe('station search key and flags', () => {
  it('ignores accents, case and hyphens', () => {
    expect(searchKey('Pégase-Saint  Lary!')).toBe('pegase saint lary');
  });

  it('gives a resort the flag of its country, then those of a cross-border area', () => {
    const countries = new Map([['x', 'AD']]);
    expect(stationFlags({ id: 'x', massifId: 'p', countries: ['ES', 'AD'] }, countries)).toEqual(['AD', 'ES']);
    expect(stationFlags({ id: 'y', massifId: 'p' }, countries)).toEqual(['FR']);
  });
});
