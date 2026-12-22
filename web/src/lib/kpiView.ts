/**
 * One view of a KPI for the tiles, whatever its kind (unit-tested).
 *
 *   live        probabilities for one period (this evening, tomorrow morning…),
 *               from the refreshed payload (`diamond/<massif>/latest.json`,
 *               fetched at runtime);
 *   season  values over a closed season, from a Rewind payload
 *               (`config/rewind/<id>/<massif>.json`, bundled at build time).
 *
 * Tiles only read a KpiView: every tile type works for both kinds, and a new
 * kind of data only needs a new builder here. The Rewind of a season KPI
 * is found from config/rewinds.yaml, so tiles need no Rewind option.
 *
 * A live KPI is shown as its `display` says (config/kpis.yaml): `percent`
 * (the probability, optionally with a `note` driver such as the sunset time),
 * `value` (the median of the scenarios, from a driver, with an optional band
 * label such as the wind chill risk), `levels` (Oui / Possible / Non from
 * the probability) or `scale` (a level of an official scale, from a driver,
 * coloured by its step: the avalanche danger 1 to 5). The ranking order comes
 * from the pipeline.
 */
import {
  type DiamondRewind,
  type Kpi,
  type Rewind,
  type SiteSkiArea,
  type SiteStation,
  siteSkiAreas,
  siteStations,
  stationCountries,
} from './config';
import { HOME_COUNTRY, flagOf } from './geoLevels';
import type { MassifDaily, RankingEntry, StationInfo } from './data';
import type { Slot } from './periods';
import { formatDriver, formatPercent } from './format';
import { type Locale, pickLocalized } from './i18n/core';
import type { DisplayBand, KpiDisplay, Localized, ScaleStep } from './generated/kpis';

/** Medal tone of a value band (`tone` in config/kpis.yaml). */
export type BandTone = NonNullable<DisplayBand['tone']>;

export type Reliability = RankingEntry['reliability'];

export interface ViewSource {
  id: string;
  name: string;
  url: string;
  license?: string | null;
}

/**
 * The sources a tile cites on its back: only those of its KPI (`source_ids`
 * of the payload KPI, derived from its aggregator by the pipeline). A payload
 * older than `source_ids`, or a KPI without data, cites every source.
 */
export function kpiSources(all: ViewSource[], ids: readonly string[] | undefined): ViewSource[] {
  if (!ids?.length) return all;
  return all.filter((source) => ids.includes(source.id));
}

/** One ranked station. */
export interface RankItem {
  stationId: string;
  /** Probability (0..1) for live KPIs; value in the KPI unit for season KPIs. */
  value: number;
  /**
   * Length of the bar, 0..1: the probability; for season KPIs the value
   * over `value.max` (config/kpis.yaml, e.g. 100 for a percentage), or over
   * the highest value of the ranking when no maximum is set (also when the
   * ranking is ascending, e.g. fewest white days first).
   */
  share: number;
  /** Live only: how much the ensemble scenarios agree. */
  reliability?: Reliability;
  /** Live only: the full entry, for the station details. */
  entry?: RankingEntry;
  /** Small text next to the value: a band label ("risque modéré") or a note driver ("17:41"). */
  note?: Localized | string;
  /** `scale` display only: the step of the value (its tone colours the odds button and the pill). */
  step?: ScaleStep;
  /** `value` display only: the `tone` of the value's band (a medal: `data-band`, styles/base.css). */
  tone?: BandTone;
  /**
   * A ski area's row (`groupSkiAreas`): `stationId` is then the area's id, the
   * value and the rest those of the station standing for it (`via`).
   */
  area?: AreaRow;
}

/** The stations of a ski area folded under its row of a ranking. */
export interface AreaRow {
  /** The station whose value stands for the area (`domain` of the KPI: max or min). */
  via: string;
  /** Every station of the area, in ranking order. */
  members: RankItem[];
}

interface ViewBase {
  kpi: Kpi;
  massifId: string;
  items: RankItem[];
  stations: Record<string, StationInfo>;
  timezone: string;
  sources: ViewSource[];
  /** ISO datetime the data was computed; empty when there is no data yet. */
  generatedAt: string;
}

export interface LiveView extends ViewBase {
  kind: 'live';
  ranking: RankingEntry[];
  /** YYYY-MM-DD: ski day of the period shown. */
  forecastDate: string;
  /** The period shown; `null` reads no period (no ranking). */
  slot: Slot | null;
  /** The values were computed by an earlier refresh than the payload (the KPI failed since). */
  stale: boolean;
}

export interface SeasonView extends ViewBase {
  kind: 'season';
  rewind: Rewind;
  /** Unit of the values (from the payload, else config/kpis.yaml). */
  unit: string;
}

