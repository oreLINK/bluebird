/**
 * Addresses of the site (pure, tested). Every view has a real path under the
 * site base (`import.meta.env.BASE_URL`: `/bluebird/` on GitHub Pages, `/`
 * locally), and each path has its own prerendered `index.html` at build time
 * (scripts/prerender-routes.mjs), so a shared link or a refresh answers 200.
 *
 *   home      {base}                                the KPI view (default)
 *   stations  {base}stations/                       the list of resorts
 *   station   {base}stations/{massif}/{station}/    one resort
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
  | { kind: 'stations' }
  | { kind: 'station'; massif: string; station: string }
  | { kind: 'search' }
  | { kind: 'menu' }
  | { kind: 'page'; page: string };

export const HOME: Route = { kind: 'home' };

/** Tabs of the bottom bar and the side rail (components/AppNav.svelte). */
export type NavTab = 'kpi' | 'stations' | 'search' | 'menu';

export const TAB_ROUTES: Record<NavTab, Route> = {
  kpi: HOME,
  stations: { kind: 'stations' },
  search: { kind: 'search' },
  menu: { kind: 'menu' },
};

/**
 * The tab shown as current for a view. A station page keeps the tab it was
 * opened from (`from`): KPI from a ranking, Stations otherwise (the list or
 * the search), so "back" and the bar agree.
 */
export function tabOf(view: Route, from: NavTab): NavTab {
  switch (view.kind) {
    case 'home':
      return 'kpi';
    case 'station':
      return from === 'kpi' ? 'kpi' : 'stations';
    case 'page':
      return 'menu';
    default:
      return view.kind;
  }
}

/** First path segments the site keeps for itself: never a page id (`bluebird validate`). */
export const RESERVED_SEGMENTS = ['stations', 'search', 'menu', 'data', 'assets'] as const;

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
  const [first, massif, station] = parts;
  if (first === 'stations') {
    if (parts.length === 1) return { kind: 'stations' };
    return parts.length === 3 && massif && station ? { kind: 'station', massif, station } : null;
  }
  if (parts.length === 1 && (first === 'search' || first === 'menu')) return { kind: first };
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
    case 'search':
    case 'menu':
      return `${root}${route.kind}/`;
    case 'station':
      return `${root}stations/${route.massif}/${route.station}/`;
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
