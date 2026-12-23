/**
 * Alerts (pure, tested): the alert capsule of the Spot and station pages
 * (config/layout.yaml `alerts`, README.md "Alerts").
 *
 * A family reads the whole-day period (`day`) of one live KPI on the chosen
 * day, through the same `liveView` as the tiles, and compares what its tile
 * shows with two thresholds: the level of a `scale`, the median of a `value`
 * display rounded as shown, the probability of a `percent` or `levels`
 * display. `danger` above `warning`: the higher the worse; below: the lower
 * the worse (the cold). A danger of low reliability is shown as a warning.
 *
 * The Spot page lists the resorts within reach (one row per station, like
 * its cards); a station page takes its resort, a ski area the worst of its
 * stations (`via`, "par La Mongie") and lists its stations concerned (`rows`).
 */
import type { MassifDaily } from './data';
import type { Kpi } from './generated/kpis';
import type { AlertFamily } from './generated/layout';
import type { Locale } from './i18n/core';
import { type LiveView, type RankItem, displayOf, itemLabel, liveView, scaleMax } from './kpiView';
import { daySlot } from './spot';

/** 0 no alert (green), 1 warning (yellow), 2 danger (red). */
export type AlertLevel = 0 | 1 | 2;

export const ALERT_LEVEL_IDS = ['none', 'warning', 'danger'] as const;
export type AlertLevelId = (typeof ALERT_LEVEL_IDS)[number];

/** One family for one resort (or area) on the chosen day. */
export interface StationAlert {
  family: AlertFamily;
  kpi: Kpi;
  view: LiveView;
  /** The resort's item (for an area, the station standing for it). */
  item: RankItem;
  /** The quantity compared with the thresholds. */
  quantity: number;
  level: AlertLevel;
  /** A danger shown as a warning: its forecast is of low reliability. */
  lowered: boolean;
  /** A ski area: the station whose value stands for it (the worst). */
  via?: string;
}

/** A family over several resorts: its worst level and the resorts concerned, worst first. */
export interface FamilyAlerts {
  family: AlertFamily;
  kpi?: Kpi;
  level: AlertLevel;
  /** Resorts at a warning or a danger. */
  rows: StationAlert[];
}

/** A family for one resort or area: the alert, or none without data. */
export interface FamilyAlert {
  family: AlertFamily;
  kpi?: Kpi;
  level: AlertLevel;
  alert: StationAlert | null;
  /** A ski area: its stations at a warning or a danger, worst first. */
  rows?: StationAlert[];
}

const round = (value: number, decimals: number) => Number(value.toFixed(decimals));

/** Whether the higher quantity is the worse one. */
export const higherIsWorse = (family: Pick<AlertFamily, 'warning' | 'danger'>): boolean =>
  family.danger > family.warning;

/** The quantity of an item compared with the thresholds (NaN when unknown). */
export function alertQuantity(kpi: Kpi, item: RankItem): number {
  if (!Number.isFinite(item.value)) return Number.NaN;
  return displayOf(kpi).kind === 'value' ? round(item.value, kpi.value?.decimals ?? 0) : item.value;
}

/** The level of a quantity, before the reliability rule. */
export function levelOf(family: Pick<AlertFamily, 'warning' | 'danger'>, quantity: number): AlertLevel {
  if (!Number.isFinite(quantity)) return 0;
  const reached = (threshold: number) =>
    higherIsWorse(family) ? quantity >= threshold : quantity <= threshold;
  return reached(family.danger) ? 2 : reached(family.warning) ? 1 : 0;
}

/** The enabled KPI of a family. */
export function familyKpi(family: AlertFamily, kpis: readonly Kpi[]): Kpi | undefined {
  return kpis.find((k) => k.id === family.kpi && k.enabled !== false && k.kind !== 'season');
}