export type KpiView = LiveView | SeasonView;

/** The display of a KPI, `percent` when not configured. */
export function displayOf(kpi: Kpi): KpiDisplay & { kind: 'percent' | 'value' | 'levels' | 'scale' } {
  return { ...kpi.display, kind: kpi.display?.kind ?? 'percent' };
}

/** The band a value falls in (bands sorted by `max`, the last without). */
export function bandAt(display: KpiDisplay, value: number): DisplayBand | undefined {
  return display.bands?.find((band) => band.max === undefined || band.max === null || value <= band.max);
}

/** Label of the band a value falls in. */
export function bandOf(display: KpiDisplay, value: number): Localized | undefined {
  return bandAt(display, value)?.label;
}

/** A band of a `value` display with its bounds as shown: `low` is absent for the first band, `high` for an open last one. */
export interface BandRange {
  band: DisplayBand;
  low?: number;
  high?: number;
  /** The KPI's sentence for that band (`verdicts` with the same `max`), if any. */
  verdict?: Localized;
}

/**
 * The bands of a `value` display whose bands carry a medal `tone` (the crus
 * of the Millésime), best first, each with its bounds at the shown decimals
 * (7 – 8,4) and its sentence: the "?" explains what each band means. Empty
 * for another display or bands without tones.
 */
export function bandRanges(kpi: Kpi): BandRange[] {
  const display = displayOf(kpi);
  const bands = display.kind === 'value' ? (display.bands ?? []) : [];
  if (!bands.some((band) => band.tone)) return [];
  const step = 10 ** -(kpi.value?.decimals ?? 0);
  const top = kpi.value?.max ?? undefined;
  const ranges = bands.map((band, i): BandRange => {
    const previous = bands[i - 1]?.max;
    const max = band.max ?? undefined;
    const verdict = kpi.verdicts?.find((v) => (v.max ?? undefined) === max)?.text;
    return {
      band,
      low: typeof previous === 'number' ? round(previous + step, 6) : undefined,
      high: max ?? top,
      verdict,
    };
  });
  return kpi.order === 'asc' ? ranges : ranges.reverse();
}

/** Label of the level of a probability (levels sorted by decreasing `min`). */
export function levelOf(display: KpiDisplay, probability: number): Localized | undefined {
  return display.levels?.find((level) => probability >= level.min)?.label;
}

/** The step of a `scale` value (steps sorted by increasing `value`), if any. */
export function stepOf(display: KpiDisplay, value: number): ScaleStep | undefined {
  return display.steps?.find((step) => step.value === value);
}

/** Highest step of a `scale` display (the full bar), 0 without steps. */
export function scaleMax(display: KpiDisplay): number {
  return Math.max(0, ...(display.steps ?? []).map((step) => step.value));
}

const round = (value: number, decimals: number) => Number(value.toFixed(decimals));

function liveItems(kpi: Kpi, ranking: RankingEntry[]): RankItem[] {
  const display = displayOf(kpi);
  if (display.kind === 'scale' && display.driver) {
    const driver = display.driver;
    const max = scaleMax(display);
    return ranking.map((entry) => {
      const value = entry.drivers[driver];
      const known = typeof value === 'number';
      return {
        stationId: entry.station_id,
        value: known ? value : Number.NaN,
        share: known && max > 0 ? Math.max(0, Math.min(1, value / max)) : 0,
        reliability: entry.reliability,
        entry,
        step: known ? stepOf(display, value) : undefined,
      };
    });
  }
  if (display.kind === 'value' && display.driver) {
    const driver = display.driver;
    const decimals = kpi.value?.decimals ?? 0;
    const raw = (entry: RankingEntry) => entry.drivers[driver];
    const values = ranking.map(raw).filter((v): v is number => typeof v === 'number');
    const extreme = kpi.order === 'asc' ? Math.min(0, ...values) : Math.max(0, ...values);
    const full = kpi.value?.max ?? extreme;
    return ranking.map((entry) => {
      const value = raw(entry);
      const known = typeof value === 'number';
      const band = known ? bandAt(display, round(value, decimals)) : undefined;
      return {
        stationId: entry.station_id,
        value: known ? value : Number.NaN,
        share: known && full !== 0 ? Math.max(0, Math.min(1, value / full)) : 0,
        reliability: entry.reliability,
        entry,
        note: band?.label,
        tone: band?.tone ?? undefined,
      };
    });
  }
  return ranking.map((entry) => ({
    stationId: entry.station_id,
    value: entry.probability,
    share: entry.probability,
    reliability: entry.reliability,
    entry,
    note: driverNote(kpi, entry),
  }));
}

