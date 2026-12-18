<!--
  Format `solo` (scope `station`, TILES.md §2): one KPI of one resort, on its
  station page. Every solo tile has the same height (`--tile-solo-h`).
  Head: the title on the left, larger, and the time badge of the period shown
  on the right (the badge of the ranking tiles, BadgeTime.svelte). Below, the
  periods of the KPI still to come ("panels", lib/stationPage.ts) slide
  sideways: swipe to the left for later periods, to the right for earlier
  ones, each tile on its own (CSS scroll snap). Thin arrows, centred on the
  height of the tile, fade in on a side only while there is a period that
  way (no pager dots: they would read as reliability dots). When a day has
  several panels (a whole day and its time slots, `splitsDays`), the tile
  is split in two halves of its height: a sideways swipe in the top half
  jumps a day (the whole day of the next day, or back to the start of the
  day shown, then to the day before: `dayStep`), in the bottom half it goes
  through every time slot as above; each half has its arrows, centred on
  it (double arrows for the days).
  Each panel: the value as on the odds buttons ("12 cm", "82 %"), the
  sentence written in config/kpis.yaml (`verdicts`, two lines at most) and
  the three reliability dots alone. A tap opens the expanded tile
  (TileSoloExpanded.svelte) on that period. Bottom right, left of the arrow,
  the share button (TileSoloShare.svelte) makes an image of the panel shown.
  Behind, the `effect` (TileSoloEffect.svelte) at the strength of the value's
  band; an effect that paints a whole sky (sun) gives the text a soft shadow
  and the dots the colour of the text. A `scale` KPI (avalanche danger) has its own codes instead: the
  colour of the level fills the tile, the level number out of the top one
  ("4/5") with its step name beside it and the step's sentence on the
  plain colour of the level (level 5: the red and black chequer rising from
  the bottom right corner, `--scale-solo-fill`), ink readable on each level
  and, as its only motion, a sheen crossing it once when it comes into view
  or another day is shown (`--scale-*` tokens,
  base.css); the gauge of the scale is in the expanded tile.
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import { fade } from 'svelte/transition';
  import BadgeCertified from '../parts/BadgeCertified.svelte';
  import ReliabilityDots from '../parts/ReliabilityDots.svelte';
  import Icon from '../../components/Icon.svelte';
  import BadgeStale from '../parts/BadgeStale.svelte';
  import type { SiteStation } from '../../lib/config';
  import { i18n } from '../../lib/i18n/i18n.svelte';
  import { displayOf, itemLabel } from '../../lib/kpiView';
  import { type SoloPanel, type SoloTile, dayStep, effectStrength, splitsDays } from '../../lib/stationPage';
  import { motion } from '../../lib/transitions';
  import TileSoloEffect from './TileSoloEffect.svelte';
  import TileSoloShare from './TileSoloShare.svelte';
  import { paintsSky } from './tileSoloScene';
  import BadgeTime from '../parts/BadgeTime.svelte';

  let {
    solo,
    station,
    onopen,
  }: {
    solo: SoloTile;
    /** The resort: its name and massif go on the share image. */
    station: SiteStation;
    /** Open the expanded tile on a panel, growing from this tile's box. */
    onopen: (panel: number, from: DOMRect) => void;
  } = $props();

  const title = $derived(i18n.pick(solo.tile.title ?? solo.kpi.name));
  const effectKind = $derived(typeof solo.tile.options?.effect === 'string' ? solo.tile.options.effect : 'none');
  const display = $derived(displayOf(solo.kpi));
  const isScale = $derived(display.kind === 'scale');
  /** Top level of the scale ("/5"). */
  const top = $derived(Math.max(0, ...(display.steps ?? []).map((s) => s.value)));

  let card = $state<HTMLElement>();
  let track = $state<HTMLElement>();
  let index = $state(0);
  let canPrev = $state(false);
  let canNext = $state(false);

  const panel = $derived(solo.panels[Math.min(index, solo.panels.length - 1)]);
  const tone = $derived(panel?.item?.step?.tone);
  const strength = $derived(effectStrength(effectKind, panel?.band));
  const painted = $derived(!isScale && paintsSky(effectKind) && strength !== null);
  /** Day jumps in the top half: only when a day has several panels. */
  const split = $derived(splitsDays(solo.panels));
  const prevDay = $derived(split ? dayStep(solo.panels, index, -1) : null);
  const nextDay = $derived(split ? dayStep(solo.panels, index, 1) : null);

  /*
   * The sheen of a scale tile (a certified value: nothing louder): one band
   * of light crosses it when it comes into view, and again when another day
   * is swiped in. Each new value of `sheen` mounts a new band, which plays
   * once. Never with reduced motion.
   */
  let sheen = $state(0);
  let inView = false;
  let shownKey: string | undefined;

  $effect(() => {
    const el = card;
    if (!isScale || !el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      (entries) => {
        const now = entries.some((e) => e.isIntersecting);
        if (now && !inView) sheen++;
        inView = now;
      },
      { threshold: 0.6 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  });

  $effect(() => {
    const key = panel?.key;
    if (!isScale) return;
    if (shownKey !== undefined && key !== shownKey && inView) untrack(() => sheen++);
    shownKey = key;
  });

  function measure() {
    const el = track;
    if (!el) return;
    const width = el.clientWidth || 1;
    index = Math.max(0, Math.min(solo.panels.length - 1, Math.round(el.scrollLeft / width)));
    canPrev = el.scrollLeft > 4;
    canNext = el.scrollLeft + width < el.scrollWidth - 4;
  }

  $effect(() => {
    void solo.panels.length;
    measure();
    const el = track;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  });

  function step(direction: -1 | 1) {
    track?.scrollBy({
      left: direction * (track.clientWidth || 0),
      behavior: prefersReducedMotion.current ? 'auto' : 'smooth',
    });
  }

  /*
   * A day jump never shows the time slots it skips: the track moves at once
   * to the day's panel, which then slides in from the side it comes from
   * (and fades in), as if the days were next to each other. Instant with
   * reduced motion.
   */
  function jumpDay(i: number | null) {
    const el = track;
    if (i === null || !el) return;
    const from = index;
    el.scrollTo({ left: i * (el.clientWidth || 0), behavior: 'instant' });
    measure();
    const landed = el.children[i];
    if (prefersReducedMotion.current || !(landed instanceof HTMLElement) || typeof landed.animate !== 'function') return;
    // Its content moves, not the panel: scroll snap would follow a moving
    // snap target and show the neighbouring time slot.
    const side = i > from ? 1 : -1;
    for (const part of landed.children) {
      part.animate(
        [
          { transform: `translateX(${side * 56}px)`, opacity: 0 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 320, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' },
      );
    }
  }

  /*
   * The top half of a split tile jumps days: a layer over it takes the
   * pointer (`touch-action: pan-y`: vertical moves still scroll the page,
   * sideways ones are its own). A swipe is mostly sideways and long enough;
   * a tap opens the expanded tile like a tap on the panel below.
   */
  let swipe: { id: number; x: number; y: number } | null = null;
  let swiped = false;
  let dayZone = $state<HTMLElement>();

  function swipeStart(e: PointerEvent) {
    swiped = false;
    swipe = split && e.isPrimary ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null;
  }

  function swipeEnd(e: PointerEvent) {
    const s = swipe;
    swipe = null;
    if (!s || s.id !== e.pointerId) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    // Any real move is not a tap, even one too short to jump.
    swiped = Math.hypot(dx, dy) > 10;
    if (Math.abs(dx) < 32 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
    jumpDay(dx < 0 ? nextDay : prevDay);
  }

  function tap() {
    if (!swiped) open(index);
    swiped = false;
  }

  // A pointer layer only: keyboards and screen readers use the panels and
  // the double arrows, real buttons, so the layer has no role.
  $effect(() => {
    const el = dayZone;
    if (!el) return;
    const cancel = () => (swipe = null);
    el.addEventListener('pointerdown', swipeStart);
    el.addEventListener('pointerup', swipeEnd);
    el.addEventListener('pointercancel', cancel);
    el.addEventListener('click', tap);
    return () => {
      el.removeEventListener('pointerdown', swipeStart);
      el.removeEventListener('pointerup', swipeEnd);
      el.removeEventListener('pointercancel', cancel);
      el.removeEventListener('click', tap);
    };
  });

  function valueOf(p: SoloPanel): string {
    return p.item ? itemLabel(p.view, p.item, i18n.locale) : i18n.t('solo.noValue');
  }

  /** The value for screen readers: a scale level out of the top one, with its name ("4 sur 5 Fort"). */
  function spokenValue(p: SoloPanel): string {
    const step = p.item?.step;
    if (!step) return valueOf(p);
    return `${i18n.t('solo.ofScale', { value: valueOf(p), max: String(top) })} ${i18n.pick(step.label)}`;
  }

  function label(p: SoloPanel): string {
    const parts = [
      i18n.t('solo.panel', {
        title,
        period: i18n.pick(p.time.label),
        value: spokenValue(p),
        verdict: p.verdict ? i18n.pick(p.verdict) : '',
      }),
    ];
    if (p.item?.reliability) {
      parts.push(i18n.t('a11y.reliability', { level: i18n.t(`reliability.${p.item.reliability}`) }) + '.');
    }
    parts.push(i18n.t('solo.open'));
    return parts.join(' ');
  }

  function open(i: number) {
    if (card) onopen(i, card.getBoundingClientRect());
  }
</script>

<section class="card solo" bind:this={card} aria-labelledby="{solo.tile.id}-title">
  <div class="card-body" class:scale={isScale} class:painted class:split data-scale={tone}>
    {#if isScale && sheen > 0 && !prefersReducedMotion.current}
      {#key sheen}<span class="sheen" aria-hidden="true"></span>{/key}
    {/if}
    {#if !isScale}
      <TileSoloEffect kind={effectKind} {strength} />
    {/if}

    <div class="head">
      <h2 id="{solo.tile.id}-title" class="title">
        {#if solo.tile.icon}<Icon name={solo.tile.icon} size={18} />{/if}
        <span class="name">{title}</span>
        {#if solo.kpi.certified}<BadgeCertified size={16} />{/if}
      </h2>
      {#if panel}
        <span class="when" aria-hidden="true">
          {#key panel.key}
            <span class="badge" in:fade={{ duration: motion(180) }}><BadgeTime time={panel.time} /></span>
          {/key}
        </span>
      {/if}
    </div>

    {#if solo.panels.length === 0}
      <p class="empty">{i18n.t('solo.noPeriod')}</p>
    {:else}
      <div class="track" bind:this={track} onscroll={measure}>
        {#each solo.panels as p, i (p.key)}
          <button type="button" class="panel" aria-label={label(p)} onclick={() => open(i)}>
            {#if isScale && p.item?.step}
              <!-- A level of the scale: the number at the size of the other values, out of the top level, its name beside it. -->
              <span class="level" aria-hidden="true">
                <span class="value tabular">{valueOf(p)}<small class="of">/{top}</small></span>
                <span class="step-name">{i18n.pick(p.item.step.label)}</span>
              </span>
              {#if p.verdict && p.item.step.verdict}<span class="verdict" aria-hidden="true">{i18n.pick(p.verdict)}</span>{/if}
            {:else}
              <span class="value tabular" class:none={!p.item} aria-hidden="true">{valueOf(p)}</span>
              {#if p.verdict}<span class="verdict" aria-hidden="true">{i18n.pick(p.verdict)}</span>{/if}
            {/if}
            {#if p.item?.reliability || p.view.stale}
              <span class="foot" aria-hidden="true">
                {#if p.item?.reliability}<span class="dots"><ReliabilityDots level={p.item.reliability} size={7} /></span>{/if}
                {#if p.view.stale}<BadgeStale since={p.view.generatedAt} timezone={p.view.timezone} />{/if}
              </span>
            {/if}
          </button>
        {/each}
      </div>
      {#if split}
        <div class="days" bind:this={dayZone} aria-hidden="true"></div>
        <button
          type="button"
          class="edge day prev"
          class:shown={prevDay !== null}
          inert={prevDay === null}
          aria-label={i18n.t('solo.prevDay')}
          onclick={() => jumpDay(prevDay)}
        >
          <Icon name="chevrons-left" size={18} />
        </button>
        <button
          type="button"
          class="edge day next"
          class:shown={nextDay !== null}
          inert={nextDay === null}
          aria-label={i18n.t('solo.nextDay')}
          onclick={() => jumpDay(nextDay)}
        >
          <Icon name="chevrons-right" size={18} />
        </button>
      {/if}
      <button
        type="button"
        class="edge prev"
        class:shown={canPrev}
        inert={!canPrev}
        aria-label={i18n.t('solo.prev')}
        onclick={() => step(-1)}
      >
        <Icon name="chevron-left" size={18} />
      </button>
      <button
        type="button"
        class="edge next"
        class:shown={canNext}
        inert={!canNext}
        aria-label={i18n.t('solo.next')}
        onclick={() => step(1)}
      >
        <Icon name="chevron-right" size={18} />
      </button>
      {#if panel?.item}
        <TileSoloShare {solo} {panel} {station} host={card} {effectKind} {strength} {top} />
      {/if}
    {/if}
  </div>
</section>

<style>
  /* Same height for every solo tile: head, value, two lines of sentence, dots. */
  .card-body {
    display: grid;
    grid-template-rows: auto minmax(0, 1fr);
    height: var(--tile-solo-h);
    color: var(--ink);
    transition:
      background 0.3s ease,
      color 0.3s ease;
  }

  /* A level of an official scale fills the whole tile with its colour; the
     ink of the level keeps the text readable (≥ 4.5:1, tokens.css). */
  .card-body[data-scale] {
    background: var(--scale-solo-fill, var(--scale-bg));
    color: var(--scale-ink);
    --dot-on: currentColor;
    --dot-off: color-mix(in srgb, currentColor 30%, transparent);
  }

  /* Over a painted sky: a soft shadow lifts the text off the clouds, and
     the dots take the colour of the text (blue dots vanish on a blue sky). */
  .painted {
    --dot-on: currentColor;
    --dot-off: color-mix(in srgb, currentColor 34%, transparent);
    text-shadow: var(--solo-text-shadow);
  }

  .head {
    position: relative;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
    padding: 14px 16px 0 26px;
  }

  /* Split tile: the top half jumps days. Its layer lies over the head and
     the top of the panels; sideways moves are its own, vertical ones scroll
     the page; no text selection while dragging with a mouse. */
  .days {
    position: absolute;
    inset: 0 0 50%;
    z-index: 2;
    touch-action: pan-y;
    user-select: none;
    cursor: pointer;
  }

  .title {
    display: flex;
    align-items: center;
    gap: 7px;
    min-width: 0;
    margin: 0;
    font-family: var(--font-display);
    font-size: 1.0625rem;
    font-weight: var(--display-weight);
    letter-spacing: var(--display-tracking);
    line-height: 1.3;
    color: inherit;
  }

  .title :global(svg) {
    flex: none;
  }

  .name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .when {
    display: grid;
    flex: none;
    max-width: 62%;
  }

  /* The old and new badges share one cell while the new one fades in. */
  .badge {
    grid-area: 1 / 1;
    display: flex;
    justify-content: flex-end;
    min-width: 0;
  }

  .track {
    position: relative;
    display: flex;
    min-height: 0;
    overflow-x: auto;
    overflow-y: hidden;
    scroll-snap-type: x mandatory;
    overscroll-behavior-x: contain;
    scrollbar-width: none;
  }

  .track::-webkit-scrollbar {
    display: none;
  }

  .panel {
    display: grid;
    grid-template-rows: auto auto 1fr;
    align-content: start;
    justify-items: start;
    row-gap: 4px;
    flex: 0 0 100%;
    min-width: 0;
    /* Room on both sides for the edge arrows. */
    padding: 6px 26px 14px;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    text-align: left;
    scroll-snap-align: start;
    cursor: pointer;
  }

  .panel:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: -6px;
    border-radius: var(--radius-l);
  }

  .value {
    font-family: var(--font-display);
    font-size: 2.75rem;
    font-weight: var(--display-weight);
    letter-spacing: var(--display-tracking);
    line-height: 1.05;
    white-space: nowrap;
  }

  .value.none {
    font-size: 1.5rem;
    line-height: 1.9;
    opacity: 0.8;
  }

  /* Two lines at most (verdicts are short: VERDICT_MAX_CHARS in config.py). */
  .verdict {
    display: -webkit-box;
    max-width: 34ch;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    font-size: 0.9375rem;
    font-weight: 600;
    line-height: 1.3;
  }

  .foot {
    grid-row: 3;
    display: flex;
    align-items: center;
    gap: 10px;
    align-self: end;
  }

  .dots {
    display: inline-flex;
  }

  /* ---- Scale (avalanche danger): its own codes. ---- */

  .scale .head {
    z-index: 1;
  }

  /* One band of light, under the text, once (a new band per `sheen`). */
  .sheen {
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: linear-gradient(
      105deg,
      transparent 30%,
      var(--scale-sheen) 48%,
      var(--scale-sheen-tail) 54%,
      transparent 66%
    );
    transform: translateX(-130%);
    animation: sheen 1.7s cubic-bezier(0.45, 0, 0.2, 1) 0.25s both;
    pointer-events: none;
  }

  @keyframes sheen {
    to {
      transform: translateX(130%);
    }
  }

  /* The level at the size of the other values, "/5" small after it, the
     name of the level beside it, centred on the figures. */
  .level {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  .of {
    margin-left: 2px;
    font-size: 0.45em;
    letter-spacing: 0;
    opacity: 0.8;
  }

  .scale .verdict {
    margin-top: 2px;
  }

  .step-name {
    max-width: none;
    font-family: var(--font-display);
    font-size: 1.25rem;
    font-weight: var(--display-weight);
    letter-spacing: 0.02em;
    text-transform: uppercase;
  }

  .empty {
    padding: 10px 26px 18px;
    color: var(--ink-soft);
  }

  /* Thin arrows, centred on the height of the tile: shown only while there
     is a period that way. A split tile centres its double arrows (days) on
     its top half, the single ones (time slots) on its bottom half. */
  .edge {
    position: absolute;
    top: 50%;
    display: grid;
    place-items: center;
    width: 24px;
    height: 44px;
    padding: 0;
    border: 0;
    border-radius: 999px;
    background: none;
    color: inherit;
    opacity: 0;
    z-index: 3;
    transform: translate(var(--edge-shift), -50%);
    transition:
      opacity 0.25s ease,
      transform 0.25s ease;
    cursor: pointer;
  }

  .edge.prev {
    left: 2px;
    --edge-shift: 4px;
  }

  .edge.next {
    right: 2px;
    --edge-shift: -4px;
  }

  .edge.shown {
    opacity: 0.6;
    transform: translate(0, -50%);
  }

  .edge {
    z-index: 3;
  }

  .split .edge {
    top: 75%;
  }

  .split .edge.day {
    top: 25%;
  }

  .edge:hover,
  .edge:focus-visible {
    opacity: 1;
  }

  .edge:focus-visible {
    outline: 3px solid var(--focus);
  }

  @media (prefers-reduced-motion: reduce) {
    .card-body,
    .edge {
      transition: none;
    }

    .sheen {
      display: none;
    }
  }
</style>
