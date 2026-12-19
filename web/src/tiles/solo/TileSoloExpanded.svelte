<!--
  Expanded `solo` tile (TILES.md §2): opened by a tap on a solo tile of the
  station page, the tile grows into it and shrinks back into the tile when
  it closes (a FLIP morph: the window opens from the tile's box while its
  content slides from the tile's place; the content fades in once it has
  grown; a plain fade with reduced motion).
  Header: the tile's effect, larger, full width, the place ("Pyrénées ›
  Cauterets") at the top, then the name of the KPI, the value and its
  sentence at the bottom; it swipes through the periods like the tile
  (tileSoloTrack.svelte.ts, TileSoloArrows.svelte: when a day has several
  panels, the top half jumps days, the bottom half goes through every
  slot). Below, for the period shown: its time badge and exact date, the
  description of the KPI, then a grid of facts: the value (a scale level
  with the gauge of the scale), the likely range (8 chances in 10) or the
  scenarios giving the condition, reliability, and the rank of the resort
  among those of its massif (shown here only); a scale's official advice.
  The whole forecast chart (tiles/solo/charts/) is not shown for now.
  The "?" button blurs it and shows the explanation of the KPI on top
  (TileBack.svelte), until "?" or the back button is pressed again. Closes
  with ×, Escape (the explanation first) or the backdrop; the page behind
  is blurred and inert (App.svelte), focus goes back to the tile.
