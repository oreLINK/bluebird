<!--
  The whole forecast of a `scale` KPI split by elevation (chart `profile`,
  lib/zoomChart.ts): per day, the resort's mountain from its base to its
  summit, split at the bulletin's elevation limit, the part below in the
  official colour of the level below, the part above in the level above
  (level 5 chequered red and black, as on the tiles); one colour when the
  bulletin gives one level. A tap on a day shows it on top.
-->
<script lang="ts">
  import { siteStations } from '../../../lib/config';
  import { i18n } from '../../../lib/i18n/i18n.svelte';
  import type { SoloTile } from '../../../lib/stationPage';
  import { CHART_W as W, type ChartSpec, profileDays, profileScale } from '../../../lib/zoomChart';

  let {
    solo,
    spec,
    selected,
    onselect,
  }: {
    solo: SoloTile;
    spec: ChartSpec;
    /** Index of the panel shown on top. */
    selected: number;
    onselect: (index: number) => void;
  } = $props();

  const uid = $props.id();
  const H = 210;
  const TOP = 18;
  const BOTTOM = 32;
  const LEFT = 48;
  const RIGHT = 6;

  const days = $derived(profileDays(solo.panels, spec));
  const stationId = $derived(solo.panels.find((p) => p.item)?.item?.stationId);
  const elevation = $derived(siteStations.find((s) => s.id === stationId)?.elevation);
  // Without the resort's elevations, a generic mountain around the limits.
  const base = $derived(elevation?.base ?? Math.min(1500, ...days.flatMap((d) => (d.limit ? [d.limit - 300] : []))));
  const summit = $derived(elevation?.summit ?? Math.max(2500, ...days.flatMap((d) => (d.limit ? [d.limit + 300] : []))));
  const scale = $derived(profileScale(base, summit));
  const y = (m: number) => TOP + (1 - (m - scale.min) / (scale.max - scale.min)) * (H - TOP - BOTTOM);
  const colW = $derived((W - LEFT - RIGHT) / Math.max(1, days.length));
  const cx = (i: number) => LEFT + colW * i + colW / 2;
  const fill = (level: number) => (level >= 5 ? `url(#${uid}-chk)` : `var(--danger-${level}-bg)`);
  const metres = (m: number) => `${new Intl.NumberFormat(i18n.locale).format(m)} m`;
  const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

  /** The resort's mountain in a column: a summit near the middle, the base at both feet. */
  function mountain(i: number): string {
    const x0 = LEFT + colW * i + 8;
    const x1 = LEFT + colW * (i + 1) - 8;
    const w = x1 - x0;
    const yb = y(base);
    const ys = y(summit);
    const at = (f: number, h: number) => `${x0 + w * f},${yb - (yb - ys) * h}`;
    return `M${x0},${yb} L${at(0.18, 0.42)} L${at(0.3, 0.36)} L${at(0.52, 1)} L${at(0.62, 0.82)} L${at(0.7, 0.9)} L${at(1, 0.05)} L${x1},${yb} Z`;
  }

  /** y of a day's split, kept inside the mountain; `null` without a split. */
  const splitOf = (limit: number | null) => (limit === null ? null : Math.max(y(summit) + 4, Math.min(y(base) - 4, y(limit))));
</script>

