<!--
  The whole forecast of a `percent` KPI with one period a day (chart
  `rings`, lib/zoomChart.ts): one ring per day around the probability, the
  drivers with a unit below it (fresh snow, sunny hours). A tap on a day
  shows it on top.
-->
<script lang="ts">
  import { formatDriver } from '../../../lib/format';
  import { i18n } from '../../../lib/i18n/i18n.svelte';
  import { itemLabel } from '../../../lib/kpiView';
  import type { SoloTile } from '../../../lib/stationPage';
  import { chartFacts, chartPoints } from '../../../lib/zoomChart';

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

  const R = 40;
  const C = 2 * Math.PI * R;
  const points = $derived(chartPoints(solo.panels, solo.kpi));
  const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
</script>

<ul class="rings">
  {#each points as p (p.key)}
    {@const panel = solo.panels[p.index]!}
    {@const text = panel.item ? itemLabel(panel.view, panel.item, i18n.locale) : ''}
    {@const facts = chartFacts(solo.kpi, panel)}
    <li>
      <button
        type="button"
        class="ring"
        aria-pressed={p.index === selected}
        aria-label={capital(i18n.t('zoom.point', { period: i18n.pick(p.label), value: text }))}
        onclick={() => onselect(p.index)}
      >
        <svg viewBox="0 0 100 100" aria-hidden="true">
          <circle class="track" cx="50" cy="50" r={R} />
          {#if p.value > 0}
            <circle
              class="arc"
              cx="50"
              cy="50"
              r={R}
              style="stroke-dasharray: {Math.max(0.5, p.value * C)} {C}"
              transform="rotate(-90 50 50)"
            />
          {/if}
          <text class="pct" x="50" y="57" text-anchor="middle">{text}</text>
        </svg>
        <span class="day" aria-hidden="true">{i18n.pick(p.dayLabel)}</span>
      </button>
      {#if facts.length}
        <dl class="facts">
          {#each facts as f (f.key)}
            <div>
              <dt>{i18n.pick(f.label)}</dt>
              <dd class="tabular">{formatDriver(f.value, i18n.locale, f.unit, f.decimals)}</dd>
            </div>
          {/each}
        </dl>
      {/if}
    </li>
  {/each}
</ul>

<style>
  .rings {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(0, 1fr));
    gap: 12px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: grid;
    align-content: start;
    gap: 8px;
  }

  .ring {
    display: grid;
    justify-items: center;
    gap: 4px;
    width: 100%;
    padding: 8px 6px;
    border: 0;
    border-radius: var(--radius-m);
    background: transparent;
    color: var(--ink);
    font: inherit;
    cursor: pointer;
  }

  .ring[aria-pressed='true'] {
    background: var(--chart-chosen);
  }

  .ring:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: 2px;
  }

  svg {
    width: 112px;
    height: 112px;
  }

  .track {
    fill: none;
    stroke: var(--track);
    stroke-width: 10;
  }

  .arc {
    fill: none;
    stroke: var(--chart-mark);
    stroke-width: 10;
    stroke-linecap: round;
  }

  .pct {
    fill: var(--ink);
    font-family: var(--font-display);
    font-size: 19px;
    font-weight: 700;
  }

  .day {
    font-size: 0.8125rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .facts {
    display: grid;
    gap: 4px;
    margin: 0;
    padding: 0 6px;
    font-size: 0.8125rem;
  }

  .facts div {
    display: flex;
    justify-content: space-between;
    gap: 8px;
  }

  dt {
    color: var(--ink-soft);
  }

  dd {
    margin: 0;
    font-weight: 700;
    color: var(--ink);
    white-space: nowrap;
  }
</style>