/** The family's view on a ski day narrowed to some resorts, or null without data. */
function familyView(
  kpi: Kpi,
  payload: MassifDaily,
  skiDay: string,
  now: number,
  stationIds: readonly string[],
): LiveView | null {
  const slot = daySlot(payload, kpi.id, skiDay, now);
  return slot ? liveView(kpi, payload, slot, new Set(stationIds)) : null;
}

function alertOf(family: AlertFamily, kpi: Kpi, view: LiveView, item: RankItem): StationAlert {
  const quantity = alertQuantity(kpi, item);
  const raw = levelOf(family, quantity);
  const lowered = raw === 2 && item.reliability === 'low';
  return { family, kpi, view, item, quantity, level: lowered ? 1 : raw, lowered };
}

/** Worse first: the level, then the quantity in the family's direction. */
function worse(a: StationAlert, b: StationAlert): number {
  if (a.level !== b.level) return b.level - a.level;
  const sign = higherIsWorse(a.family) ? 1 : -1;
  return sign * (b.quantity - a.quantity);
}

/**
 * Every family over the resorts within reach (the Spot page): its worst
 * level and the resorts at a warning or a danger, worst first.
 */
export function spotAlerts(
  families: readonly AlertFamily[],
  kpis: readonly Kpi[],
  payload: MassifDaily,
  skiDay: string,
  now: number,
  stationIds: readonly string[],
): FamilyAlerts[] {
  return families.map((family) => {
    const kpi = familyKpi(family, kpis);
    const view = kpi ? familyView(kpi, payload, skiDay, now, stationIds) : null;
    if (!kpi || !view) return { family, kpi, level: 0, rows: [] };
    const rows = view.items
      .map((item) => alertOf(family, kpi, view, item))
      .filter((a) => a.level > 0)
      .sort(worse);
    return { family, kpi, level: rows[0]?.level ?? 0, rows };
  });
}

/**
 * Every family for one resort, or a ski area (`stationIds` = its stations:
 * the worst one stands for it, `via`; `rows` are those at a warning or a
 * danger, the badge of its capsule and the rows of its alerts window).
 */
export function stationAlerts(
  families: readonly AlertFamily[],
  kpis: readonly Kpi[],
  payload: MassifDaily,
  skiDay: string,
  now: number,
  stationIds: readonly string[],
): FamilyAlert[] {
  return families.map((family) => {
    const kpi = familyKpi(family, kpis);
    const view = kpi ? familyView(kpi, payload, skiDay, now, stationIds) : null;
    const known = view?.items.filter((i) => Number.isFinite(i.value)) ?? [];
    if (!kpi || !view || known.length === 0) return { family, kpi, level: 0, alert: null };
    const all = known.map((item) => alertOf(family, kpi, view, item)).sort(worse);
    const alert = all[0]!;
    if (stationIds.length < 2) return { family, kpi, level: alert.level, alert };
    const rows = all.filter((a) => a.level > 0);
    return { family, kpi, level: alert.level, alert: { ...alert, via: alert.item.stationId }, rows };
  });
}

/** The families at a danger for a resort (the icons of its Spot card), in config order. */
export function dangersOf(summary: readonly FamilyAlerts[], stationId: string): AlertFamily[] {
  return summary
    .filter((f) => f.rows.some((r) => r.level === 2 && r.item.stationId === stationId))
    .map((f) => f.family);
}

/** How long each raised family stays in front in the Spot page's capsule. */
export const ALERT_FRONT_MS = 5000;

/**
 * The family in front of the Spot page's capsule at cycle `step`: the
 * raised ones (warning or danger) in turn, in config order; its index in
 * `levels`, or -1 when none is raised.
 */
export function frontAlert(levels: readonly { level: AlertLevel }[], step: number): number {
  const raised = levels.flatMap((entry, i) => (entry.level > 0 ? [i] : []));
  if (raised.length === 0) return -1;
  const n = raised.length;
  return raised[((Math.trunc(step) % n) + n) % n] ?? -1;
}

/** A part of the gauge bar, in its alert colour. */
export interface GaugeSegment {
  level: AlertLevel;
  /** Width, 0..1 of the bar. */
  share: number;
}

