import { describe, expect, it } from 'vitest';
import { type Kpi, type SiteStation, layout } from './config';
import type { MassifDaily } from './data';
import type { SpotPage } from './generated/layout';
import {
  daySlot,
  heroEyebrow,
  distanceKm,
  driveMinutes,
  driveParts,
  nearestMassif,
  reachOf,
  readSpotOrigin,
  readSpotRadius,
  rowCards,
  skiDayOf,
  spotDays,
  spotFavorites,
  spotHero,
  spotRows,
} from './spot';

const text = (fr: string) => ({ fr, en: fr, es: fr });
const valueKpi = (id: string, extra: Partial<Kpi> = {}): Kpi => ({
  id,
  aggregator: id,
  name: text(id),
  description: text(id),
  periods: ['day'],
  display: { kind: 'value', driver: 'v', range: ['v', 'v'], tolerance: 1 },
  value: { unit: 'cm', decimals: 0 },
  verdicts: [{ max: 10, text: text('peu') }, { text: text('beaucoup') }],
  ...extra,
});
const rating = valueKpi('rating', { value: { unit: '/100', decimals: 0 } });
const powder = valueKpi('powder');
const danger: Kpi = {
  ...valueKpi('danger'),
  display: {
    kind: 'scale',
    driver: 'level',
    steps: [1, 2, 3, 4, 5].map((value) => ({ value, label: text(`niveau ${value}`), tone: `danger-${value}` })),
  },
} as unknown as Kpi;
const KPIS = [rating, powder, danger];

/** Toulouse, and three resorts: near (1 h 05), mid (1 h 55), far (4 h). */
const TOULOUSE = { lat: 43.6045, lon: 1.444 };
const station = (id: string, lat: number, lon: number, massifId = 'pyrenees'): SiteStation => ({
  id,
  massifId,
  shortName: id,
  position: { lat, lon },
});
const STATIONS = [station('near', 43.2, 1.2), station('mid', 42.75, 1.0), station('far', 42.0, -1.0)];

const spot: SpotPage = {
  radius_min: 180,
  per_section: 5,
  drive: { road_factor: 1.3, speed_kmh: 75, fixed_min: 10, round_min: 5 },
  hero: { kpi: 'rating', free_min: 60, minutes_per_point: 15, reasons: ['powder'] },
  origins: [{ id: 'toulouse', name: text('Toulouse'), ...TOULOUSE }],
  sections: [
    { id: 'best', kpi: 'rating', sort: 'value', icon: 'glass', title: text('Best'), subtitle: text('') },
    { id: 'nearest', kpi: 'rating', sort: 'drive', icon: 'car', title: text('Near'), subtitle: text('') },
    { id: 'powder', kpi: 'powder', sort: 'value', icon: 'snowflake', title: text('Powder'), subtitle: text('') },
  ],
};

const day = (skiDay: string, values: Record<string, number>, driver = 'v') => ({
  key: `day@${skiDay}`,
  period_id: 'day',
  ski_day: skiDay,
  start: `${skiDay}T07:00:00Z`,
  end: `${skiDay}T16:00:00Z`,
  generated_at: '2026-12-16T05:00:00Z',
  ranking: Object.entries(values)
    .sort((a, b) => b[1] - a[1])
    .map(([station_id, v]) => ({ station_id, probability: 0.5, reliability: 'high', drivers: { [driver]: v } })),
});
const payload = {
  massif_id: 'pyrenees',
  timezone: 'Europe/Paris',
  forecast_date: '2026-12-16',
  generated_at: '2026-12-16T05:00:00Z',
  stations: { near: { id: 'near', name: 'Near' }, mid: { id: 'mid', name: 'Mid' }, far: { id: 'far', name: 'Far' } },
  sources: [],
  kpis: {
    rating: {
      periods: [
        day('2026-12-16', { near: 80, mid: 90, far: 99 }),
        day('2026-12-17', { near: 85, mid: 70, far: 60 }),
      ],
    },
    powder: { periods: [day('2026-12-16', { near: 3, mid: 20, far: 40 })] },
    danger: { periods: [day('2026-12-16', { near: 2, mid: 4, far: 5 }, 'level')] },
  },
} as unknown as MassifDaily;

const MORNING = Date.parse('2026-12-16T08:00:00Z');
const reach = reachOf(STATIONS, 'pyrenees', TOULOUSE, spot);

