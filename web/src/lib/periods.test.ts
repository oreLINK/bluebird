import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import type { Kpi, ResolvedTile, Tile } from './config';
import type { MassifDaily } from './data';
import type { Localized } from './generated/periods';
import { liveView } from './kpiView';
import {
  MAX_TIMER_MS,
  addDays,
  boundaryDelay,
  dayBadge,
  daysBetween,
  expandTiles,
  instanceTitle,
  nextBoundary,
  payloadSlots,
  periodLabel,
  periodsFile,
  referenceDay,
  reliabilityCap,
  skiDayAt,
  slotLabel,
  slotDates,
  slotWhen,
  slotTime,
  stackTiles,
  timeLegend,
  tileTitle,
  TONE_ICONS,
} from './periods';

const name = { fr: 'Neige', en: 'Snow', es: 'Snow' };
const snowKpi: Kpi = {
  id: 'snow',
  aggregator: 'snow',
  name,
  description: name,
  periods: ['day', 'morning', 'midday', 'afternoon', 'evening', 'night'],
};
const powderKpi: Kpi = {
  id: 'powder',
  aggregator: 'powder',
  name: { fr: 'Poudreuse', en: 'Powder', es: 'Powder' },
  description: name,
  periods: ['morning', 'midday', 'afternoon'],
};
const tile = (id: string, kpi: Kpi, title?: Localized): ResolvedTile => ({
  tile: { id, format: 'banner', kpis: [kpi.id], ...(title ? { title } : {}) } as Tile,
  kpis: [kpi],
});

/** Paris in winter (UTC+1): local HH:MM on a day → ISO with offset. */
const at = (day: string, hhmm: string) => `${day}T${hhmm}:00+01:00`;

/** A KPI period of ski `day`; hours before 06:00 belong to the next calendar day. */
function period(periodId: string, day: string, start: string, end: string) {
  const calendar = (hhmm: string, isEnd: boolean) =>
    hhmm < '06:00' || (isEnd && hhmm === '06:00' && start < '06:00') || (isEnd && end <= start)
      ? addDays(day, 1)
      : day;
  return {
    key: `${periodId}@${day}`,
    period_id: periodId,
    ski_day: day,
    start: at(calendar(start, false), start),
    end: at(calendar(end, true), end),
    generated_at: '2026-12-14T17:07:00Z',
    ranking: [
      {
        station_id: 'alpha',
        probability: 0.5,
        reliability: 'high' as const,
        window_start: at(day, start),
        window_end: at(day, end),
        members: 91,
        drivers: {},
      },
    ],
  };
}

const D = '2026-12-14';
const T = '2026-12-15';
const payload: MassifDaily = {
  schema_version: 3,
  massif_id: 'pyrenees',
  forecast_date: D,
  generated_at: '2026-12-14T17:07:00Z',
  timezone: 'Europe/Paris',
  stations: {},
  sources: [],
  kpis: {
    snow: {
      kpi_id: 'snow',
      aggregator_version: '2',
      periods: [
        period('evening', D, '18:00', '00:00'),
        period('night', D, '00:00', '06:00'),
        period('day', T, '06:00', '18:00'),
        period('morning', T, '06:00', '12:00'),
      ],
    },
    powder: {
      kpi_id: 'powder',
      aggregator_version: '2',
      periods: [{ ...period('morning', T, '06:00', '12:00'), generated_at: '2026-12-14T11:07:00Z' }],
    },
  },
};

const ms = (iso: string) => Date.parse(iso);

describe('dates', () => {
  it('shifts and compares ISO dates', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(daysBetween('2026-12-14', '2026-12-15')).toBe(1);
  });

  it('starts the ski day at 06:00 local time', () => {
    expect(skiDayAt(ms('2026-12-14T04:59:00Z'), 'Europe/Paris')).toBe('2026-12-13');
    expect(skiDayAt(ms('2026-12-14T05:00:00Z'), 'Europe/Paris')).toBe('2026-12-14');
    expect(skiDayAt(ms('2026-12-14T23:30:00Z'), 'Europe/Paris')).toBe('2026-12-14');
  });
});

