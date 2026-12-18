<!--
  The whole forecast as a time line (chart `timeline`, lib/zoomChart.ts):
  one row per day from its first slot to its last, each slot a block (2px
  apart) filled from its start by the share of the KPI's `verdict_driver`
  (the sunny share of the slot), the value under it, the slot hours below.
  A tap on a slot, or on the day caption for the whole day, shows it on top.
-->
<script lang="ts">
  import { formatPercent } from '../../../lib/format';
  import { i18n } from '../../../lib/i18n/i18n.svelte';
  import { itemLabel } from '../../../lib/kpiView';
  import type { SoloTile } from '../../../lib/stationPage';
  import { type ChartPoint, chartDays, chartPoints } from '../../../lib/zoomChart';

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

  const points = $derived(chartPoints(solo.panels, solo.kpi));
  const days = $derived(chartDays(points, solo.panels));
  const from = $derived(Math.min(...points.map((p) => p.start ?? 0)));
  const to = $derived(Math.max(...points.map((p) => (p.start ?? 0) + (p.length ?? 0))));
  const pos = (h: number) => ((h - from) / Math.max(1, to - from)) * 100;
  const hours = $derived(
    [...new Set(points.flatMap((p) => [p.start ?? 0, (p.start ?? 0) + (p.length ?? 0)]))].sort((a, b) => a - b),
  );
  const hourLabel = (h: number) =>
    new Intl.DateTimeFormat(i18n.locale, { hour: 'numeric', timeZone: 'UTC' }).format(Date.UTC(2000, 0, 1, h));
  const textOf = (p: ChartPoint) => {
    const panel = solo.panels[p.index];
    return panel?.item ? itemLabel(panel.view, panel.item, i18n.locale) : '';
  };
  const labelOf = (p: ChartPoint) => {
    const value =
      p.share === undefined
        ? textOf(p)
        : `${textOf(p)}, ${i18n.t('zoom.sunShare', { share: formatPercent(p.share, i18n.locale) })}`;
    return capital(i18n.t('zoom.point', { period: i18n.pick(p.label), value }));
  };
  const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
</script>

<div class="timeline">
  {#each days as d (d.day)}
    {@const row = points.filter((p) => p.day === d.day)}
    <div class="day">
      {#if d.index !== null}
        <button
          type="button"
          class="caption"
          aria-label={capital(i18n.pick(solo.panels[d.index]!.time.label))}
          aria-pressed={d.index === selected}
          onclick={() => onselect(d.index!)}>{i18n.pick(d.label)}</button
        >
      {:else}
        <span class="caption">{i18n.pick(d.label)}</span>
      {/if}
      <div class="bar" class:whole={d.index === selected}>
        {#each row as p (p.key)}
          <button
            type="button"
            class="slot"
            style="left: calc({pos(p.start ?? 0)}% + 1px); width: calc({pos((p.start ?? 0) + (p.length ?? 0)) -
              pos(p.start ?? 0)}% - 2px)"
            aria-pressed={p.index === selected}
            aria-label={labelOf(p)}
            onclick={() => onselect(p.index)}
          >
            <span class="fill" style="width: {(p.share ?? 0) * 100}%"></span>
          </button>
        {/each}
      </div>
      <div class="labels" aria-hidden="true">
        {#each row as p (p.key)}
          <span class:on={p.index === selected} style="left: {pos((p.start ?? 0) + (p.length ?? 0) / 2)}%"
            >{i18n.pick(p.tick)} <b>{textOf(p)}</b></span
          >
        {/each}
      </div>
    </div>
  {/each}
  <div class="hours" aria-hidden="true">
    {#each hours as h (h)}<span style="left: {pos(h)}%">{hourLabel(h)}</span>{/each}
  </div>
</div>

<style>
  .timeline {
    display: grid;
    gap: 14px;
    padding: 0 12px;
  }

  .day {
    display: grid;
    justify-items: start;
    gap: 6px;
  }

  .caption {
    min-height: 24px;
    margin-left: -10px;
    padding: 2px 10px;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: var(--ink);
    font: inherit;
    font-size: 0.8125rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  button.caption {
    cursor: pointer;
  }

  button.caption[aria-pressed='true'] {
    background: var(--ink);
    color: var(--surface);
  }

  .bar {
    position: relative;
    justify-self: stretch;
    height: 26px;
    border-radius: 8px;
  }

  .bar.whole {
    box-shadow: 0 0 0 4px var(--chart-chosen);
    background: var(--chart-chosen);
  }

  .slot {
    position: absolute;
    top: 0;
    bottom: 0;
    padding: 0;
    border: 0;
    border-radius: 6px;
    background: var(--track);
    overflow: hidden;
    cursor: pointer;
  }

  .slot[aria-pressed='true'] {
    box-shadow:
      0 0 0 2px var(--surface),
      0 0 0 3.5px var(--ink-soft);
  }

  .slot:focus-visible,
  .caption:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: 2px;
  }

  .fill {
    display: block;
    height: 100%;
    background: var(--chart-sun);
  }

  .labels {
    position: relative;
    justify-self: stretch;
    height: 16px;
  }

  .labels span {
    position: absolute;
    transform: translateX(-50%);
    font-size: 0.6875rem;
    color: var(--ink-soft);
    white-space: nowrap;
  }

  .labels span.on {
    color: var(--ink);
  }

  .labels b {
    font-weight: 700;
  }

  .hours {
    position: relative;
    height: 16px;
    margin-top: -4px;
    border-top: 1px solid var(--line);
  }

  .hours span {
    position: absolute;
    top: 2px;
    transform: translateX(-50%);
    font-size: 0.625rem;
    color: var(--ink-soft);
    white-space: nowrap;
    font-variant-numeric: tabular-nums;
  }
</style>
