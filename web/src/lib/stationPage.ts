/**
 * The station page (`/stations/<massif>/<station>/`): one resort, its `solo`
 * tiles (scope `station`, config/tiles.yaml, order in `station` of
 * config/layout.yaml) and the header search that leads to it. Pure helpers,
 * unit-tested; `now` is always passed in.
 *
 * A solo tile shows one KPI for one resort and swipes through the periods of
 * that KPI still to come ("panels"), each with its time badge, the value as
 * on the ranking tiles (lib/kpiView.ts), a sentence written in advance in
 * config/kpis.yaml (`verdicts`, or the scale step's `verdict`) and the rank of the
 * resort among those of its massif (shown in the expanded tile only). The
 * band of the value among the verdicts sets the strength of the tile's effect.
 */
import { type Kpi, type SiteStation, type Tile, skiAreaOf } from './config';
import type { MassifDaily } from './data';
import type { Localized } from './generated/kpis';
import { LOCALES } from './i18n/core';
import { type LiveView, type RankItem, displayOf, driverNote, groupSkiAreas, liveView } from './kpiView';
import {
  type Period,
  type Slot,
  type TileTime,
  payloadSlots,
  periodsFile,
  referenceDay,
  slotTime,
  tilePeriods,
} from './periods';

/** One period of a solo tile. */
export interface SoloPanel {
  /** Slot key, e.g. `morning@2026-12-16`. */
  key: string;
  slot: Slot;
  time: TileTime;
  /** The whole massif's view of that period: the back text and the rank read it. */
  view: LiveView;
  /** The resort's value; `undefined` when the KPI has none for it. */
  item: RankItem | undefined;
  /** Rank of the resort in the massif (1 = best), `null` without a value. */
  rank: number | null;
  /** Resorts ranked for that period. */
  count: number;
  /** Sentence under the value (config/kpis.yaml `verdicts`, or the `verdict` of a scale step). */
  verdict: Localized | undefined;
  /** Band of the value among the verdicts (or scale steps): it sets the strength of the effect. */
  band: Band | undefined;
  /**
   * The KPI publishes nothing for this period (a day past the avalanche
   * bulletin): the tile says "Pas de données pour cette période".
   */
  noData: boolean;
}

/**
 * What the sideways track of a tile needs from a panel: its ski day (a
 * Rewind panel has none). Solo panels and ranking panels both qualify.
 */
export interface DayPanel {
  slot: Pick<Slot, 'skiDay'> | null;
}

/** Position of a value among the verdict bands (or scale steps) of its KPI, from the lowest. */
export interface Band {
  index: number;
  count: number;
  /**
   * The value's position along the bands, 0 .. count - 1: band `i` runs
   * from `i` at its lower bound (0, or the previous verdict's `max`) to
   * `i + 1` at its `max`; the last band sits at `count - 1`. Read by the
   * effects that follow the value itself (`effectStrength`).
   */
  at?: number;
}

/** A solo tile of the station page with its panels, in time order. */
export interface SoloTile {
  tile: Tile;
  kpi: Kpi;
  panels: SoloPanel[];
}

const round = (value: number, decimals: number) => Number(value.toFixed(decimals));

/**
 * The sentence of a value: the `verdict` of a `scale` step (its name when it
 * has none), else the first
 * `verdicts` band (by increasing `max`) the value falls in. The value is the
 * shown one: the median rounded like the tile for a `value` display, the
 * probability rounded to a whole percent otherwise ("24 %" for 0.2449).
 * A `{note}` in the sentence is the KPI's note driver ("à 17:49").
 */
export function verdictOf(kpi: Kpi, item: RankItem | undefined): Localized | undefined {
  if (!item || !Number.isFinite(item.value)) return undefined;
  const display = displayOf(kpi);
  if (display.kind === 'scale') return item.step?.verdict ?? item.step?.label;
  const band = bandOf(kpi, item);
  const text = band ? kpi.verdicts?.[band.index]?.text : undefined;
  return text && fillNote(kpi, text, item);
}

/** Placeholder of a verdict for the KPI's `note` driver (the sunset time). */
export const NOTE_PLACEHOLDER = '{note}';

/**
 * A verdict with `{note}` replaced by the KPI's note driver ("17:49",
 * "−3 °C", `driverNote`), a dash when the payload has none; the sentence is
 * still written in `kpis.yaml`, only the value is filled in.
 */
