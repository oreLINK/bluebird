/* Generated from config/schemas/pages.schema.json by `npm run gen:types`. Do not edit. */

export type Repository = string;
/**
 * Ids of the docs of the Docs section, in order.
 */
export type Docs = string[];
/**
 * Ids of the pages listed in the Menu view, in order.
 */
export type Pages = string[];
/**
 * Also its address (/<id>/), like a page.
 */
export type Id = string;
export type Fr = string;
export type En = string;
export type Es = string;
/**
 * Offered once on the first visit (a discreet prompt at the bottom), with Skip and a last button that closes it. At most one doc.
 */
export type FirstVisit = boolean;
/**
 * The title of every page but the last starts with its step number (1., 2.…).
 */
export type Numbered = boolean;
/**
 * @maxItems 12
 */
export type Pages1 =
  | []
  | [DocPage]
  | [DocPage, DocPage]
  | [DocPage, DocPage, DocPage]
  | [DocPage, DocPage, DocPage, DocPage]
  | [DocPage, DocPage, DocPage, DocPage, DocPage]
  | [DocPage, DocPage, DocPage, DocPage, DocPage, DocPage]
  | [DocPage, DocPage, DocPage, DocPage, DocPage, DocPage, DocPage]
  | [DocPage, DocPage, DocPage, DocPage, DocPage, DocPage, DocPage, DocPage]
  | [DocPage, DocPage, DocPage, DocPage, DocPage, DocPage, DocPage, DocPage, DocPage]
  | [DocPage, DocPage, DocPage, DocPage, DocPage, DocPage, DocPage, DocPage, DocPage, DocPage]
  | [
      DocPage,
      DocPage,
      DocPage,
      DocPage,
      DocPage,
      DocPage,
      DocPage,
      DocPage,
      DocPage,
      DocPage,
      DocPage
    ]
  | [
      DocPage,
      DocPage,
      DocPage,
      DocPage,
      DocPage,
      DocPage,
      DocPage,
      DocPage,
      DocPage,
      DocPage,
      DocPage,
      DocPage
    ];
export type Id1 = string;
/**
 * What the site draws above the title, from the real tile parts and today's data where it can (web/src/docs/DocVisual.svelte).
 */
export type Visual =
  | 'logo'
  | 'kpi_questions'
  | 'ranking_tile'
  | 'spot_hero'
  | 'alert_squares'
  | 'station_tiles'
  | 'millesime'
  | 'tile_swipe'
  | 'favorites'
  | 'privacy'
  | 'tile_kinds'
  | 'tile_front'
  | 'tile_formats'
  | 'time_badges'
  | 'ranking_list'
  | 'tile_back'
  | 'solo_facts'
  | 'certified'
  | 'tile_signs'
  | 'install';
/**
 * Tiles (config/tiles.yaml) a visual draws: ranking or station tiles.
 */
export type Tiles = string[];
/**
 * Live KPIs a visual draws (kpi_questions).
 */
export type Kpis = string[];
/**
 * A numbered list instead of the text; the numbers answer the visual's marks.
 */
export type Steps = Localized[];
/**
 * bar: the browser's toolbar (`edge`, `items`, `target`); sheet: a menu rising from the bottom; popup: a menu under the top right corner (`rows`); ios_add: the iOS 'Add to Home Screen' sheet; android_add: an Android dialog (`title`, `button`); home: the home screen with the Bluebird icon.
 */
export type Kind = 'bar' | 'sheet' | 'popup' | 'ios_add' | 'android_add' | 'home';
export type Edge = 'top' | 'bottom';
export type Items = (
  | 'addr'
  | 'back'
  | 'more'
  | 'kebab'
  | 'menu'
  | 'share'
  | 'tabs'
  | 'home'
  | 'add'
  | 'star'
  | 'copy'
  | 'book'
  | 'install'
)[];
export type Target =
  | (
      | 'addr'
      | 'back'
      | 'more'
      | 'kebab'
      | 'menu'
      | 'share'
      | 'tabs'
      | 'home'
      | 'add'
      | 'star'
      | 'copy'
      | 'book'
      | 'install'
    )
  | null;
export type Icon =
  | 'addr'
  | 'back'
  | 'more'
  | 'kebab'
  | 'menu'
  | 'share'
  | 'tabs'
  | 'home'
  | 'add'
  | 'star'
  | 'copy'
  | 'book'
  | 'install';
/**
 * The item to tap, ringed. One per menu.
 */
export type Target1 = boolean;
export type Rows = InstallRow[];
export type Id2 = 'ios' | 'android';
/**
 * @minItems 1
 */
export type Browsers = [DocBrowser, ...DocBrowser[]];
/**
 * Detected from the visitor's browser (web/src/lib/docs.ts `detectDevice`).
 */
export type Id3 = 'safari' | 'chrome' | 'firefox' | 'edge' | 'samsung';
/**
 * Its brand name, the same in every language.
 */
export type Name = string;
/**
 * @minItems 1
 * @maxItems 12
 */
