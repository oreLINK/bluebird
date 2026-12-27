/* Generated from config/schemas/periods.schema.json by `npm run gen:types`. Do not edit. */

/**
 * Local time a ski day starts: ski day D runs from D day_start to D+1.
 */
export type DayStart = string;
/**
 * Ski days published: 1 = today, 2 = + tomorrow…
 */
export type HorizonDays = number;
/**
 * Ski days with time slots (today, tomorrow); the later days of the horizon only have the day-grain periods (`native_window`).
 */
export type SlotDays = number;
export type Fr = string;
export type En = string;
export type Es = string;
/**
 * Names of the named days ('Aujourd'hui', 'Demain'): [today, …].
 */
export type Days = Localized[];
export type Tone = 'today' | 'tonight' | 'tomorrow' | 'weekend' | 'later';
/**
 * Day cell of the tile time badge on the named days: [today, tomorrow].
 */
export type BadgeDays = BadgeDay[];
/**
 * Colour of a later Monday to Friday.
 */
export type Weekday = 'today' | 'tonight' | 'tomorrow' | 'weekend' | 'later';
/**
 * Colour of a later Saturday or Sunday.
 */
export type Weekend = 'today' | 'tonight' | 'tomorrow' | 'weekend' | 'later';
/**
 * First day offset the cap applies to.
 */
export type FromDay = number;
export type Max = 'low' | 'medium' | 'high';
/**
 * Reliability shown at most from a day on: far forecasts err more often than their scenarios' agreement says (applied to every live KPI in gold).
 */
export type ReliabilityCaps = ReliabilityCap[];
/**
 * @minItems 1
 */
export type Periods = [Period, ...Period[]];
export type Id = string;
export type Start = string;
/**
 * '00:00' after a later start means midnight.
 */
export type End = string;
/**
 * The KPI computes over its own window (e.g. the whole ski day); `start`/`end` then only decide when the period is shown.
 */
export type NativeWindow = boolean;
/**
 * Label per named day: [today, tomorrow], where the period is written out (tile back, screen readers, service status).
 *
 * @minItems 1
 */
export type Labels = [Localized, ...Localized[]];
/**
 * Colour of the moment cell; required with `badge`. Today, a `night` tone shows `badge_tonight` alone ('Cette nuit').
 */
export type Tone1 = ('morning' | 'midday' | 'afternoon' | 'evening' | 'night') | null;

/**
 * Schema of ``config/periods.yaml``.
 */
export interface PeriodsFile {
  day_start?: DayStart;
  horizon_days?: HorizonDays;
  slot_days?: SlotDays;
  days?: Days;
  badge_days?: BadgeDays;
  /**
   * Day cell of the time badge beyond the named days: the date written by the site ('Sam. 16') in a colour for weekdays and one for the weekend.
   */
  badge_later?: BadgeLater | null;
  reliability_caps?: ReliabilityCaps;
  /**
   * Replaces today + a `night` moment on the time badge, in one cell ('Cette nuit').
   */
  badge_tonight?: BadgeDay | null;
  periods: Periods;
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
 * Day cell of the tile time badge: a short label in the colour of the day.
 */
export interface BadgeDay {
  tone: Tone;
  label: Localized;
}
/**
 * Day cell of the time badge on the later days: the short weekday and date ('Sam. 16').
 */
export interface BadgeLater {
  weekday: Weekday;
  weekend: Weekend;
}
/**
 * Highest reliability shown from a day of the horizon on (0 = today).
 */
export interface ReliabilityCap {
  from_day: FromDay;
  max: Max;
}
/**
 * A time slot of the ski day a KPI is computed for (morning, evening…).
 */
export interface Period {
  id: Id;
  start: Start;
  end: End;
  native_window?: NativeWindow;
  labels: Labels;
  /**
   * The period written out on the later days of the horizon (day-grain periods only), with `{day}` for the weekday and day of the month: '{day} soir' gives 'samedi 16 soir'.
   */
  later_label?: Localized | null;
  /**
   * The time slot in a word (Matin, Après-midi…), the legend of the moments in the guide; required for time slots.
   */
  name?: Localized | null;
  /**
   * Short moment cell of the tile time badge, beside the day ('Matin', 'PM'); none for a whole-day period, whose badge shows the day alone.
   */
  badge?: Localized | null;
  tone?: Tone1;
}