/**
 * The KPI's `note` driver as a sentence writes it (`{note}` of the verdicts,
 * lib/stationPage.ts): a text as is ("17:49"), a number rounded to a whole
 * one with its unit and a real minus sign ("−3 °C", "45 km/h"), a plus sign
 * on a warm temperature ("+6 °C"); undefined when the entry has none.
 */
export function driverNote(kpi: Kpi, entry: RankingEntry | undefined): string | undefined {
  const id = displayOf(kpi).note;
  const raw = id && entry ? entry.drivers[id] : undefined;
  if (typeof raw === 'string') return raw || undefined;
  if (typeof raw !== 'number' || !Number.isFinite(raw) || !id) return undefined;
  const value = Math.round(raw);
  const unit = kpi.drivers?.[id]?.unit;
  const sign = value < 0 ? '\u2212' : unit === '°C' && value > 0 ? '+' : '';
  const text = `${sign}${Math.abs(value)}`;
  return unit ? `${text}\u00a0${unit}` : text;
}

/** Keeps the entries of the chosen place (lib/geoLevels.ts); `null` keeps them all. */
const within = <T extends { station_id: string }>(entries: T[], only: Set<string> | null): T[] =>
  only ? entries.filter((e) => only.has(e.station_id)) : entries;

export function liveView(
  kpi: Kpi,
  payload: MassifDaily,
  slot: Slot | null = null,
  only: Set<string> | null = null,
): LiveView {
  const period = slot ? payload.kpis[kpi.id]?.periods.find((p) => p.key === slot.key) : undefined;
  const ranking = within(period?.ranking ?? [], only);
  return {
    kind: 'live',
    kpi,
    massifId: payload.massif_id,
    ranking,
    forecastDate: slot?.skiDay ?? payload.forecast_date,
    slot,
    stale: period ? Date.parse(period.generated_at) < Date.parse(payload.generated_at) : false,
    items: liveItems(kpi, ranking),
    stations: payload.stations,
    timezone: payload.timezone,
    sources: kpiSources(payload.sources, payload.kpis[kpi.id]?.source_ids),
    generatedAt: period?.generated_at ?? payload.generated_at,
  };
}

/**
 * The ranking of a live view with each ski area (domaine) as one row in
 * place of its stations: the value of the station picked by the KPI's
 * `domain` (`max` by default: the best of an asset or the worst of a danger;
 * `min`: the best of a nuisance), at that station's place, its stations folded
 * under it (`area`). An area needs two stations ranked; the area's name goes
 * into `stations` so every tile part reads it like a station's.
 */
export function groupSkiAreas(
  view: LiveView,
  areas: SiteSkiArea[] = siteSkiAreas,
  list: SiteStation[] = siteStations,
): LiveView {
  const areaOf = new Map(
    list.filter((s) => s.massifId === view.massifId && s.skiArea).map((s) => [s.id, s.skiArea as string]),
  );
  const groups = new Map<string, RankItem[]>();
  for (const item of view.items) {
    const area = areaOf.get(item.stationId);
    if (area) groups.set(area, [...(groups.get(area) ?? []), item]);
  }
  const lowest = view.kpi.domain === 'min';
  const standing = new Map<RankItem, string>();
  for (const [area, members] of groups) {
    if (members.length < 2 || !areas.some((a) => a.massifId === view.massifId && a.id === area)) continue;
    const known = members.filter((m) => Number.isFinite(m.value));
    const pick = known.reduce<RankItem | undefined>(
      (best, m) => (!best || (lowest ? m.value < best.value : m.value > best.value) ? m : best),
      undefined,
    );
    standing.set(pick ?? (members[0] as RankItem), area);
  }
  if (standing.size === 0) return view;
  const grouped = new Set(standing.values());
  const stations = { ...view.stations };
  const items: RankItem[] = [];
  for (const item of view.items) {
    const area = standing.get(item);
    if (area) {
      const info = areas.find((a) => a.massifId === view.massifId && a.id === area);
      const via = view.stations[item.stationId];
      if (via && info) stations[area] = { ...via, id: area, name: info.name, short_name: info.shortName };
      items.push({ ...item, stationId: area, area: { via: item.stationId, members: groups.get(area) ?? [] } });
    } else if (!grouped.has(areaOf.get(item.stationId) ?? '')) {
      items.push(item);
    }
  }
  return { ...view, items, stations };
}

/** The stations of a ranking, a ski area counting its stations. */
export function stationCount(items: RankItem[]): number {
  return items.reduce((n, item) => n + (item.area?.members.length ?? 1), 0);
}