describe('driving times', () => {
  it('measures the distance as the crow flies', () => {
    expect(distanceKm(TOULOUSE, { lat: 43.2951, lon: -0.3708 })).toBeCloseTo(150, -1); // Pau
  });

  it('estimates the drive from the distance, rounded', () => {
    expect(driveMinutes(0, spot.drive)).toBe(10);
    expect(driveMinutes(100, spot.drive)).toBe(115); // 10 + 104 min
    expect(driveParts(115)).toEqual({ hours: 1, minutes: 55 });
  });

  it('keeps the resorts within the radius, nearest first', () => {
    expect(reach.within.map((r) => r.station.id)).toEqual(['near', 'mid']);
    expect(reach.all.map((r) => r.station.id)).toEqual(['near', 'mid', 'far']);
    expect(reach.far).toBe(false);
  });

  it('falls back on every resort when none is within reach', () => {
    const lille = reachOf(STATIONS, 'pyrenees', { lat: 50.63, lon: 3.06 }, spot);
    expect(lille.far).toBe(true);
    expect(lille.within).toHaveLength(3);
  });

  it('reads the massif of the nearest resort', () => {
    const both = [...STATIONS, station('alp', 45.9, 6.8, 'alpes')];
    expect(nearestMassif(both, TOULOUSE)).toBe('pyrenees');
    expect(nearestMassif(both, { lat: 45.5, lon: 6.5 })).toBe('alpes');
  });
});

describe('days', () => {
  it('offers today and tomorrow while today lasts, then tomorrow only', () => {
    expect(spotDays(payload, spot, MORNING)).toEqual([0, 1]);
    expect(spotDays(payload, spot, Date.parse('2026-12-16T17:00:00Z'))).toEqual([1]);
    expect(skiDayOf(payload, 1, MORNING)).toBe('2026-12-17');
    expect(skiDayOf(payload, 5, MORNING)).toBe('2026-12-21');
    expect(daySlot(payload, 'powder', '2026-12-17', MORNING)).toBeNull();
  });
});

describe('rows', () => {
  const rows = spotRows(spot, KPIS, payload, '2026-12-16', MORNING, reach);

  it('ranks the resorts within reach by value, and all of them by drive', () => {
    const ids = (id: string) => rows.find((r) => r.section.id === id)?.cards.map((c) => c.stationId);
    expect(ids('best')).toEqual(['mid', 'near']);
    expect(ids('nearest')).toEqual(['near', 'mid', 'far']);
    expect(ids('powder')).toEqual(['mid', 'near']);
  });

  it('gives each card its rank, drive and sentence', () => {
    const card = rows[0]!.cards[0]!;
    expect(card).toMatchObject({ rank: 1, stationId: 'mid', minutes: reach.within[1]!.minutes });
    expect(card.verdict?.fr).toBe('beaucoup');
  });

  it('leaves out a row without data that day', () => {
    const tomorrow = spotRows(spot, KPIS, payload, '2026-12-17', MORNING, reach);
    expect(tomorrow.map((r) => r.section.id)).toEqual(['best', 'nearest']);
  });

  it('leaves out a disabled KPI', () => {
    const off = spotRows(spot, [rating, { ...powder, enabled: false }], payload, '2026-12-16', MORNING, reach);
    expect(off.map((r) => r.section.id)).toEqual(['best', 'nearest']);
  });
});

describe('the favourites row', () => {
  const places = [
    { massifId: 'pyrenees', id: 'near', position: STATIONS[0]!.position },
    { massifId: 'pyrenees', id: 'far', position: STATIONS[2]!.position },
    { massifId: 'alps', id: 'val' },
  ];

  it('ranks every favourite with a value, beyond the longest drive too', () => {
    const cards = spotFavorites(spot, KPIS, { pyrenees: payload }, 0, MORNING, TOULOUSE, places);
    expect(cards.map((c) => [c.rank, c.stationId, c.item.value])).toEqual([
      [1, 'far', 99],
      [2, 'near', 80],
    ]);
    expect(cards[0]!.minutes).toBe(reach.all.find((r) => r.station.id === 'far')!.minutes);
  });

  it('reads the day shown and has no card without the KPI', () => {
    const tomorrow = spotFavorites(spot, KPIS, { pyrenees: payload }, 1, MORNING, TOULOUSE, places);
    expect(tomorrow.map((c) => c.stationId)).toEqual(['near', 'far']);
    expect(spotFavorites(spot, [powder], { pyrenees: payload }, 0, MORNING, TOULOUSE, places)).toEqual([]);
  });
});

