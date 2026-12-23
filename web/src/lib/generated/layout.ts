/* Generated from config/schemas/layout.schema.json by `npm run gen:types`. Do not edit. */

/**
 * scored: pinned tiles, alerts, then by visibility score; layout: pinned tiles, then every other live tile in the order of the layout (`default` or the massif's override), on its first day-grain period; fixed: pinned + fallback.
 */
export type Mode = 'scored' | 'layout' | 'fixed';
/**
 * Live tile of config/tiles.yaml.
 */
export type Tile = string;
/**
 * Period shown (today's, or tomorrow's once today's is over).
 */
export type Period = string;
/**
 * Always first, whatever their score, in this order.
 */
export type Pinned = HomeTile[];
/**
 * Shown after the pinned tiles in `fixed` mode, or when no tile is significant.
 */
export type Fallback = HomeTile[];
/**
 * Most tiles on the home page, pinned included (the page stays short).
 */
export type Limit = number;
/**
 * Stations averaged by the measure.
 */
export type Top = number;
export type Current = number;
export type Next = number;
export type Later = number;
/**
 * Local time, on the ski day clock.
 */
export type From = string;
export type Factor = number;
/**
 * @minItems 1
 */
export type Steps = [RelevanceStep, ...RelevanceStep[]];
export type First = number;
export type Later1 = number;
/**
 * @minItems 1
 */
export type Filters = [string, ...string[]];
export type From1 = string;
export type Factor1 = number;
export type High = number;
export type Medium = number;
export type Low = number;
/**
 * Multiplier for stale values.
 */
export type Stale = number;
/**
 * Share of the place's stations with a value.
 */
export type CoverageMin = number;
/**
 * Multiplier below `coverage_min`.
 */
export type Coverage = number;
export type First1 = number;
export type PerCategory = number;
export type Default = string[];
/**
 * Order of the `solo` tiles on every station page (scope `station`).
 */
export type Station = string[];
/**
 * Default driving time: resorts within it are shown (one of the choices).
 */
export type RadiusMin = number;
/**
 * Driving times the visitor can choose from (minutes, increasing, `radius_min` among them); none: `radius_min` only, no menu.
 */
export type RadiusOptions = number[];
/**
 * Cards of a row (its top), before 'See all' when it is on.
 */
export type PerSection = number;
/**
 * Show 'See all' (every resort of a row) when it has more cards; off: hidden.
 */
export type SeeAll = boolean;
/**
 * Road length over the distance as the crow flies.
 */
export type RoadFactor = number;
/**
 * Mean speed on that road length.
 */
export type SpeedKmh = number;
/**
 * Minutes added to every trip (town, parking).
 */
export type FixedMin = number;
/**
 * Times are rounded to this many minutes.
 */
export type RoundMin = number;
export type Kpi = string;
/**
 * Minutes of driving that cost nothing.
 */
export type FreeMin = number;
/**
 * Beyond `free_min`, one point of the value lost per this many minutes.
 */
export type MinutesPerPoint = number;
/**
 * KPIs whose values explain the choice (chips).
 */
export type Reasons = string[];
/**
 * @minItems 1
 */
export type Origins = [SpotOrigin, ...SpotOrigin[]];
export type Id = string;
export type Fr = string;
export type En = string;
export type Es = string;
export type Lat = number;
export type Lon = number;
/**
 * @minItems 1
 */
export type Sections = [SpotSection, ...SpotSection[]];
export type Id1 = string;
export type Kpi1 = string;
/**
 * value: best value first (the KPI's order); drive: nearest first.
 */
export type Sort = 'value' | 'drive';
export type Icon = string;
/**
 * Colour of the row's title: a gradient from this tone into the text colour (tokens `--section-<tone>`, TILES.md §9 'Section titles').
 */
export type Tone = 'wine' | 'blue' | 'ice' | 'violet' | 'pine' | 'sun' | 'gold';
/**
 * @minItems 1
 * @maxItems 6
 */
export type Families =
  | [AlertFamily]
  | [AlertFamily, AlertFamily]
  | [AlertFamily, AlertFamily, AlertFamily]
  | [AlertFamily, AlertFamily, AlertFamily, AlertFamily]
  | [AlertFamily, AlertFamily, AlertFamily, AlertFamily, AlertFamily]
  | [AlertFamily, AlertFamily, AlertFamily, AlertFamily, AlertFamily, AlertFamily];
export type Id2 = string;
export type Kpi2 = string;
/**
 * Icon name (web/src/components/Icon.svelte).
 */
export type Icon1 = string;
/**
 * Yellow from this quantity (included).
 */
export type Warning = number;
/**
 * Red from this quantity (included).
 */
export type Danger = number;

/**
 * Schema of ``config/layout.yaml``: home page and tile order, optionally per massif.
 */
export interface LayoutFile {
  home?: HomePage;
  default: Default;
  overrides?: Overrides;
  station?: Station;
  /**
   * The Spot page, the site's home (resorts within reach).
   */
  spot?: SpotPage | null;
  /**
   * Alert squares of the Spot and station pages, by family.
   */
  alerts?: Alerts | null;
}
/**
 * Home page: pinned tiles, then tiles ranked by their visibility score.
 */