-->
<script lang="ts">
  import { prefersReducedMotion } from 'svelte/motion';
  import { fade } from 'svelte/transition';
  import BadgeCertified from '../parts/BadgeCertified.svelte';
  import BadgeStale from '../parts/BadgeStale.svelte';
  import BadgeTime from '../parts/BadgeTime.svelte';
  import ReliabilityDots from '../parts/ReliabilityDots.svelte';
  import TileBack from '../parts/TileBack.svelte';
  import Icon from '../../components/Icon.svelte';
  import { type SiteStation, massifs } from '../../lib/config';
  import { formatDriver, formatNumber } from '../../lib/format';
  import { i18n } from '../../lib/i18n/i18n.svelte';
  import { displayOf, itemLabel, itemNote } from '../../lib/kpiView';
  import { slotWhen } from '../../lib/periods';
  import { lockScroll, unlockScroll } from '../../lib/scrollLock';
  import {
    type SoloPanel,
    type SoloTile,
    effectStrength,
    favourableScenarios,
    panelRange,
  } from '../../lib/stationPage';
  import TileSoloArrows from './TileSoloArrows.svelte';
  import TileSoloEffect from './TileSoloEffect.svelte';
  import { paintsSky } from './tileSoloScene';
  import { SoloTrack } from './tileSoloTrack.svelte';

  let {
    solo,
    start,
    from,
    station,
    onclose,
  }: {
    solo: SoloTile;
    /** Panel shown first. */
    start: number;
    /** Box of the tile it grows from (and shrinks back into). */
    from: DOMRect | null;
    station: SiteStation;
    onclose: () => void;
  } = $props();

  const track = new SoloTrack(() => solo.panels);
  let explain = $state(false);
  let closing = $state(false);
  let closeButton = $state<HTMLButtonElement>();
  let box = $state<HTMLElement>();
  let frame = $state<HTMLElement>();
  let content = $state<HTMLElement>();
  let backdrop = $state<HTMLElement>();
  const reduced = $derived(prefersReducedMotion.current);
  const uid = $props.id();

  const panel = $derived(solo.panels[Math.min(track.index, solo.panels.length - 1)]);
  const item = $derived(panel?.item);
  const title = $derived(i18n.pick(solo.tile.title ?? solo.kpi.name));
  const massif = $derived(massifs.find((m) => m.id === station.massifId));
  const display = $derived(displayOf(solo.kpi));
  const isScale = $derived(display.kind === 'scale');
  /** Steps of a scale KPI (the gauge) and its top level ("/5"). */
  const steps = $derived(display.steps ?? []);
  const top = $derived(Math.max(0, ...steps.map((s) => s.value)));
  const effectKind = $derived(typeof solo.tile.options?.effect === 'string' ? solo.tile.options.effect : 'none');
  const strength = $derived(effectStrength(effectKind, panel?.band));
  const painted = $derived(!isScale && paintsSky(effectKind) && strength !== null);
  const advice = $derived(item?.step?.advice);
  const when = $derived(panel ? slotWhen(panel.slot, panel.view.timezone, i18n.locale, i18n.t) : '');
  const range = $derived(panelRange(solo.kpi, item));
  const scenarios = $derived(favourableScenarios(solo.kpi, item));
  /** Facts of the grid: an odd count lets the last one take the whole row. */
  const factCount = $derived(1 + (range || scenarios ? 1 : 0) + (item?.reliability ? 1 : 0) + (panel?.rank ? 1 : 0));

  function valueOf(p: SoloPanel): string {
    return p.item ? itemLabel(p.view, p.item, i18n.locale) : i18n.t('solo.noValue');
  }

  /** The panel shown, for screen readers (the headers of the others are hidden). */
  const spoken = $derived(
    panel
      ? i18n.t('solo.panel', {
          title,
          period: i18n.pick(panel.time.label),
          value: item?.step
            ? `${i18n.t('solo.ofScale', { value: valueOf(panel), max: String(top) })} ${i18n.pick(item.step.label)}`
            : valueOf(panel),
          verdict: panel.verdict ? i18n.pick(panel.verdict) : '',
        })
      : '',
  );

  const valueTitle = $derived(
    isScale
      ? i18n.t('zoom.level')
      : display.kind === 'value'
        ? i18n.t('zoom.median')
        : display.kind === 'levels'
          ? i18n.t('zoom.answer')
          : i18n.t('zoom.chance'),
  );

  /** "1 à 6 cm"; a single value when both ends round alike ("0 cm"). */
  const rangeText = $derived.by(() => {
    if (!range) return '';
    const decimals = solo.kpi.value?.decimals ?? 0;
    const low = formatNumber(range.low, i18n.locale, decimals);
    const high = formatDriver(range.high, i18n.locale, solo.kpi.value?.unit, decimals) ?? '';
    return low === formatNumber(range.high, i18n.locale, decimals) ? high : i18n.t('zoom.range', { low, high });
  });

  // The opening panel, at once, before the first measure.
  let placed = false;
  $effect(() => {
    const el = track.el;
    if (!el) return;
    if (!placed) {
      placed = true;
      el.scrollLeft = start * el.clientWidth;
    }
    return track.observe();
  });

  let opener: HTMLElement | null = null;
  $effect.pre(() => {
    opener ??= document.activeElement as HTMLElement | null;
  });

  $effect(() => {
    lockScroll();
    closeButton?.focus({ preventScroll: true });
    return () => {
      unlockScroll();
      const target = opener;
      requestAnimationFrame(() => target?.focus({ preventScroll: true }));
    };
  });

  /*
   * The morph (M1). The window is laid out at its own size from the start;
   * a clip opens it from the tile's box to its own, while the frame slides
   * from the tile's place to its own, so the effect behind seems to grow
   * out of the tile. Transform and clip only: no layout per frame, and the
   * canvas of the effect is never resized. The text fades in once most of
   * the way grown; closing plays it back into the tile's box, the text
   * fading first, and the window fades out at the very end over the tile.
   */
  const GROW = { duration: 460, easing: 'cubic-bezier(0.2, 0.9, 0.25, 1.04)' };
  const SHRINK = { duration: 380, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' };

  function geometry() {
    const to = box?.getBoundingClientRect();
    if (!from || !to || !to.width || !to.height) return null;
    const radius = frame ? getComputedStyle(frame).borderTopLeftRadius || '24px' : '24px';
    const t = from.top - to.top;
    const l = from.left - to.left;
    const r = to.right - from.right;
    const b = to.bottom - from.bottom;
    return {
      clip: `inset(${t}px ${r}px ${b}px ${l}px round ${radius})`,
      open: `inset(0px 0px 0px 0px round ${radius})`,
      shift: `translate(${l}px, ${t}px)`,
    };
  }

  /** The text and the controls: they fade in once grown, out before shrinking. */
  function fades(): Element[] {
    return frame ? [...frame.querySelectorAll('[data-fade], .edge')] : [];
  }

  $effect(() => {
    if (!box || !frame || typeof box.animate !== 'function') return;
    const g = reduced ? null : geometry();
    backdrop?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: reduced ? 160 : 320, easing: 'ease-out' });
    if (!g) {
      box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' });
      return;
    }
    box.animate([{ clipPath: g.clip }, { clipPath: g.open }], GROW);
    frame.animate([{ transform: g.shift }, { transform: 'none' }], GROW);
    for (const el of fades()) {
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, delay: 180, easing: 'ease-out', fill: 'backwards' });
    }
  });

  function close() {
    if (closing) return;
    closing = true;
    explain = false;
    if (!box || !frame || typeof box.animate !== 'function') return onclose();
    const g = reduced ? null : geometry();
    const fadeOut = { duration: reduced ? 140 : 300, easing: 'ease-in', fill: 'forwards' as const };
    backdrop?.animate([{ opacity: 1 }, { opacity: 0 }], fadeOut);
    if (!g) {
      box.animate([{ opacity: 1 }, { opacity: 0 }], fadeOut).finished.then(onclose, onclose);
      return;
    }
    // The header goes back to the top, under the fading text.
    content?.scrollTo({ top: 0, behavior: 'instant' });
    for (const el of fades()) el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, fill: 'forwards' });
    box.animate([{ clipPath: g.open }, { clipPath: g.clip }], { ...SHRINK, fill: 'forwards' });
    box.animate([{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], { ...SHRINK, easing: 'linear', fill: 'forwards' });
    frame
      .animate([{ transform: 'none' }, { transform: g.shift }], { ...SHRINK, fill: 'forwards' })
      .finished.then(onclose, onclose);
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    if (explain) explain = false;
    else close();
  }
