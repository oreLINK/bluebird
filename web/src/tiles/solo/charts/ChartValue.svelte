<!--
  The whole forecast of a `value` KPI in the expanded solo tile (charts
  `columns` and `range`, lib/zoomChart.ts), one mark per period grouped by
  day: `columns` = the median as a column (<= 24px, 4px rounded end) with the
  likely range as a whisker (snow, summit wind); `range` = the likely range
  as a rounded bar with the median as a dot (wind chill). The thresholds of
  the KPI's bands are dashed lines named in the legend below. The period
  shown on top sits on a tinted band; a tap on a mark (or a day caption, for
  the whole day) shows it on top; hover or focus gives its values.
-->
<script lang="ts">
  import Icon from '../../../components/Icon.svelte';
  import { formatDriver, formatNumber } from '../../../lib/format';
  import { i18n } from '../../../lib/i18n/i18n.svelte';
  import { itemLabel } from '../../../lib/kpiView';
  import { TONE_ICONS } from '../../../lib/periods';
  import type { SoloTile } from '../../../lib/stationPage';
  import {
    CHART_W as W,
    type ChartPoint,
    chartDays,
    chartPoints,
    chartRefs,
    chartScale,
    columnPath,
    layoutX,
  } from '../../../lib/zoomChart';

  let {
    solo,
    mode,
    selected,
    onselect,
  }: {
    solo: SoloTile;
    mode: 'columns' | 'range';
    /** Index of the panel shown on top. */
    selected: number;
    onselect: (index: number) => void;
  } = $props();

  const H = 196;
  const TOP = 26;
  const BOTTOM = 46;
  const LEFT = 34;
  const RIGHT = 6;

  const points = $derived(chartPoints(solo.panels, solo.kpi));
  const days = $derived(chartDays(points, solo.panels));
  const scale = $derived(chartScale(points, chartRefs(solo.kpi), mode === 'columns'));
  const xs = $derived(layoutX(points, LEFT, RIGHT));
  const slot = $derived(points.length > 1 ? xs[1]! - xs[0]! : W - LEFT - RIGHT);
  const barW = $derived(Math.min(24, slot * 0.62));
  const y = (v: number) =>
    TOP + (1 - (Math.max(scale.min, Math.min(v, scale.max)) - scale.min) / (scale.max - scale.min)) * (H - TOP - BOTTOM);
  const base = $derived(y(Math.max(scale.min, 0)));

  const unit = $derived(solo.kpi.value?.unit ?? '');
  const decimals = $derived(solo.kpi.value?.decimals ?? 0);
  const amount = (v: number) => formatDriver(v, i18n.locale, unit, decimals) ?? '';
  const textOf = (p: ChartPoint) => {
    const panel = solo.panels[p.index];
    return panel?.item ? itemLabel(panel.view, panel.item, i18n.locale) : '';
  };
  const hasRange = (p: ChartPoint) => p.low !== undefined && p.high !== undefined && p.high > p.low;
  const labelOf = (p: ChartPoint) => {
    const period = i18n.pick(p.label);
    const value = textOf(p);
    return hasRange(p)
      ? i18n.t('zoom.pointRange', { period, value, low: amount(p.low!), high: amount(p.high!) })
      : i18n.t('zoom.point', { period, value });
  };
  const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

  /** The whole-day panel shown on top: its day's band is tinted. */
  const chosenDay = $derived(days.find((d) => d.index === selected) ?? null);
  const dayBand = $derived.by(() => {
    if (!chosenDay) return null;
    const idx = points.flatMap((p, i) => (chosenDay.keys.includes(p.key) ? [i] : []));
    if (!idx.length) return null;
    return { x0: xs[idx[0]!]! - slot / 2, x1: xs[idx[idx.length - 1]!]! + slot / 2 };
  });
  const dayX = (keys: string[]) => {
    const idx = points.flatMap((p, i) => (keys.includes(p.key) ? [i] : []));
    return (xs[idx[0]!]! + xs[idx[idx.length - 1]!]!) / 2;
  };

  let hover = $state<number | null>(null);
  const tip = $derived(hover === null ? null : (points[hover] ?? null));
  const pct = (v: number, of: number) => `${(v / of) * 100}%`;
</script>

