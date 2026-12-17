<!--
  "Toute la prévision" of the enlarged solo tile (TileSoloZoom.svelte): the
  chart named by the tile option `chart` (lib/zoomChart.ts), or the list of
  the periods when the tile has none. Every mark is a button: a tap shows
  its period on top of the enlarged tile.
-->
<script lang="ts">
  import { i18n } from '../../lib/i18n/i18n.svelte';
  import { itemLabel } from '../../lib/kpiView';
  import type { SoloTile } from '../../lib/stationPage';
  import { chartOf } from '../../lib/zoomChart';
  import TimeBadge from '../TimeBadge.svelte';
  import ProfileChart from './ProfileChart.svelte';
  import RingsChart from './RingsChart.svelte';
  import TimelineChart from './TimelineChart.svelte';
  import ValueChart from './ValueChart.svelte';

  let {
    solo,
    selected,
    onselect,
  }: {
    solo: SoloTile;
    /** Index of the panel shown on top. */
    selected: number;
    onselect: (index: number) => void;
  } = $props();

  const spec = $derived(chartOf(solo.tile));
  const uid = $props.id();
</script>

<section class="all" aria-labelledby="{uid}-title">
  <h3 id="{uid}-title">{i18n.t('zoom.forecast')}</h3>
  {#if spec.kind === 'columns' || spec.kind === 'range'}
    <ValueChart {solo} mode={spec.kind} {selected} {onselect} />
  {:else if spec.kind === 'rings'}
    <RingsChart {solo} {selected} {onselect} />
  {:else if spec.kind === 'timeline'}
    <TimelineChart {solo} {selected} {onselect} />
  {:else if spec.kind === 'profile'}
    <ProfileChart {solo} {spec} {selected} {onselect} />
  {:else}
    <ul>
      {#each solo.panels as p, i (p.key)}
        <li>
          <button type="button" class="period" aria-pressed={i === selected} onclick={() => onselect(i)}>
            <TimeBadge time={p.time} />
            <span class="visually-hidden">{i18n.pick(p.time.label)}</span>
            <span class="period-value tabular" data-scale={p.item?.step?.tone}>
              {p.item ? itemLabel(p.view, p.item, i18n.locale) : '—'}
            </span>
            {#if p.rank}
              <span class="period-rank tabular" aria-label={i18n.t('zoom.rankLabel', { rank: p.rank, count: p.count })}>
                {i18n.t('zoom.rank', { rank: p.rank, count: p.count })}
              </span>
            {/if}
          </button>
        </li>
      {/each}
    </ul>
  {/if}
</section>

<style>
  .all {
    margin-top: 20px;
  }

  h3 {
    margin: 0 0 12px;
    font-size: 0.8125rem;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--ink-soft);
  }

  ul {
    display: grid;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .period {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr) auto;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-height: 3rem;
    padding: 6px 12px;
    border-radius: var(--radius-m);
    border: 1px solid var(--line);
    background: var(--surface-2);
    color: var(--ink);
    font: inherit;
    text-align: left;
    cursor: pointer;
  }

  .period[aria-pressed='true'] {
    border-color: var(--brand);
    box-shadow: inset 0 0 0 1px var(--brand);
  }

  .period:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: 2px;
  }

  .period-value {
    justify-self: end;
    font-weight: 700;
  }

  .period-value[data-scale] {
    min-width: 1.75rem;
    padding: 2px 8px;
    border-radius: 6px;
    background: var(--scale-fill, var(--scale-bg));
    color: var(--scale-ink);
    text-align: center;
  }

  .period-rank {
    min-width: 3.25rem;
    font-size: 0.8125rem;
    color: var(--ink-soft);
    text-align: right;
  }
</style>
