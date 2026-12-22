<!--
  A doc of config/pages.yaml (`docs`), full window, on the same model for
  every doc: a round back button on the left and the doc's title centred,
  then its pages side by side, one screen each (scroll snap: a swipe left
  goes on, a swipe right goes back), then the footer: the previous page
  (hidden on the first), the dots of the pages, the next page or, on the
  last one, the close button. Each page is a visual (DocVisual.svelte, the
  real tiles with today's data, in a box of --doc-visual-h, inert), its
  title, then its text or its numbered steps; a page taller than the
  screen scrolls on its own.
  The first-visit doc (`first_visit`) adds "Passer" on the right of the
  title and ends on "C'est parti"; any other doc ends on "Fermer".
  Opened like a page (`/<id>/`, lib/router.svelte.ts): Escape and the back
  button close it, ← → turn the pages, focus goes to the back button then
  back to the opener; page scrolling is locked while open; still with
  reduced motion. Visuals are drawn for the page shown and its neighbours.
  A doc with `platforms` (the install doc) shows under its title a toggle
  of the platforms (iPhone, Android) and one of their browsers, set at
  opening to the visitor's own (lib/docs.ts `detectDevice`, `docChoice`;
  a green dot marks it), then a line saying so ("Sur ordinateur…" on a
  computer, "déjà installée" when opened from the home screen); a change
  shows that browser's pages from the first. A `numbered` doc starts every
  title but the last with its step number.

  <PageDoc doc={…} open={…} start={0} payload={…} now={…} onclose={…} />
-->
<script lang="ts">
  import { tick, untrack } from 'svelte';
  import { i18n } from '../lib/i18n/i18n.svelte';
  import type { Doc } from '../lib/config';
  import type { MassifDaily } from '../lib/data';
  import { lockScroll, unlockScroll } from '../lib/scrollLock';
  import { rise } from '../lib/transitions';
  import Icon from '../components/Icon.svelte';
  import DocVisual from './DocVisual.svelte';
  import { detectDevice, docChoice, docPages, docPageTitle, type BrowserId, type DocChoice, type PlatformId } from '../lib/docs';

  /** Visuals drawn in a smaller box (`--doc-visual-short-h`): a few icons above a long list of steps. */
  const SHORT = new Set(['privacy', 'tile_signs']);
  /** Visuals drawn in the box of a phone (`--doc-visual-install-h`), under the toggles. */
  const PHONE = new Set(['install']);

  let {
    doc,
    open,
    start = 0,
    payload,
    now,
    onclose,
  }: {
    doc: Doc;
    open: boolean;
    /** Page shown when the doc opens (a search result names one). */
    start?: number;
    payload: MassifDaily | null;
    now: number;
    onclose: () => void;
  } = $props();

  const uid = $props.id();
  let track = $state<HTMLElement>();
  let backButton = $state<HTMLButtonElement>();
  let index = $state(0);
  /** The visitor's phone and browser (null on a computer), read once. */
  const mine: DocChoice | null =
    typeof navigator === 'undefined' ? null : detectDevice(navigator.userAgent, navigator.maxTouchPoints ?? 0);
  /** Already opened from the home screen, as an app. */
  const standalone =
    typeof window !== 'undefined' &&
    (window.matchMedia?.('(display-mode: standalone)').matches ||
      (navigator as Navigator & { standalone?: boolean }).standalone === true);
  let choice = $state<DocChoice | null>(null);
  const platforms = $derived(doc.platforms ?? []);
  const shownPlatform = $derived(platforms.find((p) => p.id === choice?.platform));
  const pages = $derived(docPages(doc, choice));
  const count = $derived(pages.length);
  /** The visitor's own browser, named for the line under the toggles. */
  const mineNames = $derived.by(() => {
    const platform = platforms.find((p) => p.id === mine?.platform);
    const browser = platform?.browsers.find((b) => b.id === mine?.browser);
    return platform && browser ? { platform: i18n.pick(platform.name), browser: browser.name } : null;
  });
  const last = $derived(index >= count - 1);
  /** Element that had focus before opening, focused again on close. */
  let opener: HTMLElement | null = null;

  // Before the DOM update: once the doc renders, App makes the page inert.
  $effect.pre(() => {
    if (open) opener = document.activeElement as HTMLElement | null;
  });

  $effect(() => {
    if (!open) return;
    lockScroll();
    // Only `open` (and the doc) reopen it: a later toggle must not be undone here.
    const opened = docChoice(doc, mine);
    untrack(() => (choice = opened));
    const first = Math.min(Math.max(0, untrack(() => start)), Math.max(0, docPages(doc, opened).length - 1));
    index = first;
    void tick().then(() => {
      if (track) track.scrollLeft = first * track.clientWidth;
      backButton?.focus({ preventScroll: true });
    });
    return () => {
      unlockScroll();
      const target = opener;
      requestAnimationFrame(() => target?.focus({ preventScroll: true }));
    };
  });

  /** Another platform or browser: its pages, from the first. */
  function choose(platform: PlatformId, browser?: BrowserId) {
    const same = platform === choice?.platform;
    // Another platform opens on the visitor's browser there, else its first one.
    const wanted = browser ?? (same ? choice?.browser : mine?.platform === platform ? mine.browser : undefined);
    choice = docChoice(doc, { platform, browser: wanted });
    index = 0;
    void tick().then(() => {
      if (track) track.scrollLeft = 0;
    });
  }

  const reduced = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function go(to: number) {
    if (!track) return;
    const page = Math.min(Math.max(0, to), count - 1);
    track.scrollTo({ left: page * track.clientWidth, behavior: reduced() ? 'auto' : 'smooth' });
  }

  function onscroll() {
    if (!track || !track.clientWidth) return;
    const at = Math.round(track.scrollLeft / track.clientWidth);
    if (at !== index) index = Math.min(Math.max(0, at), count - 1);
  }

  function onkeydown(event: KeyboardEvent) {
    if (!open) return;
    if (event.key === 'Escape') {
      event.preventDefault();
      onclose();
    } else if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      go(index + (event.key === 'ArrowRight' ? 1 : -1));
    }
  }