<div class="chart">
  <div class="plot">
    <svg viewBox="0 0 {W} {H}" aria-hidden="true">
      {#if dayBand}
        <rect class="chosen" x={dayBand.x0 + 1} y={TOP - 18} width={dayBand.x1 - dayBand.x0 - 2} height={H - TOP + 18} rx="10" />
      {/if}
      {#each points as p, i (p.key)}
        {#if p.index === selected}
          <rect class="chosen" x={xs[i]! - slot / 2 + 1} y={TOP - 18} width={slot - 2} height={H - TOP - BOTTOM + 42} rx="8" />
        {/if}
      {/each}
      {#each scale.ticks as t (t)}
        <line class="grid" x1={LEFT} x2={W - RIGHT} y1={y(t)} y2={y(t)} />
        <text class="tick" x={LEFT - 6} y={y(t) + 3.5} text-anchor="end">{formatNumber(t, i18n.locale, 1)}</text>
      {/each}
      {#if mode === 'columns'}
        <line class="axis" x1={LEFT} x2={W - RIGHT} y1={base} y2={base} />
      {/if}
      {#each points as p, i (p.key)}
        {@const on = p.index === selected}
        {#if mode === 'columns'}
          <path class="mark" d={columnPath(xs[i]!, barW, y(p.value), base)} />
          {#if hasRange(p)}
            <line class="whisker" x1={xs[i]} x2={xs[i]} y1={y(p.high!)} y2={y(p.low!)} />
            <line class="whisker" x1={xs[i]! - 4} x2={xs[i]! + 4} y1={y(p.high!)} y2={y(p.high!)} />
            <line class="whisker" x1={xs[i]! - 4} x2={xs[i]! + 4} y1={y(p.low!)} y2={y(p.low!)} />
          {/if}
        {:else}
          {#if hasRange(p)}
            <rect class="span" x={xs[i]! - 5} y={y(p.high!)} width="10" height={Math.max(10, y(p.low!) - y(p.high!))} rx="5" />
          {/if}
          <circle class="dot" cx={xs[i]} cy={y(p.value)} r={on ? 6 : 4.5} />
        {/if}
        {#if on}
          <text class="value" x={xs[i]} y={Math.min(y(p.value), y(p.high ?? p.value)) - 8} text-anchor="middle">{textOf(p)}</text>
        {/if}
      {/each}
      {#each scale.refs as r (r.value)}
        <line class="ref" x1={LEFT} x2={W - RIGHT} y1={y(r.value)} y2={y(r.value)} />
      {/each}
    </svg>

    <div class="ticks" aria-hidden="true" style="top: {pct(H - BOTTOM + 4, H)}">
      {#each points as p, i (p.key)}
        <span class:on={p.index === selected} style="left: {pct(xs[i]!, W)}">
          {#if p.tone}<Icon name={TONE_ICONS[p.tone]} size={15} />{:else}{i18n.pick(p.tick)}{/if}
        </span>
      {/each}
    </div>

    {#each points as p, i (p.key)}
      <button
        type="button"
        class="hit"
        style="left: {pct(xs[i]! - slot / 2, W)}; width: {pct(slot, W)}; top: {pct(TOP - 20, H)}; height: {pct(H - TOP - BOTTOM + 40, H)}"
        aria-label={capital(labelOf(p))}
        aria-pressed={p.index === selected}
        onclick={() => onselect(p.index)}
        onpointerenter={(e) => e.pointerType === 'mouse' && (hover = i)}
        onpointerleave={() => (hover = null)}
        onfocus={(e) => e.currentTarget.matches(':focus-visible') && (hover = i)}
        onblur={() => (hover = null)}
      ></button>
    {/each}

    {#each days as d (d.day)}
      {#if d.index !== null}
        <button
          type="button"
          class="day"
          style="left: {pct(dayX(d.keys), W)}"
          aria-label={capital(i18n.pick(solo.panels[d.index]!.time.label))}
          aria-pressed={d.index === selected}
          onclick={() => onselect(d.index!)}>{i18n.pick(d.label)}</button
        >
      {:else}
        <span class="day" style="left: {pct(dayX(d.keys), W)}">{i18n.pick(d.label)}</span>
      {/if}
    {/each}

    {#if tip && hover !== null}
      <div
        class="tip"
        aria-hidden="true"
        style="left: {pct(xs[hover]!, W)}; top: {pct(y(Math.max(tip.value, tip.high ?? tip.value)), H)}"
      >
        <b>{capital(i18n.pick(tip.label))}</b>
        {textOf(tip)}{#if hasRange(tip)}<span>
            · {i18n.t('zoom.range', { low: amount(tip.low!), high: amount(tip.high!) })}</span
          >{/if}
      </div>
    {/if}
  </div>

  <ul class="legend">
    {#if points.some(hasRange)}
      <li><i class="key-range" class:bar={mode === 'range'}></i>{i18n.t('zoom.rangeLegend')}</li>
    {/if}
    {#each scale.refs as r (r.value)}
      <li><i class="key-ref"></i>{r.sign} {amount(r.value)} · {i18n.pick(r.label)}</li>
    {/each}
  </ul>
</div>

<style>
  .plot {
    position: relative;
  }

  svg {
    display: block;
    width: 100%;
    height: auto;
    overflow: visible;
    font-family: var(--font-sans);
  }

  .chosen {
    fill: var(--chart-chosen);
  }

  .grid {
    stroke: var(--line);
    stroke-width: 1;
  }

  .axis {
    stroke: var(--ink-soft);
    stroke-opacity: 0.5;
    stroke-width: 1;
  }

  .tick {
    fill: var(--ink-soft);
    font-size: 10.5px;
    font-variant-numeric: tabular-nums;
  }

  .mark,
  .span,
  .dot {
    fill: var(--chart-mark);
  }

  .span {
    fill-opacity: 0.35;
  }

  .dot {
    stroke: var(--surface);
    stroke-width: 2;
  }

  .whisker {
    stroke: var(--ink-soft);
    stroke-width: 1.5;
    stroke-linecap: round;
  }

  .value {
    fill: var(--ink);
    font-size: 12px;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  .ref {
    stroke: var(--ink-soft);
    stroke-width: 1.5;
    stroke-dasharray: 6 4;
  }

  .ticks {
    position: absolute;
    left: 0;
    right: 0;
    height: 18px;
    pointer-events: none;
  }

  .ticks span {
    position: absolute;
    display: grid;
    place-items: center;
    transform: translateX(-50%);
    color: var(--ink-soft);
    font-size: 0.6875rem;
    font-weight: 600;
  }

  .ticks span.on {
    color: var(--ink);
  }

  .hit {
    position: absolute;
    padding: 0;
    border: 0;
    border-radius: 8px;
    background: transparent;
    cursor: pointer;
  }

  .hit:focus-visible,
  .day:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: -2px;
  }

  .day {
    position: absolute;
    bottom: 0;
    transform: translateX(-50%);
    min-height: 24px;
    padding: 2px 10px;
    border: 0;
    border-radius: 999px;
    background: transparent;
    color: var(--ink);
    font: inherit;
    font-size: 0.6875rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    white-space: nowrap;
  }

  button.day {
    cursor: pointer;
  }

  button.day[aria-pressed='true'] {
    background: var(--ink);
    color: var(--surface);
  }

  .tip {
    position: absolute;
    z-index: 1;
    transform: translate(-50%, calc(-100% - 10px));
    padding: 5px 9px;
    border-radius: 8px;
    background: var(--ink);
    color: var(--surface);
    font-size: 0.75rem;
    line-height: 1.3;
    white-space: nowrap;
    pointer-events: none;
  }

  .tip b {
    display: block;
    font-weight: 700;
  }

  .legend {
    display: flex;
    flex-wrap: wrap;
    gap: 4px 14px;
    margin: 8px 0 0;
    padding: 0;
    list-style: none;
    font-size: 0.75rem;
    color: var(--ink-soft);
  }

  .legend li {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }

  .key-ref {
    width: 18px;
    border-top: 1.5px dashed var(--ink-soft);
  }

  .key-range {
    width: 8px;
    height: 12px;
    border: 1.5px solid var(--ink-soft);
    border-width: 1.5px 0;
    background: linear-gradient(var(--ink-soft), var(--ink-soft)) center / 1.5px 100% no-repeat;
  }

  .key-range.bar {
    width: 8px;
    border: 0;
    border-radius: 4px;
    background: color-mix(in srgb, var(--chart-mark) 35%, transparent);
  }
</style>