function fillNote(kpi: Kpi, text: Localized, item: RankItem): Localized {
  if (!LOCALES.some((locale) => text[locale].includes(NOTE_PLACEHOLDER))) return text;
  const note = driverNote(kpi, item.entry) ?? '–';
  const filled = { ...text };
  for (const locale of LOCALES) filled[locale] = text[locale].replaceAll(NOTE_PLACEHOLDER, note);
  return filled;
}

/**
 * The band of the shown value: its verdict (by increasing `max`, the same
 * rule as `verdictOf`) or, for a `scale` display, its step.
 */
export function bandOf(kpi: Kpi, item: RankItem | undefined): Band | undefined {
  if (!item || !Number.isFinite(item.value)) return undefined;
  const display = displayOf(kpi);
  if (display.kind === 'scale') {
    const steps = display.steps ?? [];
    const index = steps.findIndex((step) => step.value === item.step?.value);
    return index < 0 ? undefined : { index, count: steps.length };
  }
  const verdicts = kpi.verdicts ?? [];
  // A `verdict_driver` (rounded to a whole number) when set; else the shown
  // value: the median rounded like the tile, a whole percent otherwise.
  const driver = kpi.verdict_driver ? item.entry?.drivers[kpi.verdict_driver] : undefined;
  if (kpi.verdict_driver && (typeof driver !== 'number' || !Number.isFinite(driver))) return undefined;
  const value =
    typeof driver === 'number'
      ? round(driver, 0)
      : display.kind === 'value'
        ? round(item.value, kpi.value?.decimals ?? 0)
        : round(item.value, 2);
  const index = verdicts.findIndex((v) => v.max === undefined || v.max === null || value <= v.max);
  if (index < 0) return undefined;
  const band: Band = { index, count: verdicts.length };
  // Between the bounds the verdicts already set: from 0 (or the previous
  // band's max) to this band's max. No position when the bounds are not
  // increasing from 0 (negative values: the felt cold).
  const high = verdicts[index]?.max;
  const low = index === 0 ? 0 : verdicts[index - 1]?.max;
  const open = high === undefined || high === null;
  if (typeof low === 'number' && low >= 0 && (open || high > low)) {
    band.at = open ? index : index + clamp01((value - low) / (high - low));
  }
  return band;
}

const clamp01 = (value: number) => Math.max(0, Math.min(1, value));

/**
 * Whether a tile (solo or ranking) splits its gestures in two: some day has several
 * panels (a whole day and its time slots). Its top half then jumps from day
 * to day (`dayStep`), its bottom half goes through every panel. A KPI shown
 * by whole days only keeps one gesture.
 */
export function splitsDays(panels: readonly DayPanel[]): boolean {
  return new Set(panels.map((p) => p.slot?.skiDay)).size < panels.length;
}

/**
 * The panel a day jump lands on from panel `index`, or `null` when there is
 * none that way. Forward: the first panel of the next day (its whole day,
 * "Dem."). Back: the first panel of the day shown, unless it is already
 * there, then the first panel of the day before (like "previous" on a
 * music player). Panels come day by day (`soloPanels`).
 */
export function dayStep(panels: readonly DayPanel[], index: number, direction: -1 | 1): number | null {
  const day = panels[index]?.slot?.skiDay;
  if (day === undefined) return null;
  const start = panels.findIndex((p) => p.slot?.skiDay === day);
  if (direction === 1) {
    const next = panels.findIndex((p, i) => i > index && p.slot?.skiDay !== day);
    return next < 0 ? null : next;
  }
  if (start < index) return start;
  const before = panels[start - 1]?.slot?.skiDay;
  if (before === undefined) return null;
  return panels.findIndex((p) => p.slot?.skiDay === before);
}

/**
 * The likely range of a `value` KPI for a panel: its `range` drivers
 * (p10 – p90, 8 chances in 10), lowest first; `null` for another display
 * or without both drivers.
 */
export function panelRange(kpi: Kpi, item: RankItem | undefined): { low: number; high: number } | null {
  const display = displayOf(kpi);
  const [lowKey, highKey] = display.kind === 'value' ? (display.range ?? []) : [];
  const drivers = (item?.entry?.drivers ?? {}) as Record<string, unknown>;
  const a = lowKey ? drivers[lowKey] : undefined;
  const b = highKey ? drivers[highKey] : undefined;
  if (typeof a !== 'number' || typeof b !== 'number' || !Number.isFinite(a) || !Number.isFinite(b)) return null;
  return { low: Math.min(a, b), high: Math.max(a, b) };
}