/** A mark under the bar: a threshold, or a step of a scale or of levels. */
export interface GaugeTick {
  /** Position, 0..1 of the bar. */
  at: number;
  /** A number in the KPI's unit, or the index of a step (`steps`). */
  value: number;
  /** `levels` display: the probability floor of that level. */
  step?: number;
}

/**
 * The gauge of an alert (the expanded alerts window): the value placed between
 * the thresholds. A scale or a levels display has one segment per step
 * (coloured by the level of that step), a number one green, one yellow and
 * one red segment from 0 to beyond the danger threshold.
 */
export interface AlertGauge {
  kind: 'steps' | 'range';
  segments: GaugeSegment[];
  ticks: GaugeTick[];
  /** Where the value sits, 0..1 (kept off the ends of a range). */
  at: number;
}

export function alertGauge(alert: Pick<StationAlert, 'family' | 'kpi' | 'quantity'>): AlertGauge {
  const { family, kpi, quantity } = alert;
  const display = displayOf(kpi);
  if (display.kind === 'scale') {
    const steps = [...(display.steps ?? [])].sort((a, b) => a.value - b.value);
    const n = Math.max(1, steps.length);
    const index = Math.max(0, steps.findIndex((s) => s.value === quantity));
    return {
      kind: 'steps',
      segments: steps.map((s) => ({ level: levelOf(family, s.value), share: 1 / n })),
      ticks: steps.map((s, i) => ({ at: (i + 0.5) / n, value: s.value })),
      at: (index + 0.5) / n,
    };
  }
  if (display.kind === 'levels') {
    const levels = [...(display.levels ?? [])].sort((a, b) => a.min - b.min);
    const n = Math.max(1, levels.length);
    let index = 0;
    levels.forEach((l, i) => {
      if (quantity >= l.min) index = i;
    });
    return {
      kind: 'steps',
      segments: levels.map((l) => ({ level: levelOf(family, l.min), share: 1 / n })),
      ticks: levels.map((l, i) => ({ at: (i + 0.5) / n, value: i, step: l.min })),
      at: (index + 0.5) / n,
    };
  }
  const up = higherIsWorse(family);
  const span = Math.abs(family.danger - family.warning);
  const probability = display.kind === 'percent';
  // From 0 when it is on the safe side of the warning, else two spans before it.
  const safeZero = up ? family.warning > 0 : family.warning < 0;
  const start = probability || safeZero ? 0 : family.warning + (up ? -2 * span : 2 * span);
  let end = probability ? 1 : family.danger + (up ? span : -span);
  if (Number.isFinite(quantity) && (up ? quantity > end : quantity < end)) end = quantity;
  const pos = (v: number) => Math.max(0, Math.min(1, (v - start) / (end - start)));
  const warningAt = pos(family.warning);
  const dangerAt = pos(family.danger);
  return {
    kind: 'range',
    segments: [
      { level: 0, share: warningAt },
      { level: 1, share: dangerAt - warningAt },
      { level: 2, share: 1 - dangerAt },
    ],
    ticks: [
      { at: warningAt, value: family.warning },
      { at: dangerAt, value: family.danger },
    ],
    at: Number.isFinite(quantity) ? Math.max(0.04, Math.min(0.96, pos(quantity))) : 0,
  };
}

/** The top of a scale ("/ 5"), for its values. */
export const alertScaleMax = (kpi: Kpi): number | undefined =>
  displayOf(kpi).kind === 'scale' ? scaleMax(displayOf(kpi)) : undefined;

/** The value of a resort's alert as its tile writes it: "4/5", "48 km/h", "Oui", "62 %", "−22 °C". */
export function alertValue(alert: Pick<StationAlert, 'kpi' | 'view' | 'item'>, locale: Locale): string {
  const label = itemLabel(alert.view, alert.item, locale);
  const max = alertScaleMax(alert.kpi);
  return max ? `${label}/${max}` : label;
}
