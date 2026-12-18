<!--
  The best stations of a KPI as betting-style "odds buttons": name, value
  ("82 %" for live KPIs, "4,43 m" for season KPIs, lib/kpiView.ts) and,
  for live KPIs, reliability dots (ReliabilityDots); a bar below each. `overlay` adapts the bars for a photo or illustration background
  (TileFull).
  `compact`: shorter boxes (one line of name, smaller value) for the compact
  tiles, so two of them stack beside a banner tile.
  `details`: when true, each box is a button that shows the station details
  (tile option `details`); when false (the default for now) each box is a
  link to the station page (lib/routes.ts), which never flips the tile.
  `scale` display (avalanche danger): each box and its bar take the colour of
  the level (`data-scale`, tokens in styles/base.css), on the card as on an
  image; the box shows the number only, the level names are on the back.
-->
<script lang="ts">
  import ReliabilityDots from '../parts/ReliabilityDots.svelte';
  import { formatOdds } from '../../lib/format';
  import { router } from '../../lib/router.svelte';
  import type { Route } from '../../lib/routes';
  import { i18n } from '../../lib/i18n/i18n.svelte';
  import { type KpiView, type RankItem, fullName, itemLabel, shortName } from '../../lib/kpiView';
  import { itemSummary } from '../summary';

  let {
    tileId,
    label,
    view,
    top,
    selected,
    onselect,
    showOdds = false,
    overlay = false,
    compact = false,
    details = false,
  }: {
    tileId: string;
    label: string;
    view: KpiView;
    top: RankItem[];
    selected: string | null;
    onselect: (stationId: string) => void;
    showOdds?: boolean;
    overlay?: boolean;
    compact?: boolean;
    details?: boolean;
  } = $props();

  const summary = (item: RankItem, index: number) =>
    itemSummary(view, item, index + 1, fullName(view, item.stationId), i18n);
  const stationRoute = (stationId: string): Route => ({ kind: 'station', massif: view.massifId, station: stationId });
</script>

