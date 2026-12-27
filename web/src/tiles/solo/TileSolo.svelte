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
  base.css); the gauge of the scale is in the expanded tile. A value whose
  band has a medal `tone` (the crus of the Millésime) takes the band's tint:
  the value in its metal, as on the ranking tile, its decimals and unit at
  half size (TileValue.svelte), and a wash of its chip from the top right corner
  (`data-band`, TILES.md §9 "Medal tones").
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
  import { displayOf, itemLabel, itemNote } from '../../lib/kpiView';
  import { type SoloPanel, type SoloTile, effectStrength } from '../../lib/stationPage';
  import { motion } from '../../lib/transitions';
  import TileArrows from '../parts/TileArrows.svelte';
  import TileSoloEffect from './TileSoloEffect.svelte';
  import TileValue from '../parts/TileValue.svelte';
  import BadgeMedal from '../parts/BadgeMedal.svelte';
  import TileSoloShare from './TileSoloShare.svelte';
  import { isStageKind, paintsSky } from './tileSoloScene';
  import { clearInks, inkTile } from './tileSoloInk';
  import { TileTrack } from '../parts/tileTrack.svelte';
  import BadgeTime from '../parts/BadgeTime.svelte';

  let {
    solo,
    station,
    day,
    onopen,
  }: {
    solo: SoloTile;
    /** The resort: its name and massif go on the share image. */
    station: SiteStation;
    /** The ski day of the day toggle: the tile shows its first panel (the whole day). */
    day?: string;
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
  const track = new TileTrack(() => solo.panels);

  const panel = $derived(solo.panels[Math.min(track.index, solo.panels.length - 1)]);
  const tone = $derived(panel?.item?.step?.tone);
  const band = $derived(isScale ? undefined : panel?.item?.tone);
  const strength = $derived(effectStrength(effectKind, panel?.band));
  const painted = $derived(!isScale && paintsSky(effectKind) && strength !== null);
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

  $effect(() => track.observe());

  // The day toggle of the station page: every tile moves to that day's first
  // panel (its whole day), with a day jump; a day the tile no longer has is
  // left as it is.
  let shownDay: string | undefined;
  $effect(() => {
    const wanted = day;
    const panels = solo.panels;
    if (!wanted || !track.el) return;
    const target = panels.findIndex((p) => p.slot.skiDay === wanted);
    untrack(() => {
      if (target < 0 || wanted === shownDay) return;
      const first = shownDay === undefined;
      shownDay = wanted;
      const current = panels[track.index]?.slot.skiDay;
      if (first && current === wanted) return;
      if (first) track.show(target);
      else track.jumpDay(target);
    });
  });

  /*
   * The ink of each text over a painted scene, read from the pixels under it
   * once the scene has settled (tileSoloInk.ts): white over a dark sky, navy
   * over bright snow.
   */
  let body = $state<HTMLElement>();
  let fx = $state<ReturnType<typeof TileSoloEffect>>();
  function ink() {
    const el = body;
    const effect = fx;
    if (!el) return;
    if (!painted || !effect) return clearInks(el);
    inkTile(el, track.el?.children[track.index] ?? null, (part) => effect.backdrop(part));
  }
  $effect(() => {
    if (!painted && body) clearInks(body);
  });

  function valueOf(p: SoloPanel): string {
    if (p.noData) return i18n.t('tile.noRanking');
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

<!-- data-band here too: the share image reads the bubble colours on the card. -->
<section
  class="card solo"
  id={solo.tile.id}
  bind:this={card}
  aria-labelledby="{solo.tile.id}-title"
  data-band={band}
  data-appearance={isStageKind(effectKind) ? 'dark' : undefined}
>
  <div
    class="card-body"
    class:scale={isScale}
    class:painted
    class:split={track.split}
    data-scale={tone}
    data-band={band}
    bind:this={body}
  >
    {#if isScale && sheen > 0 && !prefersReducedMotion.current}
      {#key sheen}<span class="sheen" aria-hidden="true"></span>{/key}
    {/if}
    {#if !isScale}
      <TileSoloEffect kind={effectKind} {strength} bind:this={fx} onsettle={ink} />
    {/if}

    <div class="head">
      <h2 id="{solo.tile.id}-title" class="title">
        {#if solo.tile.icon}<Icon name={solo.tile.icon} size={18} />{/if}
        <span class="name">{title}</span>
        {#if solo.kpi.certified}<BadgeCertified size={16} />{/if}
      </h2>
      {#if panel}
        {#if panel.view.stale}<BadgeStale since={panel.view.generatedAt} timezone={panel.view.timezone} iconOnly class="stale" />{/if}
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
      <div class="track" bind:this={track.el} onscroll={track.measure}>
        {#each solo.panels as p, i (p.key)}
          <button type="button" class="panel" class:void={p.noData} aria-label={label(p)} onclick={() => open(i)}>
            {#if p.noData}
              <!-- A day the KPI does not cover: the message alone, centred under the head. -->
              <span class="no-data" aria-hidden="true">{i18n.t('tile.noRanking')}</span>
            {:else if isScale && p.item?.step}
              <!-- A level of the scale: the number at the size of the other values, out of the top level, its name beside it. -->
              <span class="level" aria-hidden="true">
                <span class="value tabular">{valueOf(p)}<small class="of">/{top}</small></span>
                <span class="step-name">{i18n.pick(p.item.step.label)}</span>
              </span>
              {#if p.verdict && p.item.step.verdict}<span class="verdict" aria-hidden="true">{i18n.pick(p.verdict)}</span>{/if}
            {:else}
              {#if p.item && band}
                <!-- A medal tone: the value in its metal, the band's name on a medal beside it. -->
                <span class="rated" aria-hidden="true">
                  <span class="value tabular"><TileValue label={valueOf(p)} /></span>
                  <BadgeMedal label={itemNote(p.item, i18n.locale)} />
                </span>
              {:else}
                <span class="value tabular" class:none={!p.item} aria-hidden="true">{valueOf(p)}</span>
              {/if}
              {#if p.verdict}<span class="verdict" aria-hidden="true">{i18n.pick(p.verdict)}</span>{/if}
            {/if}
            {#if p.item?.reliability}
              <span class="foot" aria-hidden="true">
                <span class="dots"><ReliabilityDots level={p.item.reliability} size={7} /></span>
              </span>
            {/if}
          </button>
        {/each}
      </div>
      <TileArrows {track} ontap={() => open(track.index)} />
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

  /* The old data clock sits against the time badge, on its left. */
  .head :global(.stale) {
    margin-left: auto;
    margin-right: -4px;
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

  /* A period without data: the message centred in the room under the head, faint. */
  .panel.void {
    grid-template-rows: auto;
    place-content: center;
    justify-items: center;
    padding-bottom: 20px;
    text-align: center;
  }

  .no-data {
    font-size: 0.9375rem;
    font-weight: 600;
    opacity: 0.6;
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

  /* A medal tone: a wash of its chip (styles/base.css [data-band]). */
  .card-body[data-band] {
    background-image: radial-gradient(130% 100% at 100% 0%, var(--band-chip) 0%, transparent 70%);
  }

  /* The value in the metal of its band, as on the ranking tile (gradient
     text takes a drop-shadow, never a text-shadow: CONTEXT.md §8). */
  .card-body[data-band] .value {
    background: var(--band-ink-metal);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    filter: var(--band-ink-shadow);
    text-shadow: none;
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
  .level,
  .rated {
    display: flex;
    align-items: center;
    gap: 12px;
    max-width: 100%;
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

  @media (prefers-reduced-motion: reduce) {
    .card-body {
      transition: none;
    }

    .sheen {
      display: none;
    }
  }
</style>