describe('periods', () => {
  it('lists the periods of the payload by start, without those already over', () => {
    const at1830 = ms(at(D, '18:30'));
    expect(payloadSlots(payload, at1830).map((s) => s.key)).toEqual([
      'evening@2026-12-14',
      'night@2026-12-14',
      'day@2026-12-15',
      'morning@2026-12-15',
    ]);
    // At midnight the evening is over; at 06:00 the night is too.
    expect(payloadSlots(payload, ms(at(T, '00:00')))[0]?.key).toBe('night@2026-12-14');
    expect(payloadSlots(payload, ms(at(T, '06:00')))[0]?.key).toBe('day@2026-12-15');
  });

  it('labels periods relative to the ski day, even when a refresh is late', () => {
    const [evening, , , morning] = payloadSlots(payload, ms(at(D, '18:30')));
    const refDay = referenceDay(payload, ms(at(D, '18:30')));
    expect(slotLabel(evening!, refDay)?.fr).toBe('ce soir');
    expect(slotLabel(morning!, refDay)?.fr).toBe('demain matin');
    // 06:30 on the 15th, the 06:00 refresh not published yet: it is "this morning".
    const late = referenceDay(payload, ms(at(T, '06:30')));
    expect(late).toBe(T);
    expect(slotLabel(morning!, late)?.fr).toBe('ce matin');
  });

  it('titles a tile without its period, and writes the period out on demand', () => {
    const label = { fr: 'ce soir', en: 'this evening', es: 'esta noche' };
    const titled = tile('t', snowKpi, { fr: 'Chute', en: 'Fall', es: 'Caída' });
    expect(tileTitle(titled.tile, titled.kpis).fr).toBe('Chute');
    expect(instanceTitle(titled.tile, titled.kpis, label)).toEqual({
      fr: 'Chute ce soir',
      en: 'Fall this evening',
      es: 'Caída esta noche',
    });
    const plain = tile('t', snowKpi);
    expect(tileTitle(plain.tile, plain.kpis).en).toBe('Snow');
    expect(instanceTitle(plain.tile, plain.kpis, label).en).toBe('Snow this evening');
  });

  it('builds the time badge of a slot: day, moment and their colours', () => {
    const at1830 = ms(at(D, '18:30'));
    const [evening, night, day, morning] = payloadSlots(payload, at1830);
    const refDay = referenceDay(payload, at1830);
    expect(slotTime(evening!, refDay)).toEqual({
      day: { fr: 'Auj.', en: 'Today', es: 'Hoy' },
      when: 'today',
      moment: { fr: 'Soir', en: 'Eve', es: 'Noche' },
      tone: 'evening',
      offset: 0,
      label: { fr: 'ce soir', en: 'this evening', es: 'esta noche' },
    });
    // Tonight: one cell, no moment.
    expect(slotTime(night!, refDay)).toMatchObject({
      day: { fr: 'Cette nuit' },
      when: 'tonight',
      moment: null,
      tone: null,
    });
    // A whole day: the day alone.
    expect(slotTime(day!, refDay)).toMatchObject({ day: { fr: 'Dem.' }, when: 'tomorrow', moment: null });
    expect(slotTime(morning!, refDay)).toMatchObject({
      when: 'tomorrow',
      moment: { fr: 'Matin', en: 'AM' },
      tone: 'morning',
    });
  });

  it('dates a slot for the tile back, in the massif time zone', () => {
    const at1830 = ms(at(D, '18:30'));
    const [evening, night, day, morning] = payloadSlots(payload, at1830);
    expect(slotDates(day!, 'Europe/Paris')).toEqual({ kind: 'day', date: T });
    expect(slotDates(evening!, 'Europe/Paris')).toMatchObject({ kind: 'slot', date: D });
    // The night slot of the 14th runs after midnight: its calendar day is the 15th.
    expect(slotDates(night!, 'Europe/Paris')).toMatchObject({ kind: 'slot', date: T });
    expect(slotDates(morning!, 'Europe/Paris')).toMatchObject({ kind: 'slot', date: T });
    const overnight = { ...day!, periodId: 'overnight', skiDay: D };
    expect(slotDates(overnight, 'Europe/Paris')).toEqual({ kind: 'night', date: D, next: T });
  });

  it('writes the exact date of a slot, capitalised', () => {
    const at1830 = ms(at(D, '18:30'));
    const [evening, , day] = payloadSlots(payload, at1830);
    const t = (key: string, vars: Record<string, string>) => `${key}|${Object.values(vars).join('|')}`;
    expect(slotWhen(day!, 'Europe/Paris', 'fr', t)).toMatch(/^Back\.whenDay\|/);
    const slot = slotWhen(evening!, 'Europe/Paris', 'fr', (key, vars) => `${vars.date}, ${vars.start} – ${vars.end}`);
    expect(slot).toMatch(/^[A-ZÉ]\S* \d+ \S+, \d\d:\d\d – \d\d:\d\d$/);
  });

  it('lists every time badge for the guide page, from the config', () => {
    const { days, moments } = timeLegend();
    expect(days.map((d) => [d.time.day.fr, d.name.fr])).toEqual([
      ['Auj.', "Aujourd'hui"],
      ['Cette nuit', 'Cette nuit'],
      ['Dem.', 'Demain'],
    ]);
    expect(days.map((d) => d.time.when)).toEqual(['today', 'tonight', 'tomorrow']);
    expect(moments.map((m) => m.time.tone)).toEqual(['morning', 'midday', 'afternoon', 'evening', 'night']);
    expect(moments[0]).toMatchObject({ name: { fr: 'Matin' }, hours: ['06:00', '12:00'] });
  });

  it('gives every moment a tone with an icon', () => {
    const icons = readFileSync(fileURLToPath(new URL('../components/Icon.svelte', import.meta.url)), 'utf8');
    for (const period of periodsFile.periods.filter((p) => p.badge)) {
      expect(period.tone).toBeTruthy();
      expect(icons).toContain(`name === '${TONE_ICONS[period.tone!]}'`);
    }
  });

  it('expands each tile into one tile per period, in time then layout order', () => {
    const resolved = [tile('powder_tile', powderKpi), tile('snow_tile', snowKpi)];
    const tiles = expandTiles(resolved, payload, ms(at(D, '18:30')));
    expect(tiles.map((t) => t.id)).toEqual([
      'snow_tile--evening-2026-12-14',
      'snow_tile--night-2026-12-14',
      'snow_tile--day-2026-12-15',
      'powder_tile--morning-2026-12-15',
      'snow_tile--morning-2026-12-15',
    ]);
    const powder = tiles[3]!;
    expect(powder.tile.title?.fr).toBe('Poudreuse');
    expect(powder.time?.label.fr).toBe('demain matin');
    expect(powder.time?.moment?.fr).toBe('Matin');
    const powderView = liveView(powderKpi, payload, powder.slot);
    expect(powderView.stale).toBe(true); // computed at 12:07, payload at 18:07
    expect(powderView.forecastDate).toBe(T);
    expect(liveView(snowKpi, payload, tiles[0]!.slot).ranking).toHaveLength(1);
    expect(liveView(powderKpi, payload, tiles[0]!.slot).ranking).toEqual([]);
  });

  it('shows Rewind tiles once, after the live ones, even before the forecast loads', () => {
    const seasonKpi: Kpi = { ...snowKpi, id: 'season', kind: 'season' };
    const resolved = [tile('rewind_tile', seasonKpi), tile('snow_tile', snowKpi)];
    expect(expandTiles(resolved, null, 0).map((t) => [t.id, t.slot])).toEqual([
      ['rewind_tile', null],
    ]);
    const tiles = expandTiles(resolved, payload, ms(at(D, '18:30')));
    expect(tiles.at(-1)?.id).toBe('rewind_tile');
    expect(tiles.at(-1)?.tile.title).toBeUndefined();
  });

  it('stacks the periods of a tile into one tile, opening on the day of the chosen period', () => {
    const resolved = [tile('powder_tile', powderKpi), tile('snow_tile', snowKpi)];
    const all = expandTiles(resolved, payload, ms(at(D, '18:30')));
    // The filters chose tomorrow's morning of the snow tile, then the powder tile.
    const chosen = [all[4]!, all[3]!];
    const decks = stackTiles(chosen, all);
    expect(decks.map((d) => d.id)).toEqual(['snow_tile', 'powder_tile']);
    const snow = decks[0]!;
    expect(snow.tile.id).toBe('snow_tile');
    // Day by day, the whole day first, then by start.
    expect(snow.panels.map((p) => p.key)).toEqual([
      'evening@2026-12-14',
      'night@2026-12-14',
      'day@2026-12-15',
      'morning@2026-12-15',
    ]);
    // It opens on tomorrow's whole day, the morning a swipe away…
    expect(snow.start).toBe(2);
    // By the clock (no day chosen): today's whole day is over at 18:30, so
    // tonight ("Cette nuit") comes before tomorrow.
    const byClock = stackTiles(chosen, all, undefined, { byClock: true })[0]!;
    expect(byClock.start).toBe(1);
    expect(byClock.panels[1]?.time).toMatchObject({ offset: 0, moment: null });
    // Without a night left, tomorrow's whole day.
    const noNight = all.filter((i) => i.slot?.periodId !== 'night');
    expect(stackTiles([all[4]!], noNight, undefined, { byClock: true })[0]?.start).toBe(1);
    expect(snow.panels[2]?.time?.label.fr).toBe('demain');
    expect(decks[1]?.panels.map((p) => p.key)).toEqual(['morning@2026-12-15']);
  });

  it('gives a Rewind tile a single panel without a period', () => {
    const seasonKpi: Kpi = { ...snowKpi, id: 'season', kind: 'season' };
    const all = expandTiles([tile('rewind_tile', seasonKpi)], null, 0);
    expect(stackTiles(all, all)).toEqual([
      expect.objectContaining({
        id: 'rewind_tile',
        start: 0,
        panels: [{ key: 'rewind_tile', slot: null, time: null }],
      }),
    ]);
  });

  it('wakes the page up when the next period ends', () => {
    expect(nextBoundary(payload, ms(at(D, '18:30')))).toBe(ms(at(T, '00:00')));
    expect(nextBoundary(null, 0)).toBeNull();
  });

  it('caps the wake-up delay so a far boundary never fires at once', () => {
    expect(boundaryDelay(null, 0)).toBeNull();
    expect(boundaryDelay(10_000, 0)).toBe(10_250);
    expect(boundaryDelay(0, 10_000)).toBe(250);
    // Data 27 days ahead (the demo payload): beyond what setTimeout keeps.
    expect(boundaryDelay(27 * 86_400_000, 0)).toBe(MAX_TIMER_MS);
  });

  it('bundles periods that cover the ski day with a label for each day', () => {
    const slotDays = periodsFile.slot_days ?? 2;
    for (const p of periodsFile.periods) {
      // A time slot only exists on the first `slot_days` days; a whole-day
      // period has its labels on the named days, then its `later_label`.
      expect(p.labels.length).toBeGreaterThanOrEqual(slotDays);
      if (p.native_window) expect(p.later_label?.fr).toContain('{day}');
    }
  });
});