export type Pages2 =
  | [DocPage]
  | [DocPage, DocPage]
  | [DocPage, DocPage, DocPage]
  | [DocPage, DocPage, DocPage, DocPage]
  | [DocPage, DocPage, DocPage, DocPage, DocPage]
  | [DocPage, DocPage, DocPage, DocPage, DocPage, DocPage]
  | [DocPage, DocPage, DocPage, DocPage, DocPage, DocPage, DocPage]
  | [DocPage, DocPage, DocPage, DocPage, DocPage, DocPage, DocPage, DocPage]
  | [DocPage, DocPage, DocPage, DocPage, DocPage, DocPage, DocPage, DocPage, DocPage]
  | [DocPage, DocPage, DocPage, DocPage, DocPage, DocPage, DocPage, DocPage, DocPage, DocPage]
  | [
      DocPage,
      DocPage,
      DocPage,
      DocPage,
      DocPage,
      DocPage,
      DocPage,
      DocPage,
      DocPage,
      DocPage,
      DocPage
    ]
  | [
      DocPage,
      DocPage,
      DocPage,
      DocPage,
      DocPage,
      DocPage,
      DocPage,
      DocPage,
      DocPage,
      DocPage,
      DocPage,
      DocPage
    ];
/**
 * Instead of `pages`: pages per platform and browser, with a toggle for each; the doc opens on the visitor's own phone and browser.
 */
export type Platforms = DocPlatform[];
export type Docs1 = Doc[];
/**
 * Also the address of the page (/<id>/). Not one of the paths the site keeps: stations, favorites, search, menu, kpi, data, assets.
 */
export type Id4 = string;
/**
 * @minItems 1
 */
export type Sections = [PageSection, ...PageSection[]];
export type Id5 = string;
export type Paragraphs = Localized[];
/**
 * https:// address (opened in a new tab) or mailto: link (the mail app).
 */
export type Url = string;
export type Links = PageLink[];
/**
 * Content generated by the site after the paragraphs: data_sources lists the attribution of every enabled source (config/sources.yaml); photo_credits lists every banner photo credit (web/src/assets/photos/credits.yaml); local_data lists the settings stored on the device and a button to delete them; audience_choice is the toggle that stops the audience measurement on the device; service_* show the status of the last refresh (diamond/status.json): summary, data sources, transformations, KPIs, tiles of the current massif.
 */
export type Block =
  | (
      | 'data_sources'
      | 'photo_credits'
      | 'local_data'
      | 'audience_choice'
      | 'service_summary'
      | 'service_sources'
      | 'service_transforms'
      | 'service_kpis'
      | 'service_tiles'
    )
  | null;
export type Pages3 = Page[];

/**
 * Schema of ``config/pages.yaml``: the Menu view's links, the docs and the pages.
 */
export interface PagesFile {
  menu: MenuLinks;
  docs?: Docs1;
  pages: Pages3;
}
/**
 * The Menu view of the site: its docs, the pages it lists, then the source repository.
 */
export interface MenuLinks {
  repository: Repository;
  docs?: Docs;
  pages: Pages;
}
/**
 * A doc of the Menu view: pages swiped one by one, all drawn on the same model.
 */
export interface Doc {
  id: Id;
  title: Localized;
  first_visit?: FirstVisit;
  numbered?: Numbered;
  pages?: Pages1;
  platforms?: Platforms;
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
 * One page of a doc: a visual, a title, then a short text or a numbered list.
 */
export interface DocPage {
  id: Id1;
  visual: Visual;
  tiles?: Tiles;
  kpis?: Kpis;
  title: Localized;
  text?: Localized | null;
  steps?: Steps;
  /**
   * The phone screen drawn by the `install` visual (only).
   */
  screen?: InstallScreen | null;
}
/**
 * The phone screen of one step of the `install` visual (web/src/docs/DocInstall.svelte).
 */
export interface InstallScreen {
  kind: Kind;
  edge?: Edge;
  items?: Items;
  target?: Target;
  rows?: Rows;
  title?: Localized | null;
  button?: Localized | null;
}
/**
 * One item of a browser menu drawn by the `install` visual.
 */
export interface InstallRow {
  icon: Icon;
  label: Localized1;
  target?: Target1;
}
/**
 * A user-facing string in every supported UI language.
 */
export interface Localized1 {
  fr: Fr;
  en: En;
  es: Es;
}
/**
 * A platform of a doc that depends on the visitor's phone (`platforms`).
 */
export interface DocPlatform {
  id: Id2;
  name: Localized;
  browsers: Browsers;
}
/**
 * The pages of a doc for one browser of a platform.
 */
export interface DocBrowser {
  id: Id3;
  name: Name;
  pages: Pages2;
}
/**
 * A full-window page opened over the site (about, legal notice…).
 */
export interface Page {
  id: Id4;
  title: Localized;
  sections: Sections;
}
/**
 * A titled section of a page: paragraphs, links and/or a built-in block.
 */
export interface PageSection {
  id: Id5;
  title: Localized;
  paragraphs?: Paragraphs;
  links?: Links;
  block?: Block;
}
/**
 * An external link listed in a page section.
 */
export interface PageLink {
  label: Localized;
  url: Url;
}
