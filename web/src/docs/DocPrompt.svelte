<!--
  The discreet prompt of the first visit: a card at the bottom of the
  screen, over the navigation bar on a phone, asking whether the visitor
  wants a quick tour (the `first_visit` doc of config/pages.yaml). The page
  stays usable behind it. "Non merci" and "Oui, montre-moi" both answer it
  for good (pref `intro`, lib/docs.ts `offersIntro`); yes opens the doc.
  A ring draws itself around "Non merci" for `CLOSE_AFTER_S` seconds, then
  the card answers no by itself (the end of the ring's CSS animation); the
  countdown pauses while the card is hovered or holds the focus, and the
  text says where to find the doc again (Menu › Docs › its title).
  It rises in (a fade with reduced motion) and is a labelled region, its
  buttons real buttons.

  <DocPrompt doc={…} onanswer={(yes) => …} />
-->
<script lang="ts">
  import { fly } from 'svelte/transition';
  import { i18n } from '../lib/i18n/i18n.svelte';
  import type { Doc } from '../lib/config';
  import { motion } from '../lib/transitions';
  import AppLogoMark from '../components/AppLogoMark.svelte';

  let { doc, onanswer }: { doc: Doc; onanswer: (yes: boolean) => void } = $props();

  const uid = $props.id();

  /** Seconds before the card closes by itself, as if "Non merci" was tapped. */
  const CLOSE_AFTER_S = 10;
  const STROKE = 2.5;

  let width = $state(0);
  let height = $state(0);
  /** The outline of the pill, from the top centre, clockwise. */
  const ring = $derived.by(() => {
    if (!width || !height) return '';
    const s = STROKE / 2;
    const r = height / 2 - s;
    const left = height / 2;
    const right = width - height / 2;
    return `M ${width / 2} ${s} H ${right} A ${r} ${r} 0 0 1 ${right} ${height - s} H ${left} A ${r} ${r} 0 0 1 ${left} ${s} Z`;
  });
</script>

<section class="prompt" aria-labelledby="{uid}-question" transition:fly={{ y: 24, duration: motion(320) }}>
  <div class="text">
    <span class="mark" aria-hidden="true"><AppLogoMark /></span>
    <div>
      <h2 id="{uid}-question">{i18n.t('intro.question')}</h2>
      <p>{i18n.t('intro.hint', { menu: i18n.t('nav.menu'), docs: i18n.t('menu.docs'), doc: i18n.pick(doc.title) })}</p>
      <p class="visually-hidden">{i18n.t('intro.closes', { n: String(CLOSE_AFTER_S) })}</p>
    </div>
  </div>
  <div class="actions">
    <button type="button" class="no" bind:clientWidth={width} bind:clientHeight={height} onclick={() => onanswer(false)}>
      {i18n.t('intro.no')}
      {#if ring}
        <svg class="ring" viewBox="0 0 {width} {height}" aria-hidden="true">
          <path
            d={ring}
            pathLength="100"
            stroke-width={STROKE}
            style="animation-duration: {CLOSE_AFTER_S}s"
            onanimationend={() => onanswer(false)}
          />
        </svg>
      {/if}
    </button>
    <button type="button" class="yes" onclick={() => onanswer(true)}>{i18n.t('intro.yes')}</button>
  </div>
</section>

<style>
  .prompt {
    position: fixed;
    z-index: 45;
    left: max(12px, env(safe-area-inset-left));
    right: max(12px, env(safe-area-inset-right));
    bottom: calc(var(--nav-bottom) + var(--nav-h) + 12px);
    display: grid;
    gap: 12px;
    max-width: 28rem;
    margin: 0 auto;
    padding: 16px;
    border-radius: var(--radius-l);
    border: 1px solid var(--glass-edge);
    background: var(--menu-glass, var(--surface));
    -webkit-backdrop-filter: blur(24px) saturate(170%);
    backdrop-filter: blur(24px) saturate(170%);
    box-shadow: var(--menu-shadow, var(--shadow));
    color: var(--ink);
  }

  @media (min-width: 1024px) {
    .prompt {
      bottom: 24px;
      left: calc(var(--rail-w) + 24px);
    }
  }

  .text {
    display: flex;
    gap: 12px;
    align-items: flex-start;
  }

  .mark {
    flex: none;
    width: 40px;
  }

  .mark :global(svg) {
    display: block;
    width: 40px;
    height: auto;
  }

  h2 {
    font-size: 1rem;
    font-weight: 700;
    line-height: 1.3;
  }

  p {
    margin-top: 3px;
    font-size: 0.8125rem;
    color: var(--ink-soft);
  }

  .actions {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }

  button {
    min-height: 44px;
    padding: 0 12px;
    border-radius: 999px;
    font: inherit;
    font-size: 0.875rem;
    font-weight: 650;
    cursor: pointer;
  }

  .no {
    position: relative;
    border: 1px solid var(--line);
    background: transparent;
    color: var(--ink);
  }

  /* The countdown: the outline of the button drawn from its top centre. */
  .ring {
    position: absolute;
    inset: -1px;
    width: calc(100% + 2px);
    height: calc(100% + 2px);
    overflow: visible;
    pointer-events: none;
  }

  .ring path {
    fill: none;
    stroke: var(--brand);
    stroke-linecap: round;
    stroke-dasharray: 100;
    stroke-dashoffset: 100;
    animation: countdown linear forwards;
  }

  .prompt:hover .ring path,
  .prompt:focus-within .ring path {
    animation-play-state: paused;
  }

  @keyframes countdown {
    to {
      stroke-dashoffset: 0;
    }
  }

  .yes {
    border: 0;
    background: var(--brand);
    color: var(--on-brand);
  }

  button:focus-visible {
    outline: 3px solid var(--brand);
    outline-offset: 2px;
  }

  @media (prefers-reduced-transparency: reduce) {
    .prompt {
      background: var(--surface);
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
    }
  }
</style>
