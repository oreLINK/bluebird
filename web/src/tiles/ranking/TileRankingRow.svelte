<!--
  One ranked station: rank, name (with reliability dots for live KPIs), bar
  and value pill. Shared by every tile type and both KPI kinds (lib/kpiView.ts).
  With `details` (live only), the row is a button that toggles its
  TileRankingDetails; without (the default for now), the row is a link to the
  station page (lib/routes.ts), which never flips the tile.
-->
<script lang="ts">
  import ReliabilityDots from '../parts/ReliabilityDots.svelte';
  import Icon from '../../components/Icon.svelte';
  import BadgeValue from '../parts/BadgeValue.svelte';
  import { formatOdds } from '../../lib/format';
  import { router } from '../../lib/router.svelte';
  import type { Route } from '../../lib/routes';
  import { i18n } from '../../lib/i18n/i18n.svelte';
  import { type KpiView, type RankItem, fullName, itemLabel, itemNote, shortName } from '../../lib/kpiView';
  import TileRankingDetails from './TileRankingDetails.svelte';
  import { itemSummary } from '../summary';

  let {
    id,
    rank,
    item,
    view,
    open,
    ontoggle,
    showOdds = false,
    showWindow = false,
    details = false,
  }: {
    id: string;
    rank: number;
    item: RankItem;
    view: KpiView;
    open: boolean;
    ontoggle: () => void;
    showOdds?: boolean;
    showWindow?: boolean;
    details?: boolean;
  } = $props();

  const summary = $derived(itemSummary(view, item, rank, fullName(view, item.stationId), i18n));
  const interactive = $derived(details && !!item.entry);
  const stationRoute = $derived<Route>({ kind: 'station', massif: view.massifId, station: item.stationId });
</script>

{#snippet cells()}
  <span class="rank tabular" aria-hidden="true">{rank}</span>
  <span class="who" aria-hidden="true">
    <span class="name-line">
      <span class="name">{shortName(view, item.stationId)}</span>
      {#if item.reliability}<ReliabilityDots level={item.reliability} size={5} />{/if}
    </span>
    <span class="bar" data-scale={item.step?.tone}><span style="--p: {item.share}"></span></span>
  </span>
  <span aria-hidden="true">
    <BadgeValue
      scale={item.step?.tone}
      label={itemLabel(view, item, i18n.locale)}
      odds={itemNote(item, i18n.locale) ||
        (showOdds ? i18n.t('tile.odds', { odds: formatOdds(item.value, i18n.locale) }) : '')}
    />
  </span>
{/snippet}

<li class:open>
  {#if interactive}
    <button
      type="button"
      class="row"
      aria-expanded={open}
      aria-controls="{id}-details"
      aria-label={summary}
      onclick={ontoggle}
    >
      {@render cells()}
      <Icon name="chevron" size={18} class="chevron" />
    </button>
  {:else}
    <a class="row static" href={router.href(stationRoute)} onclick={(event) => router.follow(event, stationRoute)}>
      <span class="visually-hidden">{summary}. {i18n.t('ranking.openStation', { station: fullName(view, item.stationId) })}</span>
      {@render cells()}
    </a>
  {/if}
  {#if interactive && open && item.entry}
    <div class="details-wrap">
      <TileRankingDetails
        id="{id}-details"
        entry={item.entry}
        kpi={view.kpi}
        station={view.stations[item.stationId]}
        timezone={view.timezone}
        {showWindow}
      />
    </div>
  {/if}
</li>

<style>
  li {
    list-style: none;
    border-bottom: 1px solid var(--line);
  }

  li:last-child {
    border-bottom: 0;
  }

  .row {
    display: grid;
    grid-template-columns: 1.5rem minmax(0, 1fr) auto 18px;
    align-items: center;
    gap: 10px;
    width: 100%;
    min-height: 3.5rem;
    padding: 8px 4px;
    border: 0;
    background: transparent;
    text-align: left;
    cursor: pointer;
  }

  .row.static {
    grid-template-columns: 1.5rem minmax(0, 1fr) auto;
    color: inherit;
    text-decoration: none;
  }

  .row.static:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: -3px;
  }

  .rank {
    font-size: 0.9375rem;
    font-weight: 700;
    color: var(--ink-faint);
    text-align: center;
  }

  .who {
    display: grid;
    gap: 6px;
    min-width: 0;
  }

  .name-line {
    display: flex;
    align-items: center;
    gap: 8px;
    min-width: 0;
  }

  .name-line :global(.dots) {
    flex: none;
  }

  .name {
    display: -webkit-box;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
    overflow: hidden;
    font-weight: 600;
    font-size: 0.9375rem;
    line-height: 1.25;
    overflow-wrap: anywhere;
  }

  .bar {
    display: block;
    height: 4px;
    border-radius: 999px;
    background: var(--track);
    overflow: hidden;
  }

  .bar > span {
    display: block;
    height: 100%;
    width: calc(var(--p) * 100%);
    border-radius: inherit;
    background: color-mix(in oklch, var(--prob-high) calc(var(--p) * 100%), var(--prob-low));
  }

  /* `scale` display: the bar in the colour of the level. */
  .bar[data-scale] > span {
    background: var(--scale-bg);
  }

  .row :global(.chevron) {
    color: var(--ink-faint);
    transition: transform 0.2s ease;
  }

  li.open .row :global(.chevron) {
    transform: rotate(180deg);
  }

  .details-wrap {
    padding: 0 0 12px 34px;
  }
</style>