/** One part of a value (tile option `breakdown`): a pillar of the Millésime. */
export interface BreakdownPart {
  driver: string;
  label: Localized;
  value: number;
  /** The part out of `max`, 0..1: the length of its bar. */
  share: number;
  /** Its weight in the value, in % (a KPI param), if given. */
  weight?: number;
  decimals: number;
}

/**
 * The parts of a value, their total, the cap that lowered it below that
 * total, and the value shown (the median scenario's).
 */
export interface Breakdown {
  parts: BreakdownPart[];
  max: number;
  /** What the parts give, before any cap (option `total`). */
  total?: number;
  /** The weighted mean of the parts (all weighted), and the scale bottom it is set on. */
  mean?: number;
  floor?: number;
  /** Set when a cap applied: its level, if known, and why. */
  cap?: { value?: number; reason?: Localized };
  /** The value shown on the tile. */
  value: number;
}

interface BreakdownOption {
  items: { driver: string; weight?: string | null }[];
  max: number;
  total?: string | null;
  floor?: string | null;
  cap?: { driver: string; value?: string | null; reasons: Record<string, Localized> } | null;
}

/**
 * The parts of the resort's value after the tile option `breakdown`
 * (validated by `bluebird validate`: drivers of the KPI, weights its params);
 * `null` without the option or without a value. Parts without a value are
 * left out; the cap shows when the total is higher than the value.
 */
export function breakdownOf(tile: Tile, kpi: Kpi, item: RankItem | undefined): Breakdown | null {
  const option = (tile.options as Record<string, unknown> | undefined)?.breakdown as BreakdownOption | undefined;
  if (!option || !item?.entry || !Number.isFinite(item.value)) return null;
  const drivers = item.entry.drivers as Record<string, unknown>;
  const params = (kpi.params ?? {}) as Record<string, unknown>;
  const parts = option.items.flatMap((part): BreakdownPart[] => {
    const value = drivers[part.driver];
    const meta = kpi.drivers?.[part.driver];
    if (typeof value !== 'number' || !meta) return [];
    const weight = part.weight ? params[part.weight] : undefined;
    return [
      {
        driver: part.driver,
        label: meta.label,
        value,
        share: Math.max(0, Math.min(1, value / option.max)),
        weight: typeof weight === 'number' ? weight : undefined,
        decimals: meta.decimals ?? 0,
      },
    ];
  });
  if (parts.length === 0) return null;
  const result: Breakdown = { parts, max: option.max, value: item.value };
  const total = option.total ? drivers[option.total] : undefined;
  if (typeof total === 'number' && Number.isFinite(total)) result.total = total;
  const weight = parts.reduce((sum, p) => sum + (p.weight ?? 0), 0);
  if (weight > 0 && parts.every((p) => p.weight !== undefined)) {
    result.mean = parts.reduce((sum, p) => sum + p.value * p.weight!, 0) / weight;
  }
  const floor = option.floor ? params[option.floor] : undefined;
  if (typeof floor === 'number') result.floor = floor;
  if (option.cap && result.total !== undefined && result.total > item.value + 1e-9) {
    const reason = drivers[option.cap.driver];
    const level = option.cap.value ? drivers[option.cap.value] : undefined;
    result.cap = {
      value: typeof level === 'number' ? level : undefined,
      reason: typeof reason === 'string' ? option.cap.reasons[reason] : undefined,
    };
  }
  return result;
}

/**
 * The weather scenarios that give the condition, out of all of them
 * (probability × members, rounded); `null` without scenarios (an official
 * value) or for a `value` or `scale` display, whose probability is not what
 * the tile shows.
 */
export function favourableScenarios(kpi: Kpi, item: RankItem | undefined): { count: number; of: number } | null {
  const kind = displayOf(kpi).kind;
  const members = item?.entry?.members ?? 0;
  if (!item || kind === 'value' || kind === 'scale' || members <= 0 || !Number.isFinite(item.value)) return null;
  return { count: Math.round(item.value * members), of: members };
}

/**
 * Effects whose strength grows towards the lowest band: the cold, whose
 * extreme is the lowest felt temperature. The others grow with the value.
 */
const LOW_IS_STRONG = new Set(['cold']);

