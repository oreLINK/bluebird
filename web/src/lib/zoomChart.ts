/**
 * The chart of the expanded solo tile ("Toute la prévision", TILES.md §2):
 * the whole forecast of one KPI for one resort, drawn after the tile option
 * `chart` (config/tiles.yaml). Pure helpers, unit-tested; the components in
 * `tiles/solo/charts/` only draw what these return.
 *
 * columns   the median as a column per period, the likely range (p10–p90) as
 *           a whisker (snow, summit wind);
 * range     the likely range as a bar, the median as a dot (wind chill);
 * timeline  each day along its hours, every slot filled by the KPI's
 *           `verdict_driver` (a percentage: the sunny share);
 * rings     one ring per day around the probability (bluebird day);
 * profile   the resort's mountain from base to summit, split at the
 *           bulletin's elevation limit, each part in the colour of its level
 *           (avalanche danger);
 * list      (no option) one row per period.
 *
 * Charts with time slots plot the slots; a KPI without slots plots its days.
 * Thresholds of a `value` display (`bands` of config/kpis.yaml) are drawn as
 * reference lines, named after the band on their notable side (the side
 * `visibility.strong` lies on).
 */
import type { Kpi, Tile } from './config';
import type { Localized } from './generated/periods';
import { displayOf } from './kpiView';
import type { TimeTone } from './periods';
import type { SoloPanel } from './stationPage';

export type ChartKind = 'list' | 'columns' | 'range' | 'rings' | 'timeline' | 'profile';

/** The tile option `chart`: a kind, or `{kind: profile, low, high, limit}`. */
export interface ChartSpec {
  kind: ChartKind;
  low?: string;
  high?: string;
  limit?: string;
}

const KINDS: readonly ChartKind[] = ['list', 'columns', 'range', 'rings', 'timeline', 'profile'];

/** The chart of a solo tile (`list` when it has none, or an unknown one). */
export function chartOf(tile: Tile): ChartSpec {
  const raw = (tile.options as Record<string, unknown> | undefined)?.chart;
  const spec: ChartSpec =
    typeof raw === 'string'
      ? { kind: raw as ChartKind }
      : raw && typeof raw === 'object'
        ? (raw as ChartSpec)
        : { kind: 'list' };
  return KINDS.includes(spec.kind) ? spec : { kind: 'list' };
}

/** One mark of the chart: a period of the resort's forecast. */
export interface ChartPoint {
  /** Slot key of the period (`morning@2026-12-16`). */
  key: string;
  /** Its index among the panels: a tap shows it on top. */
  index: number;
  /** 0 = today, 1 = tomorrow. */
  day: number;
  /** Day caption ("Auj."). */
  dayLabel: Localized;
  /** Colour tone of the slot, for its icon under the axis; `null` for a whole day. */
  tone: TimeTone | null;
  /** Short name under the mark ("Matin", or the day). */
  tick: Localized;
  /** The period written out ("demain matin"). */
  label: Localized;
  /** The value plotted: the median (value display), the probability (0..1) or the level. */
  value: number;
  /** Likely range (p10, p90) of a value display. */
  low?: number;
  high?: number;
  /** timeline: local start hour and length of the slot (hours), share of it filled (0..1). */
  start?: number;
  length?: number;
  share?: number;
}

/** A day of the chart: its caption, and the index of its whole-day panel (a tap chooses it). */
export interface ChartDay {
  day: number;
  label: Localized;
  /** Index of the day's whole-day panel among the panels; `null` when it has none. */
  index: number | null;
  /** Slot keys of the day's points. */
  keys: string[];
}

const SLOT_TONES: readonly string[] = ['morning', 'midday', 'afternoon', 'evening', 'night'];

const numberOf = (value: unknown): number | undefined =>
  typeof value === 'number' && Number.isFinite(value) ? value : undefined;

/** Local hour of an ISO datetime in a time zone, with minutes as a fraction (9.5 = 09:30). */
export function localHour(iso: string, timeZone: string): number {
  const parts = new Intl.DateTimeFormat('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone,
  }).formatToParts(new Date(iso));
  const part = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return part('hour') + part('minute') / 60;
}

/** Whether a panel is a whole day (no moment on its time badge). */
const isDay = (panel: SoloPanel) => panel.time.moment === null;

