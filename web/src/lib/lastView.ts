/**
 * The start page (pure, tested): the Spot page by default; the visitor can
 * choose the KPI view or the last view seen in the Menu (preference `start`).
 *
 * The last view seen is remembered on the device (preference `view`): the
 * Spot page, the KPI view (its place and filters have preferences of their
 * own, `geo` and `filter`), the list of resorts, a resort's page or the
 * menu, with the tab it was shown under (a resort's page keeps the tab it
 * was opened from).
 *
 * Not remembered: the search view (a passage, it would open the keyboard)
 * and the pages of config/pages.yaml (sheets over a view: the view under them
 * is remembered instead).
 *
 * The start page applies only when the site is opened at its home address
 * in a fresh history entry (typed address, home-screen icon, bookmark): a
 * shared link to a resort or a page, a reload or the back gesture keep their
 * own view.
 */
import type { NavTab, Route } from './routes';
import { HOME, KPI, parsePath, pathOf } from './routes';

/** Where the site opens (preference `start`, Menu view). */
export type StartPage = 'spot' | 'kpi' | 'last';
export const START_PAGES: readonly StartPage[] = ['spot', 'kpi', 'last'];

/** The stored start page, the Spot page when absent or unknown. */
export function readStartPage(stored: string | null): StartPage {
  return START_PAGES.includes(stored as StartPage) ? (stored as StartPage) : 'spot';
}

export interface LastView {
  route: Route;
  tab: NavTab;
}

const TABS: readonly NavTab[] = ['spot', 'kpi', 'search', 'menu'];

/** Whether a view is remembered as the last one seen. */
function remembered(route: Route): boolean {
  return route.kind !== 'search' && route.kind !== 'page';
}

/** The stored value of a view and its tab, or null when the view is not remembered. */
export function writeLastView(route: Route, tab: NavTab): string | null {
  if (!remembered(route)) return null;
  return JSON.stringify({ path: pathOf(route, '/').slice(1), tab });
}

/** The view a stored value names; null when absent, unreadable or not remembered. */
export function readLastView(stored: string | null): LastView | null {
  if (!stored) return null;
  let value: unknown;
  try {
    value = JSON.parse(stored);
  } catch {
    return null;
  }
  if (!value || typeof value !== 'object') return null;
  const { path, tab } = value as { path?: unknown; tab?: unknown };
  if (typeof path !== 'string') return null;
  const route = parsePath(`/${path}`, '/');
  if (!route || !remembered(route)) return null;
  // The former Stations tab is now under Menu.
  if (tab === 'stations') return { route, tab: 'menu' };
  return { route, tab: TABS.includes(tab as NavTab) ? (tab as NavTab) : 'spot' };
}

/**
 * The view to open on start instead of the Spot page, after the start page
 * chosen: the KPI view, or the last one seen; only when the site was opened
 * at its home address (`current`) in a fresh history entry (`fresh`: no
 * state of the site's own yet).
 */
export function startView(
  current: Route,
  fresh: boolean,
  last: LastView | null,
  start: StartPage,
): LastView | null {
  if (!fresh || current.kind !== HOME.kind) return null;
  if (start === 'kpi') return { route: KPI, tab: 'kpi' };
  if (start === 'last' && last && last.route.kind !== HOME.kind) return last;
  return null;
}
