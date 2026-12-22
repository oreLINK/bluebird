/**
 * Audience measurement with GoatCounter (no cookie, no personal data; the
 * Privacy page explains it). `index.html` loads its `count.js` with
 * `no_onload`, so the site counts its views itself: the address changes
 * without a reload (lib/router.svelte.ts), and the first address can be
 * replaced at once (start page, canonical address of a resort).
 *
 * `viewCounter` counts a path once it has stayed on screen `SETTLE_MS`, never
 * twice in a row, with the page title; only the first view keeps the visit's
 * referrer (later views come from the site itself). While `count.js` has not
 * loaded yet it tries again every `RETRY_MS`, at most `RETRIES` times.
 * `count.js` itself skips localhost, frames and prerendering.
 */

/** What `count.js` reads (window.goatcounter.count). */
export interface CountVars {
  path: string;
  title?: string;
  /** Undefined: `document.referrer`; empty: none. */
  referrer?: string;
}

export interface GoatCounterApi {
  count(vars: CountVars): void;
}

declare global {
  interface Window {
    goatcounter?: Partial<GoatCounterApi>;
  }
}

export const SETTLE_MS = 600;
export const RETRY_MS = 1000;
export const RETRIES = 10;

export interface Clock {
  set(fn: () => void, ms: number): unknown;
  clear(id: unknown): void;
}

const realClock: Clock = {
  set: (fn, ms) => setTimeout(fn, ms),
  clear: (id) => clearTimeout(id as ReturnType<typeof setTimeout>),
};

/** The current `window.goatcounter`, once its `count` exists. */
export function goatCounter(): GoatCounterApi | undefined {
  const gc = typeof window === 'undefined' ? undefined : window.goatcounter;
  return typeof gc?.count === 'function' ? (gc as GoatCounterApi) : undefined;
}

export function viewCounter(api: () => GoatCounterApi | undefined, title: () => string, clock: Clock = realClock) {
  let timer: unknown = null;
  let last: string | null = null;

  function attempt(path: string, left: number) {
    timer = null;
    if (path === last) return;
    const gc = api();
    if (!gc) {
      if (left > 0) timer = clock.set(() => attempt(path, left - 1), RETRY_MS);
      return;
    }
    gc.count({ path, title: title(), ...(last === null ? {} : { referrer: '' }) });
    last = path;
  }

  return {
    /** The view on screen now has this path (without the site's base). */
    view(path: string) {
      if (timer !== null) clock.clear(timer);
      timer = clock.set(() => attempt(path, RETRIES), SETTLE_MS);
    },
  };
}
