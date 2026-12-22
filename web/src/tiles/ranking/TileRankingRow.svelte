<!--
  One ranked station of the expanded ranking tile (TileRankingExpanded):
  rank, name (with reliability dots for live KPIs), bar, value pill and a
  small round Liquid Glass arrow (`.glass-round`, like the back buttons)
  telling the row opens the resort's page; the leader's row tinted. A link
  to the station page (lib/routes.ts). Shared by
  both KPI kinds (lib/kpiView.ts).
  A ski area (`item.area`, lib/kpiView.ts `groupSkiAreas`) is one row, a link
  to its page with "par La Mongie" under its name, and a round button in place
  of its arrow that unfolds its stations below, unnumbered (`rank` null), each a link
  to its page.
-->
<script lang="ts">
  import Icon from '../../components/Icon.svelte';
  import ReliabilityDots from '../parts/ReliabilityDots.svelte';
  import BadgeValue from '../parts/BadgeValue.svelte';
  import { router } from '../../lib/router.svelte';
  import type { Route } from '../../lib/routes';
  import { i18n } from '../../lib/i18n/i18n.svelte';
  import { placeRoute } from '../../lib/config';
  import BadgeFavorite from '../parts/BadgeFavorite.svelte';
  import { favorites } from '../../lib/favorites.svelte';
  import { type KpiView, type RankItem, fullName, itemLabel, itemNote, shortName } from '../../lib/kpiView';
  import { itemSummary } from '../summary';
  import TileRankingRow from './TileRankingRow.svelte';

  let {
    rank,
    item,
    view,
  }: {
    /** Place in the ranking; `null` for a station folded under its ski area. */
    rank: number | null;
    item: RankItem;
    view: KpiView;
  } = $props();

  const uid = $props.id();
  const name = $derived(fullName(view, item.stationId));
  const summary = $derived(itemSummary(view, item, rank ?? 0, name, i18n));
  const route = $derived<Route>(placeRoute(view.massifId, item.stationId));
  const via = $derived(item.area ? shortName(view, item.area.via) : '');
  let open = $state(false);
</script>

{#snippet cells()}
  <span class="rank tabular" aria-hidden="true">{rank ?? ''}</span>
  <span class="who" aria-hidden="true">
    <span class="name-line">
      <span class="name">{shortName(view, item.stationId)}</span>
      {#if favorites.has(view.massifId, item.stationId)}<BadgeFavorite size={13} silent />{/if}
      {#if item.reliability}<ReliabilityDots level={item.reliability} size={5} />{/if}
    </span>
    {#if via}<span class="via">{i18n.t('ranking.via', { station: via })}</span>{/if}
    <span class="bar" data-scale={item.step?.tone}><span style="--p: {item.share}"></span></span>
  </span>
  <span aria-hidden="true">
    <BadgeValue
      scale={item.step?.tone}
      band={item.tone}
      label={itemLabel(view, item, i18n.locale)}
      odds={!item.tone && typeof item.note === 'object' ? itemNote(item, i18n.locale) : ''}
    />
  </span>
  {#if !item.area}
    <span class="go glass-round" aria-hidden="true"><Icon name="chevron-right" size={14} /></span>
  {/if}
{/snippet}

<li class:lead={rank === 1} class:nested={rank === null} class:area={!!item.area}>
  <div class="line">
    <a class="row" href={router.href(route)} onclick={(event) => router.follow(event, route)}>
      <span class="visually-hidden">
        {summary}{via ? ` (${i18n.t('ranking.via', { station: via })})` : ''}.
        {i18n.t(item.area ? 'ranking.openArea' : 'ranking.openStation', { station: name, area: name })}
      </span>
      {@render cells()}
    </a>
    {#if item.area}
      <button
        type="button"
        class="fold glass-round"
        class:open
        aria-expanded={open}
        aria-controls="{uid}-members"
        aria-label={i18n.t('ranking.areaStations', { area: name })}
        onclick={() => (open = !open)}
      >
        <Icon name="chevron" size={16} />
      </button>
    {/if}
  </div>
  {#if item.area && open}
    <ul class="members" id="{uid}-members">
      {#each item.area.members as member (member.stationId)}
        <TileRankingRow rank={null} item={member} {view} />
      {/each}
    </ul>
  {/if}
</li>

<style>
  li {
    list-style: none;
  }

  /* A ski area: the round button that unfolds its stations sits where the
     arrow of the other rows is (outside the link: never a button in a link). */
  .line {
    position: relative;
  }

  .area > .line > .row {
    /* The empty arrow column keeps its gap: value as far from the edge as elsewhere. */
    padding-right: calc(10px + 1.75rem - 4px);
  }

  .fold {
    --glass-round-size: 1.75rem;
    position: absolute;
    top: 50%;
    right: 10px;
    translate: 0 -50%;
    border-color: var(--line);
    color: var(--ink-soft);
    box-shadow: inset 0 1px 0 var(--glass-hi);
  }

  .fold :global(svg) {
    transition: transform 0.25s var(--ease-out-soft);
  }

  .fold.open :global(svg) {
    transform: rotate(180deg);
  }

  .members {
    margin: 2px 0 6px 1.5rem;
    padding: 0 0 0 8px;
    border-left: 2px solid var(--line);
  }

  /* A station under its ski area: no rank, a smaller line. */
  .nested .row {
    grid-template-columns: 0 minmax(0, 1fr) auto auto;
    min-height: 3rem;
  }

  .via {
    color: var(--ink-soft);
    font-size: 0.75rem;
    font-weight: 600;
    line-height: 1.2;
  }

  @media (prefers-reduced-motion: reduce) {
    .fold :global(svg) {
      transition: none;
    }
  }

  .row {
    display: grid;
    grid-template-columns: 1.5rem minmax(0, 1fr) auto auto;
    align-items: center;
    gap: 12px;
    min-height: 3.5rem;
    padding: 8px 10px 8px 14px;
    border-radius: var(--radius-m);
    color: inherit;
    text-decoration: none;
  }

  /* The leader, tinted like the chosen odds of the former tiles. */
  .lead > .line > .row {
    background: var(--surface-2);
  }

  .row:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: -3px;
  }

  /* The arrow to the resort's page: small, beside the value pill. */
  .go {
    --glass-round-size: 1.75rem;
    margin-left: -4px;
    /* The glass rim is white: on a plain light card the ring needs a line. */
    border-color: var(--line);
    color: var(--ink-soft);
    box-shadow: inset 0 1px 0 var(--glass-hi);
    transition: transform 0.2s var(--ease-out-soft);
  }

  .row:hover .go,
  .row:focus-visible .go {
    transform: translateX(2px);
    color: var(--ink);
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