/**
 * The points of a chart: the time slots of the panels when there are some,
 * else their days; panels without a value are left out.
 */
export function chartPoints(panels: SoloPanel[], kpi: Kpi): ChartPoint[] {
  const slots = panels.some((p) => !isDay(p));
  const display = displayOf(kpi);
  const [lowKey, highKey] = display.range ?? [];
  return panels.flatMap((panel, index) => {
    const item = panel.item;
    if (!item || !Number.isFinite(item.value) || isDay(panel) === slots) return [];
    const drivers = (item.entry?.drivers ?? {}) as Record<string, unknown>;
    const point: ChartPoint = {
      key: panel.key,
      index,
      day: panel.time.offset,
      dayLabel: panel.time.day,
      tone: panel.time.tone ?? (SLOT_TONES.includes(panel.slot.periodId) ? (panel.slot.periodId as TimeTone) : null),
      tick: panel.time.moment ?? panel.time.day,
      label: panel.time.label,
      value: item.value,
    };
    if (display.kind === 'value' && lowKey && highKey) {
      point.low = numberOf(drivers[lowKey]);
      point.high = numberOf(drivers[highKey]);
    }
    if (kpi.verdict_driver) {
      const share = numberOf(drivers[kpi.verdict_driver]);
      if (share !== undefined) point.share = Math.max(0, Math.min(1, share / 100));
      const start = localHour(panel.slot.start, panel.view.timezone);
      const end = localHour(panel.slot.end, panel.view.timezone);
      point.start = start;
      point.length = (end > start ? end : end + 24) - start;
    }
    return [point];
  });
}

/** The days of the points, in order, with the whole-day panel of each. */
export function chartDays(points: ChartPoint[], panels: SoloPanel[]): ChartDay[] {
  const days = [...new Set(points.map((p) => p.day))];
  return days.map((day) => {
    const index = panels.findIndex((p) => isDay(p) && p.time.offset === day);
    const first = points.find((p) => p.day === day)!;
    return {
      day,
      label: first.dayLabel,
      index: index >= 0 ? index : null,
      keys: points.filter((p) => p.day === day).map((p) => p.key),
    };
  });
}

/** A reference line: a threshold of the KPI's bands, named after the band on its notable side. */
export interface ChartRef {
  value: number;
  /** `>` (higher is notable) or `≤` (lower is notable). */
  sign: '>' | '≤';
  label: Localized;
}

/** Every threshold of a `value` display's bands (none for another display). */
export function chartRefs(kpi: Kpi): ChartRef[] {
  const display = displayOf(kpi);
  if (display.kind !== 'value') return [];
  const bands = display.bands ?? [];
  const visibility = kpi.visibility;
  const higher = !visibility || visibility.strong >= visibility.floor;
  return bands.flatMap((band, i) => {
    if (band.max === undefined || band.max === null) return [];
    const named = higher ? bands[i + 1] : band;
    if (!named) return [];
    return [{ value: band.max, sign: higher ? ('>' as const) : ('≤' as const), label: named.label }];
  });
}

/** A value axis: its bounds and the values of its grid lines. */
export interface ChartScale {
  min: number;
  max: number;
  ticks: number[];
}

/** A "nice" step (1, 2, 2.5, 5 × 10ⁿ) giving about `count` intervals over `span`. */
function niceStep(span: number, count: number): number {
  const raw = span / count;
  const power = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].find((m) => m * power >= raw) ?? 10;
  return step * power;
}

/**
 * The axis of a value chart: the data (medians and ranges), the reference
 * lines inside it and the first one beyond it on the notable side (so the
 * next threshold is always in sight), zero for columns, rounded to nice ticks.
 */