/**
 * Effects that follow the value itself, between the bounds of the verdict
 * bands: the windsock of the wind rises with the speed shown (0 km/h hangs,
 * the top band's lower bound is fully out), the snow stakes sink with the
 * depth shown (0 cm whole, the top band's lower bound only the tip). The
 * others move band by band.
 */
const FOLLOWS_VALUE = new Set(['wind', 'stake', 'summit_stake']);

/**
 * Strength of a solo tile's effect, 0 (nothing drawn) to 1 (the strongest
 * scene), from the band of the value: the first band of snow (0 cm) draws no
 * snow, the last one a snowstorm; the wind from the value's position along
 * the bands (`Band.at`). `null` without a value.
 */
export function effectStrength(kind: string, band: Band | undefined): number | null {
  if (!band) return null;
  const top = Math.max(1, band.count - 1);
  const position = FOLLOWS_VALUE.has(kind) && band.at !== undefined ? band.at : band.index;
  const rank = LOW_IS_STRONG.has(kind) ? top - position : position;
  return clamp01(rank / top);
}

/**
 * The panels of a solo tile for one resort: every period of its KPI in the
 * payload, not over at `now` and shown by the tile (`periods`), day by day,
 * the whole day first ("Auj."), then its time slots by start time.
 */
export function soloPanels(
  tile: Tile,
  kpi: Kpi,
  payload: MassifDaily,
  stationId: string,
  now: number,
  periods: Period[] = periodsFile.periods,
): SoloPanel[] {
  const refDay = referenceDay(payload, now);
  const wanted = new Set(tilePeriods(tile, [kpi]));
  const dayGrain = new Set(periods.filter((p) => p.native_window).map((p) => p.id));
  const slots: Slot[] = (payload.kpis[kpi.id]?.periods ?? [])
    .filter((p) => wanted.has(p.period_id) && Date.parse(p.end) > now)
    .map((p) => ({ key: p.key, periodId: p.period_id, skiDay: p.ski_day, start: p.start, end: p.end }))
    .sort(
      (a, b) =>
        a.skiDay.localeCompare(b.skiDay) ||
        Number(!dayGrain.has(a.periodId)) - Number(!dayGrain.has(b.periodId)) ||
        Date.parse(a.start) - Date.parse(b.start),
    );
  // Days of the horizon the KPI does not cover (other KPIs do): one empty
  // whole-day panel each, so every tile swipes through the same days.
  const covered = new Set(slots.map((s) => s.skiDay));
  const own = new Set(slots.map((s) => s.key));
  const missing = payloadSlots(payload, now, periods).filter(
    (s) => wanted.has(s.periodId) && dayGrain.has(s.periodId) && !covered.has(s.skiDay),
  );
  for (const slot of missing) slots.push(slot);
  slots.sort(
    (a, b) =>
      a.skiDay.localeCompare(b.skiDay) ||
      Number(!dayGrain.has(a.periodId)) - Number(!dayGrain.has(b.periodId)) ||
      Date.parse(a.start) - Date.parse(b.start),
  );
  const panels: SoloPanel[] = [];
  for (const slot of slots) {
    const time = slotTime(slot, refDay, periods);
    if (!time) continue;
    // A ski area's page reads the ranking with its stations folded into one row.
    const raw = liveView(kpi, payload, slot);
    const view = skiAreaOf(raw.massifId, stationId) ? groupSkiAreas(raw) : raw;
    const index = view.items.findIndex((item) => item.stationId === stationId);
    const item = index >= 0 ? view.items[index] : undefined;
    panels.push({
      key: slot.key,
      slot,
      time,
      view,
      item,
      rank: item && Number.isFinite(item.value) ? index + 1 : null,
      count: view.items.length,
      verdict: verdictOf(kpi, item),
      band: bandOf(kpi, item),
      noData: !own.has(slot.key),
    });
  }
  return panels;
}

/** Every solo tile of a resort, in layout order (tiles without a KPI are dropped). */
export function soloTiles(
  resolved: { tile: Tile; kpis: Kpi[] }[],
  payload: MassifDaily | null,
  stationId: string,
  now: number,
): SoloTile[] {
  return resolved.flatMap(({ tile, kpis }) => {
    const kpi = kpis[0];
    if (!kpi) return [];
    return [{ tile, kpi, panels: payload ? soloPanels(tile, kpi, payload, stationId, now) : [] }];
  });
}

/** Lower case, without accents or punctuation: "Saint-Lary" → "saint lary". */
export function searchKey(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

