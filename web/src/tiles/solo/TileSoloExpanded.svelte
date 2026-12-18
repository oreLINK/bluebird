<!--
  Expanded `solo` tile (TILES.md §2): opened by a tap on a
  solo tile of the station page, it grows from that tile to almost the whole
  window. From the top: the description of the KPI; the period chosen with
  its value (a scale level: "4/5" and its name, the gauge of the whole scale
  in its colours), reliability and the rank of the resort among those of its
  massif (shown here only); its sentence (and a scale's official advice);
  then the whole forecast of the KPI for the resort, drawn by the chart of
  the tile option `chart` (tiles/solo/charts/, lib/zoomChart.ts) or listed (a tap
  on a mark or a row shows its period on top).
  The "?" button blurs it and shows the explanation of the KPI on top
  (TileBack.svelte, the back of the ranking tiles), until "?" or the back
  button is pressed again. Closes with ×, Escape (the explanation first) or
  the backdrop (at once: no closing animation, its data are gone); the page
  behind is blurred and inert (App.svelte), focus goes back to the tile.
-->
<script lang="ts">
  import { cubicOut } from 'svelte/easing';
  import { prefersReducedMotion } from 'svelte/motion';
  import { fade } from 'svelte/transition';
  import BadgeCertified from '../parts/BadgeCertified.svelte';
  import ReliabilityDots from '../parts/ReliabilityDots.svelte';
  import Icon from '../../components/Icon.svelte';
  import { i18n } from '../../lib/i18n/i18n.svelte';
  import { displayOf, itemLabel, itemNote } from '../../lib/kpiView';
  import { lockScroll, unlockScroll } from '../../lib/scrollLock';
  import type { SoloTile } from '../../lib/stationPage';
  import TileBack from '../parts/TileBack.svelte';
  import BadgeTime from '../parts/BadgeTime.svelte';
  import ChartForecast from './charts/ChartForecast.svelte';

  let {
    solo,
    start,
    from,
    stationName,
    onclose,
  }: {
    solo: SoloTile;
    /** Panel shown first. */
    start: number;
    /** Box of the tile it grows from. */
    from: DOMRect | null;
    stationName: string;
    onclose: () => void;
  } = $props();

  // The opening panel is read once: the rows then choose it.
  // svelte-ignore state_referenced_locally
  let selected = $state(start);
  let explain = $state(false);
  let closeButton = $state<HTMLButtonElement>();
  const reduced = $derived(prefersReducedMotion.current);

  const panel = $derived(solo.panels[Math.min(selected, solo.panels.length - 1)]);
  const title = $derived(i18n.pick(solo.tile.title ?? solo.kpi.name));
  const advice = $derived(panel?.item?.step?.advice);
  /** Steps of a scale KPI (the gauge) and its top level ("/5"). */
  const steps = $derived(displayOf(solo.kpi).steps ?? []);
  const top = $derived(Math.max(0, ...steps.map((s) => s.value)));
  const uid = $props.id();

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

  function onkeydown(event: KeyboardEvent) {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    if (explain) explain = false;
    else onclose();
  }

  /** Grows from the tile's box to its own (transform only), the content fading in. */
  function grow(node: HTMLElement, { origin, duration }: { origin: DOMRect | null; duration: number }) {
    const to = node.getBoundingClientRect();
    if (!origin || !to.width || !to.height || duration === 0) return { duration };
    const sx = origin.width / to.width;
    const sy = origin.height / to.height;
    const dx = origin.left - to.left;
    const dy = origin.top - to.top;
    return {
      duration,
      easing: cubicOut,
      css: (t: number, u: number) =>
        `transform-origin: 0 0; transform: translate(${dx * u}px, ${dy * u}px) scale(${sx + (1 - sx) * t}, ${sy + (1 - sy) * t}); opacity: ${Math.min(1, 0.4 + t)};`,
    };
  }
</script>

<svelte:window {onkeydown} />

<!-- Opening transitions only: App.svelte removes the zoom with its data, so no outro could read them. -->
<div class="backdrop" in:fade={{ duration: reduced ? 0 : 200 }} onclick={onclose} aria-hidden="true"></div>
<div
  class="zoom"
  role="dialog"
  aria-modal="true"
  aria-labelledby="{uid}-title"
  in:grow={{ origin: from, duration: reduced ? 0 : 320 }}
>
  <div class="frame card-body">
    <div class="content" class:blurred={explain} inert={explain}>
      <header class="head">
        <div class="names">
          <p class="eyebrow">{stationName}</p>
          <h2 id="{uid}-title">
            {#if solo.tile.icon}<span class="icon"><Icon name={solo.tile.icon} size={20} /></span>{/if}{title}{#if solo.kpi.certified}<span
                class="icon after"><BadgeCertified size={18} /></span
              >{/if}
          </h2>
        </div>
      </header>

      <!-- Order: what the KPI says, the value of the chosen period, its sentence, then the whole forecast. -->
      <p class="description">{i18n.pick(solo.kpi.description)}</p>

      {#if panel}
        <div class="chosen" aria-live="polite">
          <section class="now" data-scale={panel.item?.step?.tone}>
            <BadgeTime time={panel.time} onImage={!!panel.item?.step} />
            <span class="visually-hidden">{i18n.pick(panel.time.label)}</span>
            <p class="value tabular">
              {panel.item ? itemLabel(panel.view, panel.item, i18n.locale) : i18n.t('solo.noValue')}{#if panel.item?.step}<small
                  class="of">/{top}</small
                ><span class="step">{i18n.pick(panel.item.step.label)}</span>{/if}
            </p>
            <!-- A scale level: the gauge of the whole scale in its colours. -->
            {#if panel.item?.step}
              <span class="gauge" aria-hidden="true">
                {#each steps as s (s.value)}
                  <i data-scale={s.tone} class:current={s.value === panel.item.step.value}></i>
                {/each}
              </span>
            {/if}
            <div class="facts">
              {#if panel.item && itemNote(panel.item, i18n.locale)}
                <span>{itemNote(panel.item, i18n.locale)}</span>
              {/if}
              {#if panel.item?.reliability}
                <span class="fact">
                  {i18n.t('tile.reliability')}
                  <ReliabilityDots level={panel.item.reliability} size={7} />
                  <span class="visually-hidden">{i18n.t(`reliability.${panel.item.reliability}`)}</span>
                </span>
              {/if}
              {#if panel.rank}
                <span
                  class="fact"
                  aria-label={i18n.t('zoom.rankLabel', { rank: panel.rank, count: panel.count })}
                  role="img"
                >
                  {i18n.t('zoom.rankTitle')}
                  <strong class="tabular">{i18n.t('zoom.rank', { rank: panel.rank, count: panel.count })}</strong>
                </span>
              {/if}
            </div>
          </section>

          {#if panel.verdict || advice}
            <div class="text">
              {#if panel.verdict}<p class="verdict">{i18n.pick(panel.verdict)}</p>{/if}
              {#if advice}
                <p class="advice"><strong>{i18n.t('zoom.advice')}</strong> {i18n.pick(advice)}</p>
              {/if}
            </div>
          {/if}
        </div>
      {/if}

      <ChartForecast {solo} {selected} onselect={(i) => (selected = i)} />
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

    <div class="tools">
      <button
        type="button"
        class="tool"
        aria-label={i18n.t('zoom.explain')}
        aria-pressed={explain}
        onclick={() => (explain = !explain)}
      >
        <Icon name="help" size={20} />
      </button>
      <button bind:this={closeButton} type="button" class="tool" aria-label={i18n.t('zoom.close')} onclick={onclose}>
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

  .frame {
    position: relative;
    height: 100%;
    background: var(--sheet-bg, var(--surface));
  }

  .content {
    height: 100%;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 18px 18px 24px;
    transition: filter 0.2s ease;
  }

  .content.blurred {
    filter: blur(10px);
  }

  .head {
    padding-right: 104px; /* the two tool buttons */
  }

  .eyebrow {
    font-size: 0.8125rem;
    font-weight: 600;
    color: var(--ink-soft);
  }

  h2 {
    margin: 2px 0 0;
    line-height: 1.2;
    font-family: var(--font-display);
    font-size: 1.5rem;
    font-weight: var(--display-weight);
    letter-spacing: var(--display-tracking);
    color: var(--ink);
  }

  h2 .icon {
    display: inline-flex;
    margin-right: 8px;
    vertical-align: -2px;
  }

  h2 .icon.after {
    margin: 0 0 0 8px;
  }

  .description {
    margin-top: 10px;
    font-size: 0.9375rem;
    line-height: 1.45;
    color: var(--ink-soft);
  }

  .chosen {
    display: grid;
    gap: 12px;
    margin-top: 16px;
  }

  .now {
    display: grid;
    justify-items: start;
    gap: 8px;
    padding: 16px;
    border-radius: var(--radius-m);
    background: var(--surface-2);
    color: var(--ink);
  }

  .now[data-scale] {
    background: var(--scale-solo-fill, var(--scale-bg));
    color: var(--scale-ink);
    --dot-on: currentColor;
    --dot-off: color-mix(in srgb, currentColor 30%, transparent);
  }

  .value {
    font-family: var(--font-display);
    font-size: 3.5rem;
    font-weight: var(--display-weight);
    letter-spacing: var(--display-tracking);
    line-height: 1.05;
  }

  .of {
    margin-left: 2px;
    font-size: 0.45em;
    letter-spacing: 0;
    opacity: 0.8;
  }

  /* The five levels of the scale in their colours, the current one raised
     (each swatch sets its own --scale-swatch: base.css). */
  .gauge {
    display: flex;
    align-items: flex-end;
    gap: 4px;
    width: fit-content;
  }

  .gauge i {
    display: block;
    width: 26px;
    height: 9px;
    border-radius: 3px;
    background: var(--scale-swatch);
    box-shadow: inset 0 0 0 1.5px color-mix(in srgb, currentColor 60%, transparent);
  }

  .gauge i.current {
    height: 16px;
    box-shadow: inset 0 0 0 2px currentColor;
  }

  .step {
    margin-left: 10px;
    font-family: var(--font-sans);
    font-size: 1.125rem;
    font-weight: 700;
    letter-spacing: 0;
    text-transform: uppercase;
    vertical-align: 0.6em;
  }

  .text {
    display: grid;
    gap: 6px;
    padding: 0 4px;
  }

  .verdict {
    font-size: 1.0625rem;
    font-weight: 650;
    line-height: 1.35;
  }

  .advice {
    font-size: 0.9375rem;
    line-height: 1.45;
  }

  .facts {
    display: flex;
    flex-wrap: wrap;
    gap: 6px 16px;
    font-size: 0.875rem;
  }

  .fact {
    display: inline-flex;
    align-items: center;
    gap: 6px;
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
    top: 12px;
    right: 12px;
    display: flex;
    gap: 8px;
  }

  .tool {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: var(--radius-s);
    border: 1px solid var(--line);
    background: var(--surface);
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
    .content {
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
  }
</style>