describe('later days of the horizon', () => {
  const day = periodsFile.periods.find((p) => p.id === 'day')!;
  const sunset = periodsFile.periods.find((p) => p.id === 'sunset')!;

  it('names today and tomorrow, then writes the date', () => {
    expect(dayBadge('2027-01-15', '2027-01-15')?.when).toBe('today');
    expect(dayBadge('2027-01-16', '2027-01-15')?.when).toBe('tomorrow');
    const saturday = dayBadge('2027-01-16', '2027-01-14')!;
    expect([saturday.when, saturday.offset, saturday.label.fr]).toEqual(['weekend', 2, 'sam. 16']);
    expect(saturday.name.fr).toBe('samedi 16 janvier');
    const tuesday = dayBadge('2027-01-19', '2027-01-15')!;
    expect([tuesday.when, tuesday.label.en, tuesday.label.es]).toEqual(['later', 'Tue 19', 'mar 19']);
    expect(dayBadge('2027-01-14', '2027-01-15')).toBeUndefined();
  });

  it('writes the whole-day labels of the later days from their date', () => {
    expect(periodLabel(day, 3, '2027-01-18')?.fr).toBe('lundi 18');
    expect(periodLabel(day, 3, '2027-01-18')?.en).toBe('on Monday 18');
    expect(periodLabel(sunset, 2, '2027-01-17')?.es).toBe('el domingo 17 por la tarde');
  });

  it('draws the badge of a later whole day as its date alone', () => {
    const time = slotTime({ periodId: 'day', skiDay: '2027-01-16' } as never, '2027-01-14')!;
    expect([time.when, time.day.fr, time.moment]).toEqual(['weekend', 'sam. 16', null]);
  });
});

describe('reliabilityCap', () => {
  it('caps the far days as the pipeline does', () => {
    expect([0, 1, 2, 3, 4, 6].map((d) => reliabilityCap(d))).toEqual([
      undefined,
      undefined,
      'medium',
      'medium',
      'low',
      'low',
    ]);
  });
});
