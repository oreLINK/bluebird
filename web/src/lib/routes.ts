/**
 * Addresses of the site (pure, tested). Every view has a real path under the
 * site base (`import.meta.env.BASE_URL`: `/bluebird/` on GitHub Pages, `/`
 * locally), and each path has its own prerendered `index.html` at build time
 * (scripts/prerender-routes.mjs), so a shared link or a refresh answers 200.
 *
 *   home      {base}                                the KPI page (default)
 *   station   {base}stations/{massif}/{station}/    one resort
 *   page      {base}{page}/                         a page of config/pages.yaml,
 *                                                   shown in a sheet over a view
 *
 * Paths always end with a slash (GitHub Pages serves `<dir>/index.html` there
 * and redirects the bare form). `#<page>` links of the former hash router are
 * still read (`pageFromHash`) and rewritten to the page path.
 */

export type Route =
  | { kind: 'home' }
  | { kind: 'station'; massif: string; station: string }
  | { kind: 'page'; page: string };

export const HOME: Route = { kind: 'home' };

/** First path segments the site keeps for itself: never a page id (`bluebird validate`). */
export const RESERVED_SEGMENTS = ['stations', 'data', 'assets'] as const;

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
    return parts.length === 3 && massif && station ? { kind: 'station', massif, station } : null;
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