export function seasonView(
  kpi: Kpi,
  rewind: Rewind,
  massifId: string,
  payload: DiamondRewind | undefined,
  only: Set<string> | null = null,
): SeasonView {
  const ranking = within(payload?.kpis[kpi.id]?.ranking ?? [], only);
  const full = kpi.value?.max ?? Math.max(0, ...ranking.map((e) => e.value));
  return {
    kind: 'season',
    kpi,
    rewind,
    massifId,
    unit: payload?.kpis[kpi.id]?.unit ?? kpi.value?.unit ?? '',
    items: ranking.map((entry) => ({
      stationId: entry.station_id,
      value: entry.value,
      share: full > 0 ? Math.max(0, Math.min(1, entry.value / full)) : 0,
    })),
    stations: payload?.stations ?? {},
    timezone: payload?.timezone ?? 'UTC',
    sources: kpiSources(payload?.sources ?? [], payload?.kpis[kpi.id]?.source_ids),
    generatedAt: payload?.generated_at ?? '',
  };
}

/** The Rewind a season KPI belongs to (config/rewinds.yaml `kpis`). */
export function rewindOfKpi(kpiId: string, rewinds: Rewind[]): Rewind | undefined {
  return rewinds.find((r) => r.kpis.includes(kpiId));
}

/**
 * The value of an item as displayed: "82 %", "4 cm", "−24 °C", "Oui" (live,
 * after its `display`), "4,43 m" / "46 h" / "12 jours", "1 jour" (season;
 * `value.unit_label` / `unit_label_one` when the unit depends on the language).
 */
export function itemLabel(view: KpiView, item: RankItem, locale: Locale): string {
  if (view.kind === 'live') {
    const display = displayOf(view.kpi);
    if (display.kind === 'levels') {
      return pickLocalized(levelOf(display, item.value), locale) || formatPercent(item.value, locale);
    }
    if (display.kind === 'percent') return formatPercent(item.value, locale);
    if (!Number.isFinite(item.value)) return '—';
    if (display.kind === 'scale') return String(item.value);
  }
  const spec = view.kpi.value;
  const singular = new Intl.PluralRules(locale).select(item.value) === 'one';
  const unit =
    (singular ? spec?.unit_label_one?.[locale] : undefined) ??
    spec?.unit_label?.[locale] ??
    (view.kind === 'season' ? view.unit : spec?.unit);
  return formatDriver(item.value, locale, unit, spec?.decimals ?? 0) ?? '';
}

/** The small text next to an item's value ("risque modéré", "17:41"), or "". */
export function itemNote(item: RankItem, locale: Locale): string {
  if (item.note === undefined) return '';
  return typeof item.note === 'string' ? item.note : pickLocalized(item.note, locale);
}

/** Whether a view shows probabilities (and so can show decimal odds). */
export function showsPercent(view: KpiView): boolean {
  return view.kind === 'live' && displayOf(view.kpi).kind === 'percent';
}

/**
 * Name shown in the tiles: the short name, with its country's flag for a
 * resort abroad (🇪🇸 Baqueira). `countries` maps station ids to ISO codes.
 */
export function shortName(
  view: KpiView,
  stationId: string,
  countries: Map<string, string> = stationCountries,
): string {
  const station = view.stations[stationId];
  const name = station?.short_name ?? station?.name ?? stationId;
  const country = countries.get(stationId) ?? HOME_COUNTRY;
  return country === HOME_COUNTRY ? name : `${flagOf(country)} ${name}`;
}

/** Full official name, without flag (accessible labels, station details). */
export function fullName(view: KpiView, stationId: string): string {
  return view.stations[stationId]?.name ?? stationId;
}

/**
 * The view of a tile's KPI: season KPIs read their Rewind payload (always
 * available, bundled); live KPIs need the refreshed payload and the period of
 * the tile, so `null` means "not loaded yet" (the tile shows its placeholder).
 * `only` restricts the ranking to the chosen place (département, linked area):
 * ranks, bars and the reliability index then describe those stations only.
 */
export function viewFor(
  kpi: Kpi | undefined,
  massifId: string,
  live: MassifDaily | null,
  rewinds: Rewind[],
  rewindPayload: (rewindId: string, massifId: string) => DiamondRewind | undefined,
  slot: Slot | null = null,
  only: Set<string> | null = null,
): KpiView | null {
  if (!kpi) return null;
  if (kpi.kind === 'season') {
    const rewind = rewindOfKpi(kpi.id, rewinds);
    const payload = rewind ? rewindPayload(rewind.id, massifId) : undefined;
    return rewind ? seasonView(kpi, rewind, massifId, payload, only) : null;
  }
  return live ? liveView(kpi, live, slot, only) : null;
}
