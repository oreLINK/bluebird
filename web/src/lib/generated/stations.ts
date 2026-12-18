/* Generated from config/schemas/stations.schema.json by `npm run gen:types`. Do not edit. */

export type GroomingEnd = string;
export type LiftsOpen = string;
export type Id = string;
export type Name = string;
export type SkiAreas = SkiArea[];
export type Id1 = string;
export type Name1 = string;
/**
 * Compact name displayed in the tiles; defaults to `name`.
 */
export type ShortName = string | null;
export type Lat = number;
export type Lon = number;
export type Base = number;
export type Summit = number;
/**
 * Defaults to the base/summit average.
 */
export type Mid = number | null;
/**
 * Dominant slope aspects.
 */
export type Aspects = ('N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW')[];
/**
 * Overrides the default.
 */
export type GroomingEnd1 = string | null;
/**
 * Overrides the default.
 */
export type LiftsOpen1 = string | null;
export type Website = string | null;
export type Enabled = boolean;
/**
 * Sub-massif of the station (`zones` of config/massifs.yaml).
 */
export type Zone = string | null;
/**
 * Linked ski area it belongs to (`ski_areas` of its file).
 */
export type SkiArea1 = string | null;
export type Id2 = string;
/**
 * Place of the camera, e.g. 'Les Crêtes'.
 */
export type Name2 = string;
export type Position = 'summit' | 'slopes' | 'village' | 'nordic';
/**
 * Metres.
 */
export type Elevation1 = number | null;
/**
 * Company that streams the webcam.
 */
export type Provider = 'skaping';
/**
 * Official page of the webcam, opened in a new tab.
 */
export type Url = string;
/**
 * Live webcams, linked from the tiles (`webcam` rule).
 */
export type Webcams = Webcam[];
/**
 * Other countries a cross-border ski area reaches (ISO 3166-1 alpha-2), shown as extra flags on the station page and in the search; the zone gives the first one.
 */
export type Countries = string[];
/**
 * Number of the Météo-France avalanche massif the station belongs to (its avalanche bulletin, KPI `avalanche_risk`); none for a resort without a French bulletin.
 */
export type AvalancheMassif = number | null;
export type Stations = Station[];

/**
 * Schema of ``config/stations/<massif>.yaml``.
 */
export interface StationsFile {
  defaults?: StationDefaults;
  ski_areas?: SkiAreas;
  stations: Stations;
}
/**
 * Values applied to every station of the file unless it overrides them.
 */
export interface StationDefaults {
  grooming_end?: GroomingEnd;
  lifts_open?: LiftsOpen;
}
/**
 * A linked ski area spanning several stations (Les 3 Vallées, Portes du Soleil…),
 * level 3 of the massif bar; its stations may sit in several zones or countries.
 */
export interface SkiArea {
  id: Id;
  name: Name;
}
/**
 * A ski resort.
 */
export interface Station {
  id: Id1;
  name: Name1;
  short_name?: ShortName;
  lat: Lat;
  lon: Lon;
  elevation: Elevation;
  aspects?: Aspects;
  grooming_end?: GroomingEnd1;
  lifts_open?: LiftsOpen1;
  website?: Website;
  enabled?: Enabled;
  zone?: Zone;
  ski_area?: SkiArea1;
  webcams?: Webcams;
  countries?: Countries;
  avalanche_massif?: AvalancheMassif;
}
/**
 * Elevations of a ski area, in metres.
 */
export interface Elevation {
  base: Base;
  summit: Summit;
  mid?: Mid;
}
/**
 * A live webcam of a station, linked from its tiles (the image itself is never shown).
 */
export interface Webcam {
  id: Id2;
  name: Name2;
  position: Position;
  elevation?: Elevation1;
  provider: Provider;
  url: Url;
}