{#snippet face(item: RankItem)}
  <span class="odd-name" aria-hidden="true">{shortName(view, item.stationId)}</span>
  <span class="odd-value tabular" aria-hidden="true">{itemLabel(view, item, i18n.locale)}</span>
  {#if item.reliability}
    <ReliabilityDots level={item.reliability} size={5} />
  {:else}
    <span class="odd-gap" aria-hidden="true"></span>
  {/if}
  {#if showOdds}
    <span class="odd-odds tabular" aria-hidden="true">
      {i18n.t('tile.odds', { odds: formatOdds(item.value, i18n.locale) })}
    </span>
  {/if}
{/snippet}

<div class="odds" class:overlay class:compact role="group" aria-label={label} style="--n: {top.length}">
  {#each top as item, index (item.stationId)}
    <div class="odd" data-scale={item.step?.tone}>
      {#if details && item.entry}
        <button
          type="button"
          class="odd-button"
          data-scale={item.step?.tone}
          aria-pressed={selected === item.stationId}
          aria-controls="{tileId}-top-details"
          aria-label={summary(item, index)}
          onclick={() => onselect(item.stationId)}
        >
          {@render face(item)}
        </button>
      {:else}
        <a
          class="odd-button static"
          data-scale={item.step?.tone}
          href={router.href(stationRoute(item.stationId))}
          onclick={(event) => router.follow(event, stationRoute(item.stationId))}
        >
          <span class="visually-hidden">{summary(item, index)}. {i18n.t('ranking.openStation', { station: fullName(view, item.stationId) })}</span>
          {@render face(item)}
        </a>
      {/if}
      <span class="odd-bar" aria-hidden="true"><span style="--p: {item.share}"></span></span>
    </div>
  {/each}
</div>

<style>
  .odds {
    display: grid;
    grid-template-columns: repeat(var(--n, 3), minmax(0, 1fr));
    gap: 8px;
    padding-top: 6px;
  }

  .odd {
    display: grid;
    gap: 7px;
    min-width: 0;
  }

  .odd-button {
    position: relative;
    display: grid;
    /* Fixed size: two lines of name (2 × 0.75rem × 1.2), the percentage and the dots. */
    grid-template-rows: 1.8rem auto auto;
    justify-items: center;
    align-items: center;
    gap: 3px;
    height: var(--odds-button-h);
    padding: 10px 6px 8px;
    border-radius: var(--radius-m);
    /* Glass button (design "Nuit étoilée"); solid in themes that set --odds-glass: 100%. */
    border: 1px solid var(--glass-edge);
    background: color-mix(in srgb, var(--pill-bg) var(--odds-glass), transparent);
    box-shadow:
      inset 0 1px 0 var(--glass-hi),
      0 6px 16px -8px rgba(0, 0, 0, 0.3);
    -webkit-backdrop-filter: blur(12px) saturate(1.5);
    backdrop-filter: blur(12px) saturate(1.5);
    color: var(--pill-ink);
    text-align: center;
    cursor: pointer;
    /* Empty reliability dots in the ink colour, so they show on the light-blue button. */
    --dot-off: color-mix(in oklch, currentColor 22%, transparent);
    transition:
      background 0.15s ease,
      color 0.15s ease;
  }

  .odd-button.static {
    text-decoration: none;
  }

  .odd-button.static:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: 2px;
  }

  .odd-button[aria-pressed='true'] {
    --dot-on: currentColor;
    background: var(--pill-active-bg);
    border-color: var(--pill-active-bg);
    color: var(--pill-active-ink);
  }

  /* On an image (full tiles): white glass with white text, and reliability
     dots in the text colour (blue dots vanish on a dark photo). */
  .overlay .odd-button {
    --dot-on: currentColor;
    --dot-off: color-mix(in oklch, currentColor 35%, transparent);
    border-color: var(--odds-overlay-edge);
    background: var(--odds-overlay-bg);
    color: var(--odds-overlay-ink);
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.45),
      0 6px 16px -8px rgba(0, 0, 0, 0.6);
  }

  .overlay .odd-button[aria-pressed='true'] {
    background: var(--pill-active-bg);
    border-color: var(--pill-active-bg);
    color: var(--pill-active-ink);
  }

  /* `scale` display: a solid button in the colour of the level, on the card and
     on an image alike; a patterned level (danger 5) outlines its number and
     lays the name and the dots on a dark plate (styles/base.css). */
  .odd-button[data-scale],
  .overlay .odd-button[data-scale] {
    --dot-on: currentColor;
    --dot-off: color-mix(in oklch, currentColor 28%, transparent);
    border-color: var(--scale-edge, color-mix(in srgb, var(--scale-bg) 70%, #000000));
    background: var(--scale-fill, var(--scale-bg));
    color: var(--scale-ink);
    box-shadow:
      inset 0 1px 0 rgba(255, 255, 255, 0.4),
      0 6px 16px -8px rgba(0, 0, 0, 0.35);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
  }

  .odd-button[data-scale] .odd-value {
    text-shadow: var(--scale-number-shadow, none);
  }

  .odd-button[data-scale] .odd-name {
    padding: var(--scale-plate-pad, 0);
    border-radius: 6px;
    background: var(--scale-plate, transparent);
  }

  .odd-button[data-scale] :global(.dots) {
    padding: var(--scale-dots-pad, 0);
    border-radius: 999px;
    background: var(--scale-plate, transparent);
  }

  .odd[data-scale] .odd-bar > span,
  .overlay .odd[data-scale] .odd-bar > span {
    background: var(--scale-bg);
  }

  @media (prefers-reduced-transparency: reduce) {
    .odd-button {
      background: var(--pill-bg);
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
    }
  }

  .odd-name {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    overflow: hidden;
    font-size: 0.75rem;
    font-weight: 600;
    line-height: 1.2;
    overflow-wrap: anywhere;
  }

  .odd-gap {
    height: 5px;
  }

  .odd-value {
    font-family: var(--font-display);
    letter-spacing: var(--display-tracking);
    font-size: 1.5rem;
    font-weight: var(--display-weight);
    line-height: 1.05;
  }

  .compact {
    padding-top: 2px;
  }

  .compact .odd {
    gap: 6px;
  }

  .compact .odd-button {
    grid-template-rows: 0.825rem auto auto;
    gap: 2px;
    height: var(--odds-button-compact-h);
    padding: 6px 6px 5px;
  }

  .compact .odd-name {
    -webkit-line-clamp: 1;
    line-clamp: 1;
    font-size: 0.6875rem;
  }

  .compact .odd-value {
    font-size: 1.1875rem;
  }

  .odd-odds {
    font-size: 0.6875rem;
    font-weight: 600;
    opacity: 0.85;
  }

  .odd-bar {
    display: block;
    height: 4px;
    margin: 0 8px;
    border-radius: 999px;
    background: var(--track);
    overflow: hidden;
  }

  .overlay .odd-bar {
    background: rgba(255, 255, 255, 0.28);
  }

  .odd-bar > span {
    display: block;
    height: 100%;
    width: calc(var(--p) * 100%);
    border-radius: inherit;
    background: color-mix(in oklch, var(--prob-high) calc(var(--p) * 100%), var(--prob-low));
  }

  .overlay .odd-bar > span {
    background: var(--sky);
  }
</style>