describe('the spot of the day', () => {
  it('takes the best value once the drive is counted', () => {
    // mid: 90 − (drive − 60) / 15; near: 80 − ... : mid still wins by far.
    const hero = spotHero(spot, KPIS, payload, '2026-12-16', MORNING, reach.within);
    expect(hero?.card.stationId).toBe('mid');
    expect(hero?.reasons.map((r) => [r.kpi.id, r.item.value])).toEqual([['powder', 20]]);
  });

  it('prefers a nearer resort when the ratings are close', () => {
    const close = structuredClone(payload) as MassifDaily;
    close.kpis.rating!.periods[0] = day('2026-12-16', { near: 88, mid: 90, far: 99 }) as never;
    expect(spotHero(spot, KPIS, close, '2026-12-16', MORNING, reach.within)?.card.stationId).toBe('near');
  });
});

describe('the longest drive', () => {
  const choices = { radius_min: 180, radius_options: [60, 120, 180, 480] };

  it('reads a configured choice, else the default', () => {
    expect(readSpotRadius('60', choices)).toBe(60);
    expect(readSpotRadius('480', choices)).toBe(480);
    expect(readSpotRadius('90', choices)).toBe(180);
    expect(readSpotRadius('abc', choices)).toBe(180);
    expect(readSpotRadius(null, choices)).toBe(180);
    expect(readSpotRadius('60', { radius_min: 180 })).toBe(180);
  });

  it('is configured in layout.yaml, 1 h to 8 h, 3 h by default', () => {
    expect(layout.spot?.radius_min).toBe(180);
    expect(layout.spot?.radius_options).toEqual([60, 120, 180, 240, 300, 360, 420, 480]);
  });
});

describe('the starting point', () => {
  it('reads a known origin, the position, else the first city', () => {
    expect(readSpotOrigin('toulouse', spot)).toBe('toulouse');
    expect(readSpotOrigin('here', spot)).toBe('here');
    expect(readSpotOrigin('lyon', spot)).toBe('toulouse');
    expect(readSpotOrigin(null, spot)).toBe('toulouse');
  });

  it('is configured in layout.yaml', () => {
    expect(layout.spot?.origins[0].id).toBe('toulouse');
  });
});

describe('rowCards', () => {
  const cards = Array.from({ length: 12 }, (_, i) => i + 1);

  it('shows the top of a row, and every card once opened', () => {
    expect(rowCards(cards, { per_section: 10 }, false)).toEqual({ shown: cards.slice(0, 10), seeAll: true });
    expect(rowCards(cards, { per_section: 10 }, true)).toEqual({ shown: cards, seeAll: true });
  });

  it('offers "See all" only when the row has more cards than its top', () => {
    expect(rowCards(cards.slice(0, 10), { per_section: 10 }, false).seeAll).toBe(false);
  });

  it('keeps a row to its top when "See all" is turned off', () => {
    const off = { per_section: 10, see_all: false };
    expect(rowCards(cards, off, false)).toEqual({ shown: cards.slice(0, 10), seeAll: false });
    expect(rowCards(cards, off, true).shown).toHaveLength(10);
  });

  it('follows the configuration: a top 10, "See all" off', () => {
    expect(layout.spot?.per_section).toBe(10);
    expect(layout.spot?.see_all).toBe(false);
  });
});

describe('Spot row titles', () => {
  it('gives every row its own tone, none of them the favourites gold', () => {
    const tones = (layout.spot?.sections ?? []).map((s) => s.tone);
    expect(tones.every((t) => t && t !== 'gold')).toBe(true);
    expect(new Set(tones).size).toBe(tones.length);
  });
});

describe('heroEyebrow', () => {
  const t = (key: string, vars?: Record<string, string>) => `${key}${vars?.day ? `:${vars.day}` : ''}`;
  it('names today, tomorrow, then the weekday', () => {
    expect(heroEyebrow(0, '2027-01-15', 'fr', t)).toBe('spot.heroToday');
    expect(heroEyebrow(1, '2027-01-16', 'fr', t)).toBe('spot.heroTomorrow');
    expect(heroEyebrow(2, '2027-01-16', 'fr', t)).toBe('spot.heroLater:samedi 16');
  });
});
