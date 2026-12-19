<!--
  One ranked station of the expanded ranking tile (TileRankingExpanded):
  rank, name (with reliability dots for live KPIs), bar and value pill, the
  leader's row tinted. A link to the station page (lib/routes.ts). Shared by
  both KPI kinds (lib/kpiView.ts).
-->
<script lang="ts">
  import ReliabilityDots from '../parts/ReliabilityDots.svelte';
  import BadgeValue from '../parts/BadgeValue.svelte';
  import { router } from '../../lib/router.svelte';
  import type { Route } from '../../lib/routes';
  import { i18n } from '../../lib/i18n/i18n.svelte';
  import { type KpiView, type RankItem, fullName, itemLabel, itemNote, shortName } from '../../lib/kpiView';
  import { itemSummary } from '../summary';

  let {
    rank,
    item,
    view,
  }: {
    rank: number;
    item: RankItem;
    view: KpiView;
  } = $props();

  const summary = $derived(itemSummary(view, item, rank, fullName(view, item.stationId), i18n));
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
      band={item.tone}
      label={itemLabel(view, item, i18n.locale)}
      odds={item.tone ? '' : itemNote(item, i18n.locale)}
    />
  </span>
{/snippet}

<li class:lead={rank === 1}>
  <a class="row" href={router.href(stationRoute)} onclick={(event) => router.follow(event, stationRoute)}>
    <span class="visually-hidden">{summary}. {i18n.t('ranking.openStation', { station: fullName(view, item.stationId) })}</span>
    {@render cells()}
  </a>
</li>

<style>
  li {
    list-style: none;
  }

  .row {
    display: grid;
    grid-template-columns: 1.5rem minmax(0, 1fr) auto;
    align-items: center;
    gap: 12px;
    min-height: 3.5rem;
    padding: 8px 14px;
    border-radius: var(--radius-m);
    color: inherit;
    text-decoration: none;
  }

  /* The leader, tinted like the chosen odds of the former tiles. */
  .lead .row {
    background: var(--surface-2);
  }

  .row:focus-visible {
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
</style>