</script>

<svelte:window {onkeydown} />

{#if open}
  <div class="doc" role="dialog" aria-modal="true" aria-labelledby="{uid}-title" transition:rise>
    <header class="head">
      <button bind:this={backButton} type="button" class="glass-round back" aria-label={i18n.t('header.back')} onclick={onclose}>
        <Icon name="chevron-left" size={22} />
      </button>
      <h2 id="{uid}-title">{i18n.pick(doc.title)}</h2>
      {#if doc.first_visit && !last}
        <button type="button" class="skip" onclick={onclose}>{i18n.t('docs.skip')}</button>
      {/if}
    </header>

    {#if platforms.length && choice}
      <div class="choice">
        <div class="platforms" role="group" aria-label={i18n.t('docs.platform')}>
          {#each platforms as platform (platform.id)}
            <button type="button" aria-pressed={platform.id === choice.platform} onclick={() => choose(platform.id)}>
              <Icon name="device" size={16} />
              {i18n.pick(platform.name)}
            </button>
          {/each}
        </div>
        <div class="browsers" role="group" aria-label={i18n.t('docs.browser')}>
          {#each shownPlatform?.browsers ?? [] as browser (browser.id)}
            <button
              type="button"
              aria-pressed={browser.id === choice.browser}
              onclick={() => choose(choice!.platform, browser.id)}
            >
              {browser.name}
              {#if mine?.platform === choice.platform && mine.browser === browser.id}
                <span class="yours" role="img" aria-label={i18n.t('docs.yours')}></span>
              {/if}
            </button>
          {/each}
        </div>
        <p class="detected">
          {#if standalone}
            {i18n.t('docs.installed')}
          {:else if mineNames}
            {i18n.t('docs.detected', mineNames)}
          {:else}
            {i18n.t('docs.desktop')}
          {/if}
        </p>
      </div>
    {/if}

    <div class="track" bind:this={track} {onscroll}>
      {#each pages as page, i (`${choice?.platform}/${choice?.browser}/${page.id}`)}
        <section
          class="page"
          aria-roledescription={i18n.t('docs.page')}
          aria-label={i18n.t('docs.position', { n: String(i + 1), count: String(count) })}
          aria-hidden={i !== index}
          inert={i !== index}
        >
          <div class="inner">
            <div class="visual" class:short={SHORT.has(page.visual)} class:phone={PHONE.has(page.visual)} inert>
              {#if Math.abs(i - index) <= 1}
                <DocVisual {page} {payload} {now} active={i === index} />
              {/if}
            </div>
            <h3 id="{uid}-{page.id}">{docPageTitle(doc, i, count, i18n.pick(page.title))}</h3>
            {#if page.text}
              <p>{i18n.pick(page.text)}</p>
            {:else if page.steps?.length}
              <ol class="steps">
                {#each page.steps as step, n (n)}
                  <li><span class="number" aria-hidden="true">{n + 1}</span><span>{i18n.pick(step)}</span></li>
                {/each}
              </ol>
            {/if}
          </div>
        </section>
      {/each}
    </div>

    <footer class="foot">
      <button
        type="button"
        class="glass-round prev"
        class:hidden={index === 0}
        aria-label={i18n.t('docs.prev')}
        inert={index === 0}
        onclick={() => go(index - 1)}
      >
        <Icon name="chevron-left" size={22} />
      </button>
      <div class="dots" aria-hidden="true">
        {#each pages as page, i (page.id)}<span class="dot" class:on={i === index}></span>{/each}
      </div>
      <span class="visually-hidden" aria-live="polite">
        {i18n.t('docs.position', { n: String(index + 1), count: String(count) })}
      </span>
      <button type="button" class="next" onclick={() => (last ? onclose() : go(index + 1))}>
        {last ? i18n.t(doc.first_visit ? 'docs.start' : 'docs.close') : i18n.t('docs.next')}
      </button>
    </footer>
  </div>
{/if}

<style>
  .doc {
    position: fixed;
    inset: 0;
    z-index: 70;
    display: flex;
    flex-direction: column;
    background: var(--bg);
    color: var(--ink);
  }

  /* The title centred on the screen, whatever sits on its sides. */
  .head {
    flex: none;
    display: grid;
    grid-template-columns: 1fr auto 1fr;
    align-items: center;
    gap: 8px;
    padding: max(12px, env(safe-area-inset-top)) max(var(--gutter), env(safe-area-inset-right)) 8px
      max(var(--gutter), env(safe-area-inset-left));
  }

  .back {
    justify-self: start;
  }

  h2 {
    grid-column: 2;
    font-size: 1.0625rem;
    font-weight: 700;
    text-align: center;
  }

  .skip {
    grid-column: 3;
    justify-self: end;
    min-height: 44px;
    padding: 0 12px;
    border: 0;
    border-radius: 999px;
    background: none;
    color: var(--ink-soft);
    font: inherit;
    font-size: 0.9375rem;
    font-weight: 600;
    cursor: pointer;
  }

  .track {
    flex: 1;
    min-height: 0;
    display: flex;
    overflow-x: auto;
    overflow-y: hidden;
    scroll-snap-type: x mandatory;
    overscroll-behavior-x: contain;
    scrollbar-width: none;
  }

  .track::-webkit-scrollbar {
    display: none;
  }

  .page {
    flex: 0 0 100%;
    min-width: 0;
    scroll-snap-align: start;
    scroll-snap-stop: always;
    overflow-y: auto;
    overscroll-behavior-y: contain;
    /* The last lines fade above the footer: a long page tells it scrolls. */
    mask-image: linear-gradient(to bottom, #000 calc(100% - 20px), transparent);
  }

  .inner {
    display: grid;
    gap: 12px;
    max-width: 30rem;
    margin: 0 auto;
    padding: 4px max(24px, env(safe-area-inset-right)) 24px max(24px, env(safe-area-inset-left));
  }

  .visual {
    height: var(--doc-visual-h);
    display: grid;
    place-items: center;
  }

  .visual.short {
    height: var(--doc-visual-short-h);
  }

  .visual.phone {
    height: var(--doc-visual-install-h);
  }

  /* The platform and browser toggles of the install doc. */
  .choice {
    flex: none;
    display: grid;
    gap: 8px;
    width: 100%;
    max-width: 30rem;
    margin: 0 auto;
    padding: 0 max(20px, env(safe-area-inset-right)) 6px max(20px, env(safe-area-inset-left));
    box-sizing: border-box;
  }

  .platforms {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 4px;
    padding: 4px;
    border-radius: 999px;
    background: var(--pill-bg);
  }

  .platforms button {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 40px;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: var(--ink);
    font: inherit;
    font-size: 0.875rem;
    font-weight: 700;
    cursor: pointer;
  }

  .platforms button[aria-pressed='true'] {
    background: var(--brand);
    color: var(--on-brand);
  }

  .browsers {
    display: flex;
    gap: 6px;
    overflow-x: auto;
    scrollbar-width: none;
  }

  .browsers::-webkit-scrollbar {
    display: none;
  }

  .browsers button {
    flex: none;
    display: flex;
    align-items: center;
    gap: 6px;
    min-height: 36px;
    padding: 0 14px;
    border: 1px solid var(--line);
    border-radius: 999px;
    background: transparent;
    color: var(--ink);
    font: inherit;
    font-size: 0.8125rem;
    font-weight: 600;
    cursor: pointer;
  }

  .browsers button[aria-pressed='true'] {
    border-color: var(--ink);
    background: var(--ink);
    color: var(--bg);
  }

  .platforms button:focus-visible,
  .browsers button:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: 2px;
  }

  .yours {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: var(--state-ok-ink);
  }

  .detected {
    font-size: 0.75rem;
    color: var(--ink-soft);
  }

  h3 {
    margin-top: 8px;
    font-family: var(--font-display);
    font-size: 1.375rem;
    font-weight: var(--display-weight);
    letter-spacing: var(--display-tracking);
    line-height: 1.25;
  }

  p,
  .steps {
    font-size: 0.9375rem;
    line-height: 1.55;
    color: var(--ink-soft);
  }

  .steps {
    display: grid;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .steps li {
    display: flex;
    gap: 10px;
    align-items: flex-start;
  }

  .number {
    display: grid;
    place-items: center;
    flex: none;
    width: 22px;
    height: 22px;
    margin-top: 1px;
    border-radius: 50%;
    background: var(--brand);
    color: var(--on-brand);
    font-size: 0.75rem;
    font-weight: 700;
  }

  .foot {
    flex: none;
    display: grid;
    grid-template-columns: 48px 1fr auto;
    align-items: center;
    gap: 10px;
    padding: 10px max(20px, env(safe-area-inset-right)) max(20px, env(safe-area-inset-bottom))
      max(20px, env(safe-area-inset-left));
  }

  .prev {
    width: 48px;
    height: 48px;
  }

  .prev.hidden {
    visibility: hidden;
  }

  .dots {
    display: flex;
    justify-content: center;
    flex-wrap: wrap;
    gap: 5px;
  }

  .dot {
    width: 6px;
    height: 6px;
    border-radius: 3px;
    background: var(--line);
    transition: width 0.25s var(--ease-out-soft);
  }

  .dot.on {
    width: 16px;
    background: var(--brand);
  }

  .next {
    min-height: 48px;
    padding: 0 22px;
    border: 0;
    border-radius: 999px;
    background: var(--brand);
    color: var(--on-brand);
    font: inherit;
    font-size: 0.9375rem;
    font-weight: 700;
    cursor: pointer;
  }

  .next:focus-visible,
  .skip:focus-visible {
    outline: 3px solid var(--focus, var(--brand));
    outline-offset: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    .dot {
      transition: none;
    }
  }
</style>