export interface HomePage {
  mode?: Mode;
  pinned?: Pinned;
  fallback?: Fallback;
  limit?: Limit;
  top?: Top;
  relevance?: HomeRelevance | null;
  reliability?: HomeReliability;
  diversity?: HomeDiversity;
}
/**
 * A tile of the home page (no filter selected), for one of its periods.
 */
export interface HomeTile {
  tile: Tile;
  period: Period;
}
/**
 * Relevance factor of a candidate tile by the time of day (ski day clock).
 */
export interface HomeRelevance {
  slots?: SlotRelevance;
  today: Today;
  tomorrow: TomorrowRelevance;
  early_alerts?: EarlyAlerts | null;
}
/**
 * Relevance of today's time slots: in progress, the next one, the later ones.
 */
export interface SlotRelevance {
  current?: Current;
  next?: Next;
  later?: Later;
}
/**
 * Steps of today's day-grain periods (day, sunset, overnight) by local time.
 */
export interface Today {
  /**
   * @minItems 1
   *
   * This interface was referenced by `Today`'s JSON-Schema definition
   * via the `patternProperty` "^[a-z0-9]+(?:[_-][a-z0-9]+)*$".
   */
  [k: string]: [RelevanceStep, ...RelevanceStep[]];
}
/**
 * From local time `from`, the relevance factor is `factor` (until the next step).
 */
export interface RelevanceStep {
  from: From;
  factor: Factor;
}
/**
 * Relevance of tomorrow's tiles: 0 before the first step, then step x period factor.
 */
export interface TomorrowRelevance {
  steps: Steps;
  slots?: TomorrowSlots;
}
/**
 * Factor of tomorrow's time slots: the first one of the day, the others.
 */
export interface TomorrowSlots {
  first?: First;
  later?: Later1;
}
/**
 * Tomorrow's alerts of these filters show from `from` (before the tomorrow steps).
 */
export interface EarlyAlerts {
  filters: Filters;
  from: From1;
  factor: Factor1;
}
/**
 * Reliability factor: confidence of the top stations, stale data, station coverage.
 */
export interface HomeReliability {
  high?: High;
  medium?: Medium;
  low?: Low;
  stale?: Stale;
  coverage_min?: CoverageMin;
  coverage?: Coverage;
}
/**
 * At most `per_category` tiles of one category among the first `first` ranked tiles.
 */
export interface HomeDiversity {
  first?: First1;
  per_category?: PerCategory;
}
export interface Overrides {
  [k: string]: string[];
}
/**
 * The Spot page (the site's home): the best resorts within reach of a starting point.
 */
export interface SpotPage {
  radius_min: RadiusMin;
  radius_options?: RadiusOptions;
  per_section: PerSection;
  see_all?: SeeAll;
  drive: SpotDrive;
  hero: SpotHero;
  origins: Origins;
  sections: Sections;
}
/**
 * Driving time estimated from the distance as the crow flies (road times come later).
 */
export interface SpotDrive {
  road_factor: RoadFactor;
  speed_kmh: SpeedKmh;
  fixed_min: FixedMin;
  round_min: RoundMin;
}
/**
 * "Ton spot du jour": the best value of `kpi` once the drive is counted.
 */
export interface SpotHero {
  kpi: Kpi;
  free_min: FreeMin;
  minutes_per_point: MinutesPerPoint;
  reasons?: Reasons;
}
/**
 * A starting point offered by the place pill of the Spot page (a city).
 */
export interface SpotOrigin {
  id: Id;
  name: Localized;
  lat: Lat;
  lon: Lon;
}
/**
 * A user-facing string in every supported UI language.
 */
export interface Localized {
  fr: Fr;
  en: En;
  es: Es;
}
/**
 * A row of the Spot page: resorts within reach, by a KPI's value or by driving time.
 */
export interface SpotSection {
  id: Id1;
  kpi: Kpi1;
  sort: Sort;
  icon: Icon;
  tone?: Tone;
  title: Localized;
  subtitle: Localized;
}
/**
 * The alert capsule of the Spot and station pages (README.md "Alerts").
 */
export interface Alerts {
  families: Families;
}
/**
 * A family of alerts: one live KPI compared with two thresholds on the chosen day.
 *
 * The quantity compared is the one the tile shows: the level of a `scale`, the
 * median of a `value` display (rounded as shown), the probability (0..1) of a
 * `percent` or `levels` display. `danger` above `warning` = the higher the
 * worse; below it = the lower the worse (a cold).
 */
export interface AlertFamily {
  id: Id2;
  kpi: Kpi2;
  icon: Icon1;
  name: Localized1;
  warning: Warning;
  danger: Danger;
  say: AlertTexts;
}
/**
 * Full name: the alert capsule, the alerts window and the accessible labels.
 */
export interface Localized1 {
  fr: Fr;
  en: En;
  es: Es;
}
/**
 * The sentence of an alert family at each level, in every language.
 */
export interface AlertTexts {
  none: Localized;
  warning: Localized;
  danger: Localized;
}
