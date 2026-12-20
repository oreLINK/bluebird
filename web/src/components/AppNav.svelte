<!--
  The site's navigation between its views (lib/routes.ts `TAB_ROUTES`): Spot
  (the home page), KPI (the rankings), Stations (the list of resorts),
  Search, Menu (settings and pages). Real links (`<a href>`), so every view
  has its address.

  Below 1024 px, a Liquid Glass bar floats at the bottom, centred: one capsule
  with the four tabs (icon and label) and, just beside it, the search as a
  round button. A glass lens sits under the current tab; choosing another tab
  sends it there like a drop of liquid glass (`bubble`: it lifts, stretches
  along the way, overshoots a little and settles, the new icon pops), and a
  press on the current tab squeezes it (that tap also scrolls back to the
  top). While the page scrolls down (`compact`, kept by App.svelte with
  lib/compactHeader.ts, like the header's island) the capsule keeps only the
  current tab and both buttons get smaller; scrolling up opens it again. It
  hides while the search field has the keyboard (`typing`). Still with
  reduced motion.

  From 1024 px, a glass rail on the left: Search (⌘K / Ctrl K), Spot, KPI,
  Stations, Menu, then a button folding it to its icons (`narrow`, bound by
  App.svelte to move the page).
-->
<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { i18n } from '../lib/i18n/i18n.svelte';
  import type { MessageKey } from '../lib/i18n/core';
  import { router } from '../lib/router.svelte';
  import { type NavTab, TAB_ROUTES, tabTap } from '../lib/routes';
  import { motion } from '../lib/transitions';
  import Icon from './Icon.svelte';

  let {
    tab,
    compact = false,
    typing = false,
    narrow = $bindable(false),
  }: {
    /** The current tab. */
    tab: NavTab;
    /** The page scrolls down: the bar shrinks to its current tab. */
    compact?: boolean;
    /** The search field has the focus: the bar leaves room for the keyboard. */
    typing?: boolean;
    /** The side rail shows its icons only. */
    narrow?: boolean;
  } = $props();

  const LABELS: Record<NavTab, MessageKey> = {
    spot: 'nav.spot',
    kpi: 'nav.kpi',
    stations: 'nav.stations',
    search: 'nav.search',
    menu: 'nav.menu',
  };
  const ICONS: Record<NavTab, string> = {
    spot: 'compass',
    kpi: 'podium',
    stations: 'mountain',
    search: 'search',
    menu: 'menu',
  };
  /** Tabs of the capsule; the search is a button of its own. */
  const BAR_TABS: NavTab[] = ['spot', 'kpi', 'stations', 'menu'];
  const RAIL_TABS: NavTab[] = ['search', 'spot', 'kpi', 'stations', 'menu'];

  let mac = $state(true);
  /** The tab the shrunk capsule keeps: the current one, Spot while searching. */
  const kept = $derived(BAR_TABS.includes(tab) ? tab : 'spot');
  /** Where the lens sits: the current tab, none while searching. */
  const lensAt = $derived(BAR_TABS.indexOf(tab));

  let lens = $state<HTMLElement>();
  let tabsEl = $state<HTMLElement>();
  let searchEl = $state<HTMLElement>();
  /** The lens position last drawn (not reactive: only compared). */
  let drawnAt = -1;
  let searching = false;

  onMount(() => {
    mac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
    drawnAt = lensAt;
    searching = tab === 'search';
  });

  // Another tab: the lens travels there, or pops in / the search button pops.
  $effect(() => {
    const to = lensAt;
    const isSearch = tab === 'search';
    untrack(() => {
      const from = drawnAt;
      drawnAt = to;
      if (isSearch && !searching) pop(searchEl);
      searching = isSearch;
      if (from !== to && !compact && motion(1)) bubble(from, to);
    });
  });

  const at = (i: number, sx = 1, sy = sx) => `translateX(${i * 100}%) scale(${sx}, ${sy})`;
  const SOFT = 'cubic-bezier(0.37, 0, 0.3, 1)';

  /** The lens moves like a drop of liquid glass, from tab `from` to tab `to`. */
  function bubble(from: number, to: number) {
    if (!lens || to < 0) return;
    if (from < 0) {
      // Coming back from the search: the lens grows in place.
      lens.animate(
        [
          { transform: at(to, 0.55), opacity: 0, easing: SOFT },
          { transform: at(to, 1.1, 1.08), opacity: 1, offset: 0.55, easing: SOFT },
          { transform: at(to, 0.97, 1.02), offset: 0.8, easing: SOFT },
          { transform: at(to) },
        ],
        { duration: 460 },
      );
    } else {
      const d = to - from;
      const x = (t: number) => from + d * t;
      const stretch = 1 + 0.2 * Math.abs(d);
      lens.animate(
        [
          { transform: at(x(0)), easing: SOFT },
          { transform: at(x(0.04), 1.1, 1.1), offset: 0.14, easing: SOFT },
          { transform: at(x(0.6), stretch, 0.88), offset: 0.5, easing: SOFT },
          { transform: at(x(1.05), 0.93, 1.07), offset: 0.74, easing: SOFT },
          { transform: at(x(0.99), 1.02, 0.98), offset: 0.88, easing: SOFT },
          { transform: at(x(1)) },
        ],
        { duration: 520 + 70 * Math.abs(d) },
      );
      lens.querySelector('.glint')?.animate([{ opacity: 0 }, { opacity: 1, offset: 0.4 }, { opacity: 0 }], {
        duration: 560,
        easing: 'ease-out',
      });
    }
    const icon = tabsEl?.querySelectorAll<HTMLElement>('.tab')[to]?.querySelector('svg');
    icon?.animate(
      [
        { transform: 'scale(1)' },
        { transform: 'scale(1.18)', offset: 0.45 },
        { transform: 'scale(0.95)', offset: 0.75 },
        { transform: 'scale(1)' },
      ],
      { duration: 420, delay: 120, easing: 'ease-out' },
    );
  }

  /** A round button lit by a choice: a short bounce. */
  function pop(element: HTMLElement | undefined) {
    if (!element || !motion(1)) return;
    element.animate(
      [{ transform: 'scale(1)' }, { transform: 'scale(1.12)', offset: 0.4 }, { transform: 'scale(0.96)', offset: 0.72 }, { transform: 'scale(1)' }],
      { duration: 420, easing: 'ease-out' },
    );
  }

  /** A finger on the current tab: the lens squeezes, like glass pressed. */
  function press(id: NavTab) {
    if (id !== tab || compact || !lens || !motion(1)) return;
    const i = lensAt;
    lens.animate(
      [{ transform: at(i) }, { transform: at(i, 1.08, 1.14), offset: 0.35 }, { transform: at(i, 0.98, 0.99), offset: 0.7 }, { transform: at(i) }],
      { duration: 380, easing: 'ease-out' },
    );
  }

  /**
   * A tab link: back to the tab's own view (from a station page, a page of
   * the Menu…); on that view already, a smooth scroll back to the top.
   */
  function follow(event: MouseEvent, id: NavTab) {
    const plain = !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey && event.button === 0;
    if (plain && tabTap(id, router.route) === 'top') {
      event.preventDefault();
      window.scrollTo({ top: 0, behavior: motion(1) ? 'smooth' : 'auto' });
      return;
    }
    router.follow(event, TAB_ROUTES[id]);
  }
</script>

<nav class="bar" class:compact class:typing aria-label={i18n.t('nav.label')}>
  <div class="tabs" bind:this={tabsEl} style="--lens-at: {Math.max(0, lensAt)}">
    <span class="lens" class:hidden={lensAt < 0} bind:this={lens} aria-hidden="true"><span class="glint"></span></span>
    {#each BAR_TABS as id (id)}
      {@const current = id === tab}
      <a
        class="tab"
        class:current
        class:kept={id === kept}
        href={router.href(TAB_ROUTES[id])}
        aria-current={current ? 'page' : undefined}
        tabindex={compact && id !== kept ? -1 : undefined}
        onpointerdown={() => press(id)}
        onclick={(event) => follow(event, id)}
      >
        <Icon name={ICONS[id]} size={22} />
        <span class="label">{i18n.t(LABELS[id])}</span>
      </a>
    {/each}
  </div>
  <a
    class="search"
    class:current={tab === 'search'}
    bind:this={searchEl}
    href={router.href(TAB_ROUTES.search)}
    aria-label={i18n.t('nav.search')}
    aria-current={tab === 'search' ? 'page' : undefined}
    onclick={(event) => follow(event, 'search')}
  >
    <Icon name="search" size={22} />
  </a>
</nav>

<nav class="rail" class:narrow aria-label={i18n.t('nav.label')}>
  {#each RAIL_TABS as id (id)}
    {@const current = id === tab}
    <a
      class="entry"
      class:current
      href={router.href(TAB_ROUTES[id])}
      aria-current={current ? 'page' : undefined}
      title={narrow ? i18n.t(LABELS[id]) : undefined}
      onclick={(event) => router.follow(event, TAB_ROUTES[id])}
    >
      <Icon name={ICONS[id]} size={22} />
      <span class="entry-label">{i18n.t(LABELS[id])}</span>
      {#if id === 'search'}
        <kbd class="entry-label" aria-hidden="true">{mac ? '⌘K' : 'Ctrl K'}</kbd>
      {/if}
    </a>
  {/each}
  <span class="spacer"></span>
  <button
    type="button"
    class="entry fold"
    aria-expanded={!narrow}
    aria-label={i18n.t(narrow ? 'nav.expandRail' : 'nav.collapseRail')}
    title={narrow ? i18n.t('nav.expandRail') : undefined}
    onclick={() => (narrow = !narrow)}
  >
    <Icon name="panel-left" size={20} />
    <span class="entry-label" aria-hidden="true">{i18n.t('nav.collapseRail')}</span>
  </button>
</nav>

<style>
  /* One glass recipe for every piece of the bar and for the rail. */
  .tabs,
  .search,
  .rail {
    border: 1px solid var(--glass-edge);
    background: var(--nav-glass);
    -webkit-backdrop-filter: blur(22px) saturate(170%);
    backdrop-filter: blur(22px) saturate(170%);
    box-shadow:
      inset 0 1px 0 var(--glass-hi),
      var(--nav-shadow);
  }

  @media (prefers-reduced-transparency: reduce) {
    .tabs,
    .search,
    .rail {
      background: var(--surface);
    }
  }

  /* Bottom bar: the capsule of tabs and the search, side by side, centred. */
  .bar {
    position: fixed;
    z-index: 20;
    left: max(16px, env(safe-area-inset-left));
    right: max(16px, env(safe-area-inset-right));
    bottom: calc(var(--nav-bottom) + env(safe-area-inset-bottom));
    display: flex;
    justify-content: center;
    gap: 8px;
    height: var(--nav-h);
    max-width: 560px;
    margin: 0 auto;
    contain: layout style;
    transition:
      height 0.5s var(--ease-spring),
      transform 0.5s var(--ease-spring),
      opacity 0.2s ease;
  }

  .bar.compact {
    height: var(--nav-h-compact);
    transform: translateY(10px);
  }

  /* The keyboard is up: on touch screens the bar leaves room for it. */
  @media (pointer: coarse) {
    .bar.typing {
      transform: translateY(calc(100% + 40px));
      opacity: 0;
      pointer-events: none;
      transition:
        transform 0.32s var(--ease-out-soft),
        opacity 0.2s ease;
    }
  }

  .tabs {
    position: relative;
    display: flex;
    flex: 0 1 312px;
    min-width: 0;
    padding: 4px;
    border-radius: 999px;
    overflow: hidden;
    transition: flex-basis 0.5s var(--ease-spring);
  }

  .bar.compact .tabs {
    flex: 0 0 var(--nav-h-compact);
  }

  /* The glass lens under the current tab (four equal tabs: a quarter each). */
  .lens {
    position: absolute;
    top: 4px;
    bottom: 4px;
    left: 4px;
    width: calc((100% - 8px) / 4);
    border-radius: 999px;
    background: var(--nav-active);
    box-shadow:
      inset 0 1px 0 var(--nav-lens-rim),
      inset 0 -1px 2px color-mix(in srgb, var(--ink) 8%, transparent);
    transform: translateX(calc(var(--lens-at) * 100%));
    transition: opacity 0.25s ease;
    pointer-events: none;
  }

  /* While it travels the lens catches the light. */
  .glint {
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background:
      radial-gradient(120% 90% at 30% 15%, var(--nav-lens-rim), transparent 55%),
      radial-gradient(80% 70% at 75% 100%, color-mix(in srgb, var(--sky) 35%, transparent), transparent 70%);
    opacity: 0;
  }

  .lens.hidden,
  .bar.compact .lens {
    opacity: 0;
  }

  .tab {
    position: relative;
    display: flex;
    flex: 1 1 0;
    min-width: 0;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2px;
    border-radius: 999px;
    color: var(--ink-soft);
    font-size: 0.6875rem;
    font-weight: 650;
    text-decoration: none;
    -webkit-tap-highlight-color: transparent;
    transition:
      flex 0.5s var(--ease-spring),
      opacity 0.25s ease,
      color 0.25s ease;
  }

  .tab.current {
    color: var(--ink);
  }

  .bar.compact .tab:not(.kept) {
    flex: 0 0 0;
    opacity: 0;
  }

  .label {
    max-width: 100%;
    max-height: 1.2em;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    line-height: 1.2;
    transition:
      max-height 0.35s var(--ease-out-soft),
      opacity 0.2s ease;
  }

  .bar.compact .label {
    max-height: 0;
    opacity: 0;
  }

  .search {
    display: grid;
    place-items: center;
    flex: none;
    width: var(--nav-h);
    border-radius: 999px;
    color: var(--ink);
    -webkit-tap-highlight-color: transparent;
    transition:
      width 0.5s var(--ease-spring),
      background 0.25s ease,
      color 0.25s ease;
  }

  .bar.compact .search {
    width: var(--nav-h-compact);
  }

  .search.current {
    background: var(--brand);
    color: var(--on-brand);
  }

  .tab:focus-visible,
  .search:focus-visible,
  .entry:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: 2px;
  }

  /* Side rail (wide screens). */
  .rail {
    display: none;
  }

  @media (min-width: 1024px) {
    .bar {
      display: none;
    }

    .rail {
      position: fixed;
      z-index: 20;
      top: 16px;
      bottom: 16px;
      left: 16px;
      display: flex;
      flex-direction: column;
      gap: 6px;
      width: var(--rail-w);
      padding: 12px;
      border-radius: 28px;
      overflow: hidden;
      transition: width 0.45s var(--ease-out-soft);
    }

    .rail.narrow {
      width: var(--rail-w-narrow);
    }
  }

  .entry {
    display: flex;
    flex: none;
    align-items: center;
    gap: 14px;
    height: 52px;
    padding: 0 14px;
    border: 0;
    border-radius: 16px;
    background: none;
    color: var(--ink-soft);
    font: inherit;
    font-size: 1rem;
    font-weight: 600;
    white-space: nowrap;
    text-decoration: none;
    cursor: pointer;
    transition: background 0.25s ease;
  }

  .entry :global(svg) {
    flex: none;
  }

  .entry.current {
    background: var(--nav-active);
    color: var(--ink);
  }

  @media (hover: hover) {
    .entry:not(.current):hover {
      background: color-mix(in srgb, var(--brand) 8%, transparent);
    }
  }

  .entry-label {
    transition: opacity 0.2s ease;
  }

  .rail.narrow .entry-label {
    opacity: 0;
  }

  kbd {
    margin-left: auto;
    padding: 2px 7px;
    border: 1px solid var(--line);
    border-radius: 6px;
    color: var(--ink-faint);
    font: inherit;
    font-size: 0.75rem;
  }

  .spacer {
    flex: 1;
  }

  .fold {
    height: 44px;
    font-size: 0.875rem;
    font-weight: 500;
  }

  @media (prefers-reduced-motion: reduce) {
    .bar,
    .bar *,
    .rail,
    .rail * {
      transition: none !important;
    }
  }
</style>
