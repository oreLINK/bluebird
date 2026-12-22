<!--
  The day toggle (Auj. / Dem.): a segmented control in the typography of the
  time badges (BadgeTime.svelte: capitals, 10 px, 700, 5 px corners), the
  chosen day in its colour (--when-today, --when-tomorrow). Its thumb slides
  first, then `onchange` changes the content (200 ms, at once with reduced
  motion). A radio group: one tab stop, the arrow keys move the choice. Labels:
  `badge_days` of config/periods.yaml. Used by the Spot page, the station page
  and the floating row of the KPI view (lib/dayChoice.svelte.ts keeps the day).
-->
<script lang="ts">
  import { prefersReducedMotion } from 'svelte/motion';
  import { i18n } from '../lib/i18n/i18n.svelte';
  import { periodsFile } from '../lib/periods';
  import { SPOT_DAYS, type SpotDay } from '../lib/spot';

  let {
    value,
    available = SPOT_DAYS,
    floating = false,
    onchange,
  }: {
    value: SpotDay;
    /** Days that can be chosen (a day already over is disabled). */
    available?: readonly SpotDay[];
    /** Glass, as the pills of the floating row of the KPI view. */
    floating?: boolean;
    onchange: (day: SpotDay) => void;
  } = $props();

  /** The day the thumb shows: ahead of `value` while the content waits. */
  let shown = $state<SpotDay | null>(null);
  const at = $derived(shown ?? value);
  let timer: ReturnType<typeof setTimeout> | undefined;
  const buttons: HTMLButtonElement[] = [];

  const labels = $derived(
    SPOT_DAYS.map((_, offset) => i18n.pick(periodsFile.badge_days?.[offset]?.label) || ''),
  );

  function choose(day: SpotDay, focus = false) {
    if (!available.includes(day)) return;
    if (focus) buttons[SPOT_DAYS.indexOf(day)]?.focus();
    if (day === at) return;
    shown = day;
    clearTimeout(timer);
    timer = setTimeout(
      () => {
        shown = null;
        onchange(day);
      },
      prefersReducedMotion.current ? 0 : 200,
    );
  }

  function keydown(event: KeyboardEvent) {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[event.key];
    if (!step) return;
    event.preventDefault();
    const next = SPOT_DAYS[(SPOT_DAYS.indexOf(at) + step + SPOT_DAYS.length) % SPOT_DAYS.length]!;
    choose(next, true);
  }

  $effect(() => () => clearTimeout(timer));
</script>

<div
  class="toggle"
  class:floating
  role="radiogroup"
  aria-label={i18n.t('day.group')}
  tabindex="-1"
  onkeydown={keydown}
>
  <span class="thumb" data-when={at} class:second={at === 'tomorrow'} aria-hidden="true"></span>
  {#each SPOT_DAYS as day, i (day)}
    <button
      type="button"
      role="radio"
      bind:this={buttons[i]}
      aria-checked={at === day}
      aria-label={i18n.t(day === 'today' ? 'spot.today' : 'spot.tomorrow')}
      tabindex={at === day ? 0 : -1}
      disabled={!available.includes(day)}
      onclick={() => choose(day)}
    >
      {labels[i]}
    </button>
  {/each}
</div>

<style>
  .toggle {
    position: relative;
    display: inline-grid;
    grid-template-columns: 1fr 1fr;
    flex: none;
    height: 1.875rem;
    padding: 3px;
    border: 1px solid var(--line);
    border-radius: 8px;
    background: var(--surface-2);
  }

  .toggle.floating {
    height: 2.25rem;
    padding: 4px;
    border-color: var(--glass-edge);
    border-radius: 10px;
    background: var(--nav-glass);
    -webkit-backdrop-filter: blur(22px) saturate(170%);
    backdrop-filter: blur(22px) saturate(170%);
    box-shadow:
      inset 0 1px 0 var(--glass-hi),
      var(--float-shadow);
  }

  .thumb {
    position: absolute;
    top: 3px;
    bottom: 3px;
    left: 3px;
    width: calc(50% - 3px);
    border-radius: 5px;
    background: var(--when-today);
    transition:
      transform 0.2s var(--ease-out-soft),
      background-color 0.2s linear;
  }

  .floating .thumb {
    top: 4px;
    bottom: 4px;
    left: 4px;
    width: calc(50% - 4px);
  }

  .thumb.second {
    transform: translateX(100%);
    background: var(--when-tomorrow);
  }

  button {
    position: relative;
    z-index: 1;
    min-width: 3.25rem;
    padding: 0 10px;
    border: 0;
    border-radius: 5px;
    background: none;
    color: var(--ink-soft);
    font: inherit;
    font-size: 0.625rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    line-height: 1.3;
    text-transform: uppercase;
    white-space: nowrap;
    cursor: pointer;
    transition: color 0.2s linear;
  }

  /* A 44 px tap target around the 30–36 px control. */
  button::after {
    content: '';
    position: absolute;
    inset: -8px 0;
  }

  button[aria-checked='true'] {
    color: var(--when-ink);
  }

  button:disabled {
    opacity: 0.4;
    cursor: default;
  }

  button:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    .thumb,
    button {
      transition: none;
    }
  }
</style>