</script>

<svelte:window {onkeydown} />

<div class="backdrop" bind:this={backdrop} onclick={close} aria-hidden="true"></div>
<div
  class="zoom"
  bind:this={box}
  role="dialog"
  aria-modal="true"
  aria-labelledby="{uid}-title"
  inert={closing}
>
  <div class="frame card-body" bind:this={frame}>
    <div class="content" bind:this={content} class:blurred={explain} inert={explain}>
      <h2 id="{uid}-title" class="visually-hidden">{title}, {station.shortName ?? station.name ?? station.id}</h2>
      <p class="visually-hidden" aria-live="polite">{spoken}</p>

      <!-- Header: the effect, larger; the value of each period swipes like the tile's. -->
      <div class="hero" class:painted class:scale={isScale} data-scale={item?.step?.tone}>
        {#if !isScale}
          <TileSoloEffect kind={effectKind} {strength} />
        {/if}
        <p class="place" data-fade>
          {#if massif}<span>{i18n.pick(massif.name)}</span><Icon name="chevron-right" size={14} />{/if}
          <strong>{station.shortName ?? station.name ?? station.id}</strong>
        </p>
        {#if solo.panels.length === 0}
          <p class="empty" data-fade>{i18n.t('solo.noPeriod')}</p>
        {:else}
          <div class="track" bind:this={track.el} onscroll={track.measure}>
            {#each solo.panels as p, i (p.key)}
              <div class="panel" aria-hidden="true" inert={i !== track.index}>
                <span class="kpi" data-fade>
                  {#if solo.tile.icon}<Icon name={solo.tile.icon} size={18} />{/if}
                  <span class="name">{title}</span>
                  {#if solo.kpi.certified}<BadgeCertified size={16} />{/if}
                </span>
                {#if isScale && p.item?.step}
                  <span class="level" data-fade>
                    <span class="value tabular">{valueOf(p)}<small class="of">/{top}</small></span>
                    <span class="step-name">{i18n.pick(p.item.step.label)}</span>
                  </span>
                {:else}
                  <span class="value tabular" class:none={!p.item} data-fade>{valueOf(p)}</span>
                {/if}
                {#if p.verdict}<span class="verdict" data-fade>{i18n.pick(p.verdict)}</span>{/if}
              </div>
            {/each}
          </div>
          <TileSoloArrows {track} />
        {/if}
      </div>

      {#if panel}
        <div class="below" data-fade>
          <p class="when">
            <BadgeTime time={panel.time} />
            <span>{when}</span>
            {#if panel.view.stale}<BadgeStale since={panel.view.generatedAt} timezone={panel.view.timezone} />{/if}
          </p>
          <p class="description">{i18n.pick(solo.kpi.description)}</p>

          <!-- Facts of the period shown. -->
          <dl class="facts" class:odd={factCount % 2 === 1}>
            <div class="fact" data-scale={item?.step?.tone}>
              <dt>{valueTitle}</dt>
              <dd class="big tabular">
                {item ? valueOf(panel) : i18n.t('solo.noValue')}{#if item?.step}<small class="of">/{top}</small>{/if}
              </dd>
              {#if item?.step}
                <dd class="gauge" aria-hidden="true">
                  {#each steps as s (s.value)}
                    <i data-scale={s.tone} class:current={s.value === item.step.value}></i>
                  {/each}
                </dd>
              {:else if item && itemNote(item, i18n.locale)}
                <dd class="sub">{itemNote(item, i18n.locale)}</dd>
              {/if}
            </div>
            {#if range}
              <div class="fact">
                <dt>{i18n.t('zoom.rangeTitle')}</dt>
                <dd class="big tabular">{rangeText}</dd>
                <dd class="sub">{i18n.t('zoom.rangeSub')}</dd>
              </div>
            {:else if scenarios}
              <div class="fact">
                <dt>{i18n.t('zoom.scenarios')}</dt>
                <dd class="big tabular">{i18n.t('zoom.scenariosValue', { count: scenarios.count, of: scenarios.of })}</dd>
                <dd class="sub">{i18n.t('zoom.scenariosSub')}</dd>
              </div>
            {/if}
            {#if item?.reliability}
              <div class="fact">
                <dt>{i18n.t('tile.reliability')}</dt>
                <dd class="big">{i18n.t(`reliability.${item.reliability}`)}</dd>
                <dd class="sub dots"><ReliabilityDots level={item.reliability} size={8} /></dd>
              </div>
            {/if}
            {#if panel.rank}
              <div class="fact">
                <dt>{i18n.t('zoom.rankTitle')}</dt>
                <dd class="big tabular" aria-label={i18n.t('zoom.rankLabel', { rank: panel.rank, count: panel.count })}>
                  {i18n.t('zoom.rank', { rank: panel.rank, count: panel.count })}
                </dd>
                {#if massif}<dd class="sub">{i18n.pick(massif.name)}</dd>{/if}
              </div>
            {/if}
          </dl>

          {#if advice}
            <p class="advice"><strong>{i18n.t('zoom.advice')}</strong> {i18n.pick(advice)}</p>
          {/if}
        </div>
      {/if}
    </div>

    {#if explain && panel}
      <div class="explain" transition:fade={{ duration: reduced ? 0 : 160 }}>
        <TileBack tile={solo.tile} view={panel.view} time={panel.time} />
        <button type="button" class="back" onclick={() => (explain = false)}>
          <Icon name="chevron-left" size={18} />
          {i18n.t('zoom.back')}
        </button>
      </div>
    {/if}

    <div class="tools" data-fade>
      <button
        type="button"
        class="tool"
        aria-label={i18n.t('zoom.explain')}
        aria-pressed={explain}
        onclick={() => (explain = !explain)}
      >
        <Icon name="help" size={20} />
      </button>
      <button bind:this={closeButton} type="button" class="tool" aria-label={i18n.t('zoom.close')} onclick={close}>
        <Icon name="close" size={20} />
      </button>
    </div>
  </div>
</div>

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    z-index: 40;
    background: var(--scrim);
    -webkit-backdrop-filter: blur(14px) saturate(120%);
    backdrop-filter: blur(14px) saturate(120%);
  }

  .zoom {
    position: fixed;
    inset: calc(env(safe-area-inset-top) + 16px) var(--gutter) calc(env(safe-area-inset-bottom) + 16px);
    z-index: 41;
    width: min(560px, calc(100vw - 2 * var(--gutter)));
    margin: 0 auto;
  }

  /* Solid, like the tile it grows from: the page never shows through it
     while the blur behind fades in. */
  .frame {
    position: relative;
    height: 100%;
    background: var(--surface);
  }

  .content {
    height: 100%;
    overflow-y: auto;
    overscroll-behavior: contain;
    transition: filter 0.2s ease;
  }

  .content.blurred {
    filter: blur(10px);
  }

  /* ---- Header ---- */

  .hero {
    position: relative;
    height: var(--tile-expanded-hero-h);
    overflow: hidden;
    color: var(--ink);
    transition:
      background 0.3s ease,
      color 0.3s ease;
  }

  .hero[data-scale] {
    background: var(--scale-solo-fill, var(--scale-bg));
    color: var(--scale-ink);
  }

  .painted {
    text-shadow: var(--solo-text-shadow);
  }

  .place {
    position: absolute;
    top: 16px;
    left: 16px;
    z-index: 4;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    max-width: calc(100% - 140px); /* the two tool buttons */
    min-height: 2rem;
    padding: 0 12px;
    border-radius: 999px;
    background: var(--expanded-glass);
    -webkit-backdrop-filter: blur(12px) saturate(140%);
    backdrop-filter: blur(12px) saturate(140%);
    color: var(--ink);
    font-size: 0.8125rem;
    font-weight: 600;
    text-shadow: none;
    white-space: nowrap;
    overflow: hidden;
  }

  .place span {
    color: var(--ink-soft);
  }

  .place strong {
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .track {
    position: absolute;
    inset: 0;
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

  .panel {
    display: grid;
    align-content: end;
    justify-items: start;
    row-gap: 6px;
    flex: 0 0 100%;
    min-width: 0;
    /* Room on both sides for the edge arrows. */
    padding: 64px 30px 22px;
    scroll-snap-align: start;
  }

  .kpi {
    display: flex;
    align-items: center;
    gap: 7px;
    max-width: 100%;
    font-family: var(--font-display);
    font-size: 1.125rem;
    font-weight: var(--display-weight);
    letter-spacing: var(--display-tracking);
    line-height: 1.3;
  }

  .kpi :global(svg) {
    flex: none;
  }

  .name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .value {
    font-family: var(--font-display);
    /* Large, but clear of the snow stakes drawn on the right (STAKE). */
    font-size: 3.75rem;
    font-weight: var(--display-weight);
    letter-spacing: var(--display-tracking);
    line-height: 1;
    white-space: nowrap;
  }

  .value.none {
    font-size: 2rem;
    line-height: 1.6;
    opacity: 0.8;
  }

  .verdict {
    max-width: 34ch;
    font-size: 1.0625rem;
    font-weight: 600;
    line-height: 1.35;
  }

  .level {
    display: flex;
    align-items: center;
    gap: 14px;
  }

  .of {
    margin-left: 2px;
    font-size: 0.45em;
    letter-spacing: 0;
    opacity: 0.8;
  }

  .step-name {
    font-family: var(--font-display);
    font-size: 1.5rem;
    font-weight: var(--display-weight);
    letter-spacing: 0.02em;
    text-transform: uppercase;
  }

  .empty {
    position: absolute;
    inset: auto 0 0;
    padding: 0 30px 24px;
    color: var(--ink-soft);
  }

  /* ---- Below the header ---- */

  .below {
    display: grid;
    gap: 14px;
    padding: 16px 18px 24px;
  }

  .when {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 10px;
    font-size: 0.9375rem;
    font-weight: 600;
    color: var(--ink);
  }

  .description {
    font-size: 0.9375rem;
    line-height: 1.45;
    color: var(--ink-soft);
  }

  .facts {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
    margin: 0;
  }

  .facts.odd .fact:last-child {
    grid-column: 1 / -1;
  }

  .fact {
    display: grid;
    align-content: start;
    gap: 4px;
    min-width: 0;
    padding: 14px;
    border-radius: var(--radius-m);
    background: var(--surface-2);
    color: var(--ink);
  }

  .fact[data-scale] {
    background: var(--scale-solo-fill, var(--scale-bg));
    color: var(--scale-ink);
  }

  dt {
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--ink-soft);
  }

  .fact[data-scale] dt {
    color: inherit;
    opacity: 0.85;
  }

  dd {
    margin: 0;
    min-width: 0;
  }

  .big {
    font-family: var(--font-display);
    font-size: 1.375rem;
    font-weight: var(--display-weight);
    letter-spacing: var(--display-tracking);
    line-height: 1.2;
  }

  .big::first-letter {
    text-transform: uppercase;
  }

  .sub {
    font-size: 0.8125rem;
    line-height: 1.35;
  }

  .dots {
    display: flex;
    padding-top: 2px;
  }

  /* The five levels of the scale in their colours, the current one raised
     (each swatch sets its own --scale-swatch: base.css). */
  .gauge {
    display: flex;
    align-items: flex-end;
    gap: 4px;
    width: fit-content;
    padding: 4px 0 2px;
  }

  .gauge i {
    display: block;
    width: 22px;
    height: 8px;
    border-radius: 3px;
    background: var(--scale-swatch);
    box-shadow: inset 0 0 0 1.5px color-mix(in srgb, currentColor 60%, transparent);
  }

  .gauge i.current {
    height: 14px;
    box-shadow: inset 0 0 0 2px currentColor;
  }

  .advice {
    padding: 14px;
    border-radius: var(--radius-m);
    background: var(--surface-2);
    font-size: 0.9375rem;
    line-height: 1.45;
  }

  .explain {
    position: absolute;
    inset: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    /* Room for the two tool buttons above the explanation. */
    padding: 64px 6px 18px;
    background: color-mix(in srgb, var(--surface) 72%, transparent);
  }

  .back {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 2.75rem;
    margin: 8px 12px 0;
    padding: 0 16px;
    border-radius: 999px;
    border: 1px solid var(--line);
    background: var(--surface);
    color: var(--ink);
    font: inherit;
    font-weight: 600;
    cursor: pointer;
  }

  .tools {
    position: absolute;
    top: 10px;
    right: 10px;
    z-index: 5;
    display: flex;
    gap: 8px;
  }

  .tool {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: 999px;
    border: 1px solid var(--glass-edge);
    background: var(--expanded-glass);
    -webkit-backdrop-filter: blur(12px) saturate(140%);
    backdrop-filter: blur(12px) saturate(140%);
    color: var(--ink);
    cursor: pointer;
  }

  .tool[aria-pressed='true'] {
    border-color: var(--brand);
    background: var(--brand);
    color: var(--on-brand);
  }

  .tool:focus-visible,
  .back:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    .content,
    .hero {
      transition: none;
    }
  }

  @media (prefers-reduced-transparency: reduce) {
    .backdrop {
      background: var(--scrim-solid);
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
    }

    .explain {
      background: var(--surface);
    }

    .place,
    .tool {
      background: var(--surface);
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
    }
  }
</style>