export function chartScale(points: ChartPoint[], refs: ChartRef[], fromZero: boolean): ChartScale & { refs: ChartRef[] } {
  const values = points.flatMap((p) => [p.value, p.low, p.high]).filter((v): v is number => v !== undefined);
  let lo = Math.min(...values, fromZero ? 0 : Infinity);
  let hi = Math.max(...values, fromZero ? 0 : -Infinity);
  if (!Number.isFinite(lo) || !Number.isFinite(hi)) {
    lo = 0;
    hi = 1;
  }
  const next =
    refs[0]?.sign === '>'
      ? refs.filter((r) => r.value > hi).sort((a, b) => a.value - b.value)[0]
      : refs.filter((r) => r.value < lo).sort((a, b) => b.value - a.value)[0];
  if (next) {
    lo = Math.min(lo, next.value);
    hi = Math.max(hi, next.value);
  }
  if (hi - lo < 1) hi = lo + 1;
  const step = niceStep(hi - lo, 4);
  const min = fromZero && lo >= 0 ? 0 : Math.floor(lo / step) * step;
  const max = Math.ceil(hi / step) * step;
  const ticks: number[] = [];
  for (let t = min; t <= max + step / 1e6; t += step) ticks.push(Number(t.toFixed(6)));
  return { min, max, ticks, refs: refs.filter((r) => r.value >= min && r.value <= max) };
}

/** Avalanche danger of one day for the profile chart. */
export interface ProfileDay {
  key: string;
  index: number;
  dayLabel: Localized;
  label: Localized;
  /** Level of the day (the tile's value), with the step's name. */
  level: number;
  name: Localized;
  /** Level below and above the elevation limit; both equal the level when the bulletin does not split. */
  low: number;
  high: number;
  /** Elevation limit (m); `null` when the bulletin gives one level for every elevation. */
  limit: number | null;
}

/** The days of a `scale` KPI for the profile chart, read through the drivers named in the option. */
export function profileDays(panels: SoloPanel[], spec: ChartSpec): ProfileDay[] {
  return panels.flatMap((panel, index) => {
    const step = panel.item?.step;
    if (!step) return [];
    const drivers = (panel.item?.entry?.drivers ?? {}) as Record<string, unknown>;
    const driver = (key: string | undefined) => (key ? numberOf(drivers[key]) : undefined);
    const low = driver(spec.low) ?? step.value;
    const high = driver(spec.high) ?? step.value;
    const limit = driver(spec.limit) ?? null;
    const split = limit !== null && low !== high;
    return [
      {
        key: panel.key,
        index,
        dayLabel: panel.time.day,
        label: panel.time.label,
        level: step.value,
        name: step.label,
        low: split ? low : step.value,
        high: split ? high : step.value,
        limit: split ? limit : null,
      },
    ];
  });
}

/** Elevation axis of the profile: from below the base to above the summit, by hundreds of metres. */
export function profileScale(base: number, summit: number): { min: number; max: number } {
  return { min: Math.floor((base - 150) / 100) * 100, max: Math.ceil((summit + 120) / 100) * 100 };
}

/** A driver of the KPI shown beside a ring: its label and value, in its unit. */
export interface ChartFact {
  key: string;
  label: Localized;
  value: number;
  unit: string;
  decimals: number;
}

/** The drivers with a unit of a panel (fresh snow, sunny hours…), in the order of config/kpis.yaml. */
export function chartFacts(kpi: Kpi, panel: SoloPanel): ChartFact[] {
  const drivers = (panel.item?.entry?.drivers ?? {}) as Record<string, unknown>;
  return Object.entries(kpi.drivers ?? {}).flatMap(([key, spec]) => {
    const value = numberOf(drivers[key]);
    if (!spec.unit || value === undefined) return [];
    return [{ key, label: spec.label, value, unit: spec.unit, decimals: spec.decimals ?? 0 }];
  });
}

/** Width of the charts' coordinate space (SVG `viewBox`), about their width on a phone. */
export const CHART_W = 326;

/** x of each point between `left` and `right` margins, grouped by day with a `gap` between days. */
export function layoutX(points: { day: number }[], left: number, right: number, gap = 18): number[] {
  const days = [...new Set(points.map((p) => p.day))];
  const slot = (CHART_W - left - right - gap * (days.length - 1)) / Math.max(1, points.length);
  return points.map((p, i) => left + i * slot + days.indexOf(p.day) * gap + slot / 2);
}

/** A column from `base` up to `top` (y grows downwards), 4px rounded at its data end only. */
export function columnPath(cx: number, width: number, top: number, base: number): string {
  const height = base - top;
  if (height <= 0.5) return '';
  const r = Math.min(4, height, width / 2);
  const x0 = cx - width / 2;
  const x1 = cx + width / 2;
  return `M${x0},${base} V${top + r} Q${x0},${top} ${x0 + r},${top} H${x1 - r} Q${x1},${top} ${x1},${top + r} V${base} Z`;
}
