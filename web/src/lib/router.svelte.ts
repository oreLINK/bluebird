/**
 * Router of the site: which view is shown (home or a station) and which page
 * of config/pages.yaml is open in a sheet, both kept in the address bar as a
 * real path (lib/routes.ts), so views and pages can be linked to and the
 * browser or phone "back" gesture goes back.
 *
 *   router.view            the view on screen (under a sheet: the view the
 *                          sheet was opened over; home when opened directly)
 *   router.go(route)       push a view (scrolls to the top)
 *   router.back(fallback)  the back button of a view: the previous entry
 *                          when the site pushed this one, else `fallback`
 *                          in its place (a link opened from outside)
 *   router.follow(e, r)    click handler of an <a href={router.href(r)}>:
 *                          keeps new-tab clicks, pushes the route otherwise
 *   sheets.open('legal')   push the page path and show its sheet
 *   sheets.close()         go back (or replace the path with the view's when
 *                          the page was opened directly)
 *
 * Any component can show a sheet for an id: `open={sheets.current === id}`.
 */
import { HOME, TAB_ROUTES, type Route, backStep, pageFromHash, parsePath, pathOf, sameRoute } from './routes';

const BASE = import.meta.env.BASE_URL;

/**
 * What each history entry keeps: the view under a sheet, the scroll position
 * to restore, and whether the site pushed it (`go`), so its back button can
 * step back in the history instead of leaving the site.
 */
interface EntryState {
  under?: Route;
  scroll?: number;
  pushed?: boolean;
}

function entryState(): EntryState {
  const state: unknown = history.state;
  return state && typeof state === 'object' ? (state as EntryState) : {};
}

class Router {
  /** What the address names. */
  route = $state<Route>(HOME);
  /** The view on screen: the route, or under a sheet the view it was opened over. */
  view = $state<Route>(HOME);
  /** The open page id when the address names a page. */
  page = $derived(this.route.kind === 'page' ? this.route.page : null);
  /** True when the open page was pushed by `openPage()`, so "back" returns to the view. */
  #pushedPage = false;

  constructor() {
    if (typeof window === 'undefined') return;
    // Scroll positions are restored by hand (popstate): the page renders after the event.
    history.scrollRestoration = 'manual';
    this.#readLegacyHash();
    this.#read();
    // A former `#<page>` link followed from a page of the site: no reload, only the hash changes.
    window.addEventListener('hashchange', () => {
      if (this.#readLegacyHash()) this.#read();
    });
    window.addEventListener('popstate', () => {
      this.#read();
      this.#pushedPage = false;
      const scroll = entryState().scroll;
      if (scroll !== undefined) requestAnimationFrame(() => window.scrollTo(0, scroll));
    });
  }

  /** The path of a route, for `href`. */
  href(route: Route): string {
    return pathOf(route, BASE);
  }

  /** Show a view (home or a station) as a new history entry. */
  go(route: Route): void {
    if (route.kind === 'page') {
      this.openPage(route.page);
      return;
    }
    if (sameRoute(route, this.route)) {
      window.scrollTo({ top: 0 });
      return;
    }
    history.replaceState({ ...entryState(), scroll: window.scrollY }, '');
    history.pushState({ pushed: true } satisfies EntryState, '', pathOf(route, BASE));
    this.route = route;
    this.view = route;
    this.#pushedPage = false;
    window.scrollTo(0, 0);
  }

  /**
   * The back button of a view: the previous entry when the site pushed this
   * one (a reload keeps the mark), else `fallback` in place of this entry (a
   * link opened from outside: going back would leave the site).
   */
  back(fallback: Route): void {
    const step = backStep(history.state, fallback);
    if (step === 'history') {
      history.back();
      return;
    }
    history.replaceState(null, '', pathOf(step, BASE));
    this.#read();
    window.scrollTo(0, 0);
  }

  /** Click handler of a link to a route: a new tab or window keeps the browser's behaviour. */
  follow(event: MouseEvent, route: Route): void {
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    this.go(route);
  }

  /** Replace the address (a path naming nothing known is sent home). */
  replace(route: Route): void {
    history.replaceState(null, '', pathOf(route, BASE));
    this.#read();
  }

  openPage(id: string): void {
    if (this.page === id) return;
    // A plain copy: history entries cannot hold reactive proxies (DataCloneError).
    history.pushState({ under: $state.snapshot(this.view) }, '', pathOf({ kind: 'page', page: id }, BASE));
    this.route = { kind: 'page', page: id };
    this.#pushedPage = true;
  }

  closePage(): void {
    if (this.page === null) return;
    if (this.#pushedPage) {
      this.#pushedPage = false;
      history.back();
      return;
    }
    history.replaceState(null, '', pathOf(this.view, BASE));
    this.route = this.view;
  }

  /** Rewrite a former `#<page>` address to the page path; true when it did. */
  #readLegacyHash(): boolean {
    const legacy = pageFromHash(window.location.hash);
    if (!legacy) return false;
    history.replaceState({ under: $state.snapshot(this.view) }, '', pathOf({ kind: 'page', page: legacy }, BASE));
    return true;
  }

  #read(): void {
    const route = parsePath(window.location.pathname, BASE);
    if (!route) {
      // An address naming nothing of the site: the home page, at its own path.
      history.replaceState(null, '', pathOf(HOME, BASE));
      this.route = HOME;
      this.view = HOME;
      return;
    }
    this.route = route;
    // A page opened directly (a link, a reload) sits over the Menu view, where it is listed.
    this.view = route.kind === 'page' ? (entryState().under ?? TAB_ROUTES.menu) : route;
  }
}

export const router = new Router();

/** The full-window pages (components/AppSheet.svelte): one open page, named in the address. */
export const sheets = {
  get current(): string | null {
    return router.page;
  },
  open(id: string): void {
    router.openPage(id);
  },
  close(): void {
    router.closePage();
  },
};