<div class="profile">
  <svg viewBox="0 0 {W} {H}" aria-hidden="true">
    <defs>
      <pattern id="{uid}-chk" width="12" height="12" patternUnits="userSpaceOnUse">
        <rect width="12" height="12" style="fill: var(--danger-5-bg)" />
        <rect width="6" height="6" style="fill: var(--danger-5-alt)" />
        <rect x="6" y="6" width="6" height="6" style="fill: var(--danger-5-alt)" />
      </pattern>
      {#each days as d, i (d.key)}
        <clipPath id="{uid}-m{i}"><path d={mountain(i)} /></clipPath>
      {/each}
    </defs>

    {#each days as d, i (d.key)}
      {#if d.index === selected}
        <rect class="chosen" x={LEFT + colW * i + 2} y={TOP - 14} width={colW - 4} height={H - TOP + 14} rx="10" />
      {/if}
    {/each}

    {#each [base, summit] as m (m)}
      <line class="grid" x1={LEFT} x2={W - RIGHT} y1={y(m)} y2={y(m)} />
      <text class="tick" x={LEFT - 6} y={y(m) + 3.5} text-anchor="end">{metres(m)}</text>
    {/each}

    {#each days as d, i (d.key)}
      {@const split = splitOf(d.limit)}
      <g clip-path="url(#{uid}-m{i})">
        <rect x={LEFT + colW * i} y={TOP - 10} width={colW} height={(split ?? H) - TOP + 10} style="fill: {fill(d.high)}" />
        {#if split !== null}
          <rect x={LEFT + colW * i} y={split} width={colW} height={H - split} style="fill: {fill(d.low)}" />
        {/if}
      </g>
      {#if split !== null}
        <line class="limit" x1={LEFT + colW * i + 2} x2={LEFT + colW * (i + 1) - 2} y1={split} y2={split} />
        <text class="limit-label" x={LEFT + colW * (i + 1) - 4} y={split - 5} text-anchor="end">{metres(d.limit!)}</text>
        <text class="lvl" class:five={d.low >= 5} x={cx(i)} y={split + (y(base) - split) / 2 + 7} text-anchor="middle" style="fill: var(--danger-{d.low}-ink)">{d.low}</text>
        <text class="lvl" class:five={d.high >= 5} x={cx(i) + 4} y={y(summit) + (split - y(summit)) * 0.72 + 7} text-anchor="middle" style="fill: var(--danger-{d.high}-ink)">{d.high}</text>
      {:else}
        <text class="lvl" class:five={d.level >= 5} x={cx(i)} y={(y(summit) + y(base)) / 2 + 14} text-anchor="middle" style="fill: var(--danger-{d.level}-ink)">{d.level}</text>
      {/if}
    {/each}
  </svg>

  {#each days as d, i (d.key)}
    <button
      type="button"
      class="hit"
      style="left: {((LEFT + colW * i) / W) * 100}%; width: {(colW / W) * 100}%"
      aria-pressed={d.index === selected}
      aria-label={capital(
        i18n.t('zoom.point', {
          period: i18n.pick(d.label),
          value: `${d.level}, ${i18n.pick(d.name)}${d.limit !== null ? ` (${i18n.t('zoom.split', { low: d.low, high: d.high, limit: d.limit })})` : ''}`,
        }),
      )}
      onclick={() => onselect(d.index)}
    >
      <span class="day">{i18n.pick(d.dayLabel)}</span>
    </button>
  {/each}
</div>

<style>
  .profile {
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

  .tick {
    fill: var(--ink-soft);
    font-size: 10.5px;
    font-variant-numeric: tabular-nums;
  }

  .limit {
    stroke: var(--surface);
    stroke-width: 2;
    stroke-dasharray: 5 3;
  }

  .limit-label {
    fill: var(--ink);
    font-size: 10px;
    font-weight: 700;
    paint-order: stroke;
    stroke: var(--surface);
    stroke-width: 3px;
  }

  .lvl {
    font-family: var(--font-display);
    font-size: 20px;
    font-weight: 700;
  }

  /* On the chequer of level 5 the number keeps a dark outline. */
  .lvl.five {
    paint-order: stroke;
    stroke: var(--danger-5-alt);
    stroke-width: 4px;
  }

  .hit {
    position: absolute;
    top: 0;
    bottom: 0;
    display: flex;
    align-items: flex-end;
    justify-content: center;
    padding: 0 0 4px;
    border: 0;
    border-radius: 10px;
    background: transparent;
    color: var(--ink);
    font: inherit;
    cursor: pointer;
  }

  .hit:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: -2px;
  }

  .day {
    padding: 2px 10px;
    border-radius: 999px;
    font-size: 0.6875rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .hit[aria-pressed='true'] .day {
    background: var(--ink);
    color: var(--surface);
  }
</style>
