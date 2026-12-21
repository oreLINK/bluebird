/* Generated from config/schemas/massifs.schema.json by `npm run gen:types`. Do not edit. */

/**
 * @minItems 1
 */
export type Continents = [Continent, ...Continent[]];
export type Id = string;
export type Fr = string;
export type En = string;
export type Es = string;
export type Id1 = string;
/**
 * Its continent (`continents` of config/massifs.yaml).
 */
export type Continent1 = string;
export type Timezone = string;
export type Enabled = boolean;
/**
 * Sort order in the site menu.
 */
export type Order = number;
/**
 * [min_lon, min_lat, max_lon, max_lat]
 *
 * @minItems 4
 * @maxItems 4
 */
export type Bbox = [number, number, number, number];
/**
 * Relative ridge heights (0..1), west to east, for the banner illustrations.
 */
export type Skyline = number[];
export type Massifs = Massif[];

/**
 * Schema of ``config/massifs.yaml``.
 */
export interface MassifsFile {
  continents: Continents;
  massifs: Massifs;
}
/**
 * A continent: the level between the world and the massifs (Monde > Continent >
 * Massif > Domaine > Station).
 */
export interface Continent {
  id: Id;
  name: Localized;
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
 * A mountain range grouping several stations.
 */
export interface Massif {
  id: Id1;
  name: Localized;
  continent: Continent1;
  timezone?: Timezone;
  enabled?: Enabled;
  order?: Order;
  bbox: Bbox;
  skyline?: Skyline;
}
