/**
 * Addresses of the site (pure, tested). Every view has a real path under the
 * site base (`import.meta.env.BASE_URL`: `/bluebird/` on GitHub Pages, `/`
 * locally), and each path has its own prerendered `index.html` at build time
 * (scripts/prerender-routes.mjs), so a shared link or a refresh answers 200.
 *
 *   home      {base}                                the Spot page (default)
 *   kpi       {base}kpi/                            the KPI view (rankings)
 *   stations  {base}stations/                       the list of resorts (under Menu)
 *   favorites {base}favorites/                      the favourite resorts (under Menu)
 *   station   {base}stations/{massif}/{station}/    one resort
 *             {base}stations/{massif}/{area}/{station}/  one resort of a
 *                                                   ski area (domaine)
 *   area      {base}stations/{massif}/{area}/       a ski area and its resorts
 *   search    {base}search/                         search everything
 *   menu      {base}menu/                           settings and pages
 *   page      {base}{page}/                         a page of config/pages.yaml,
 *                                                   shown in a sheet over a view
 *
 * Paths always end with a slash (GitHub Pages serves `<dir>/index.html` there
 * and redirects the bare form). `#<page>` links of the former hash router are
 * still read (`pageFromHash`) and rewritten to the page path.
 */

export type Route =
  | { kind: 'home' }
  | { kind: 'kpi' }
  | { kind: 'stations' }
  | { kind: 'favorites' }
  | { kind: 'station'; massif: string; station: string; area?: string }
  | { kind: 'area'; massif: string; area: string }
  | { kind: 'search' }
  | { kind: 'menu' }
  | { kind: 'page'; page: string };

export const HOME: Route = { kind: 'home' };
export const KPI: Route = { kind: 'kpi' };

/** Tabs of the bottom bar and the side rail (components/AppNav.svelte). */
export type NavTab = 'spot' | 'kpi' | 'search' | 'menu';

export const TAB_ROUTES: Record<NavTab, Route> = {
  spot: HOME,
  kpi: KPI,
  search: { kind: 'search' },
  menu: { kind: 'menu' },
};

/**
 * The tab shown as current for a view. A station page keeps the tab it was
 * opened from (`from`): Spot from a card, KPI from a ranking, Menu
 * otherwise (the list of all resorts, a Menu sub-view, or the search), so
 * "back" and the bar agree.
 */
export function tabOf(view: Route, from: NavTab): NavTab {
  switch (view.kind) {
    case 'home':
      return 'spot';
    case 'station':
    case 'area':
      return from === 'kpi' || from === 'spot' ? from : 'menu';
    case 'page':
    case 'stations':
    case 'favorites':
      return 'menu';
    default:
      return view.kind;
  }
}

/** First path segments the site keeps for itself: never a page id (`bluebird validate`). */
export const RESERVED_SEGMENTS = ['stations', 'favorites', 'search', 'menu', 'kpi', 'data', 'assets'] as const;

const SLUG = /^[a-z0-9]+(?:[_-][a-z0-9]+)*$/;

/** The route a path names under `base`, or null when it names nothing of the site. */
export function parsePath(pathname: string, base: string): Route | null {
  const root = base.endsWith('/') ? base : `${base}/`;
  let rest: string;
  if (pathname === root || pathname === root.slice(0, -1)) rest = '';
  else if (pathname.startsWith(root)) rest = pathname.slice(root.length);
  else return null;
  const parts = rest.split('/').filter(Boolean);
  if (parts.length === 0 || (parts.length === 1 && parts[0] === 'index.html')) return HOME;
  if (parts.at(-1) === 'index.html') parts.pop();
  if (!parts.every((part) => SLUG.test(part))) return null;
  const [first, massif, place, inArea] = parts;
  if (first === 'stations') {
    if (parts.length === 1) return { kind: 'stations' };
    // stations/<massif>/<id>/ names a station or a ski area: the configuration
    // tells them apart (`placeRoute` of lib/config.ts, applied by App).
    if (parts.length === 3 && massif && place) return { kind: 'station', massif, station: place };
    if (parts.length === 4 && massif && place && inArea) return { kind: 'station', massif, station: inArea, area: place };
    return null;
  }
  if (parts.length === 1 && (first === 'search' || first === 'menu' || first === 'kpi' || first === 'favorites')) {
    return { kind: first };
  }
  if (parts.length === 1 && first && !(RESERVED_SEGMENTS as readonly string[]).includes(first)) {
    return { kind: 'page', page: first };
  }
  return null;
}

/** The path of a route under `base`, with its trailing slash. */
export function pathOf(route: Route, base: string): string {
  const root = base.endsWith('/') ? base : `${base}/`;
  switch (route.kind) {
    case 'home':
      return root;
    case 'stations':
    case 'favorites':
    case 'search':
    case 'menu':
    case 'kpi':
      return `${root}${route.kind}/`;
    case 'station':
      return route.area
        ? `${root}stations/${route.massif}/${route.area}/${route.station}/`
        : `${root}stations/${route.massif}/${route.station}/`;
    case 'area':
      return `${root}stations/${route.massif}/${route.area}/`;
    case 'page':
      return `${root}${route.page}/`;
  }
}

/** Page id of a former hash link (`#legal`, `#/privacy`), or null. */
export function pageFromHash(hash: string): string | null {
  const id = hash.replace(/^#\/?/, '');
  return SLUG.test(id) && !(RESERVED_SEGMENTS as readonly string[]).includes(id) ? id : null;
}

export function sameRoute(a: Route, b: Route): boolean {
  return pathOf(a, '/') === pathOf(b, '/');
}

/**
 * What a tap on the tab `id` of the bar does from `route` (the address, a
 * page sheet included): back to the tab's own view (the Spot or KPI page
 * from a station page opened there, the list from a station page, the Menu
 * from one of its pages), or `'top'` (scroll to the top) when already there.
 */
/**
 * Where the back button of a view leads: the previous history entry when the
 * site pushed this one (`pushed` in its state), else `fallback`, the view of
 * its tab (a link opened from outside: going back would leave the site).
 */
export function backStep(state: unknown, fallback: Route): 'history' | Route {
  const pushed = !!state && typeof state === 'object' && (state as { pushed?: unknown }).pushed === true;
  return pushed ? 'history' : fallback;
}

export function tabTap(id: NavTab, route: Route): Route | 'top' {
  const root = TAB_ROUTES[id];
  return sameRoute(route, root) ? 'top' : root;
}
