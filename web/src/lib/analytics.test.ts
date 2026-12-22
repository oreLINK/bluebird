import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { type Clock, type CountVars, RETRIES, RETRY_MS, SETTLE_MS, viewCounter } from './analytics';

/** A clock moved by hand. */
function fakeClock() {
  let now = 0;
  let next = 0;
  const timers = new Map<number, { at: number; fn: () => void }>();
  const clock: Clock = {
    set(fn, ms) {
      timers.set(++next, { at: now + ms, fn });
      return next;
    },
    clear(id) {
      timers.delete(id as number);
    },
  };
  function advance(ms: number) {
    const end = now + ms;
    for (;;) {
      const due = [...timers.entries()].filter(([, t]) => t.at <= end).sort((a, b) => a[1].at - b[1].at)[0];
      if (!due) break;
      timers.delete(due[0]);
      now = due[1].at;
      due[1].fn();
    }
    now = end;
  }
  return { clock, advance };
}

function setup(loaded = true) {
  const sent: CountVars[] = [];
  const api = { count: (vars: CountVars) => sent.push(vars) };
  const state = { loaded };
  const { clock, advance } = fakeClock();
  const counter = viewCounter(
    () => (state.loaded ? api : undefined),
    () => 'Bluebird',
    clock,
  );
  return { sent, state, counter, advance };
}

describe('viewCounter', () => {
  it('counts a view once it has settled, the first with the visit referrer', () => {
    const { sent, counter, advance } = setup();
    counter.view('/');
    advance(SETTLE_MS - 1);
    expect(sent).toEqual([]);
    advance(1);
    expect(sent).toEqual([{ path: '/', title: 'Bluebird' }]);
    counter.view('/menu/');
    advance(SETTLE_MS);
    expect(sent[1]).toEqual({ path: '/menu/', title: 'Bluebird', referrer: '' });
  });

  it('skips an address replaced at once and a repeated path', () => {
    const { sent, counter, advance } = setup();
    counter.view('/');
    advance(10);
    counter.view('/kpi/');
    advance(SETTLE_MS);
    counter.view('/kpi/');
    advance(SETTLE_MS);
    expect(sent.map((v) => v.path)).toEqual(['/kpi/']);
  });

  it('waits for count.js, then gives up', () => {
    const { sent, state, counter, advance } = setup(false);
    counter.view('/');
    advance(SETTLE_MS + 2 * RETRY_MS);
    expect(sent).toEqual([]);
    state.loaded = true;
    advance(RETRY_MS);
    expect(sent.map((v) => v.path)).toEqual(['/']);

    const late = setup(false);
    late.counter.view('/');
    late.advance(SETTLE_MS + (RETRIES + 1) * RETRY_MS);
    late.state.loaded = true;
    late.advance(10 * RETRY_MS);
    expect(late.sent).toEqual([]);
  });
});

describe('index.html', () => {
  it('loads GoatCounter without counting on load', () => {
    const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
    const tag = html.match(/<script[^>]*data-goatcounter=[^>]*>/)?.[0] ?? '';
    expect(tag).toContain('https://bluebirdfdtua1uqaxu9bztzgtnge8hr6kv3et67paa6wrk6xt.goatcounter.com/count');
    expect(tag).toContain('src="https://gc.zgo.at/count.js"');
    expect(tag).toContain('async');
    expect(tag).toMatch(/data-goatcounter-settings='\{"no_onload":\s*true\}'/);
  });
});
