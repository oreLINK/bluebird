<!--
  The alerts of the Spot page and of a station or ski area page
  (config/layout.yaml `alerts`, lib/alerts.ts): one Liquid Glass capsule,
  aligned left, with a round per family in config order. A family at a
  warning or a danger is a round in its colour (over several resorts, the
  Spot page and a ski area, the number concerned in its corner, `count`,
  shown in front too); one with no alert is its icon alone, in a faint
  ink. The raised families come in front in turn (`frontAlert`,
  `ALERT_FRONT_MS` each, in a loop): the round slowly widens to show the
  family's full name, a thin line fills under it for the time it stays,
  then it folds back as the next one opens. The loop only runs on screen and never with
  reduced motion (the first raised family stays in front, still). The
  capsule never leaves its box: tighter below 390 px, and a name that still
  has no room ends with an ellipsis. A tap opens the alerts
  window (AlertsExpanded.svelte) on that family: `onopen(familyId, box)`,
  `box` the round's rectangle (the window grows out of it).
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import Icon from '../../components/Icon.svelte';
  import { ALERT_FRONT_MS, ALERT_LEVEL_IDS, type AlertLevel, frontAlert } from '../../lib/alerts';
  import type { AlertFamily } from '../../lib/generated/layout';
  import { i18n } from '../../lib/i18n/i18n.svelte';

  let {
    items,
    label,
    onopen,
  }: {
    /** One per family; `count` (several resorts) goes in the corner. */
    items: { family: AlertFamily; level: AlertLevel; count?: number }[];
    /** Accessible name of the group ("Alertes"). */
    label: string;
    onopen: (familyId: string, box: DOMRect) => void;
  } = $props();

  let list = $state<HTMLUListElement>();
  let seen = $state(false);
  let step = $state(0);
  /** Bumped each time the loop (re)starts, so the line under the front starts over. */
  let round = $state(0);

  const raisedCount = $derived(items.filter((item) => item.level > 0).length);
  const front = $derived(frontAlert(items, step));
  const running = $derived(seen && raisedCount > 1 && !prefersReducedMotion.current);

  $effect(() => {
    const el = list;
    if (!el) return;
    const observer = new IntersectionObserver(([entry]) => (seen = !!entry?.isIntersecting), {
      threshold: 0.5,
    });
    observer.observe(el);
    return () => observer.disconnect();
  });

  $effect(() => {
    if (!running) return;
    untrack(() => (round += 1));
    const timer = setInterval(() => (step += 1), ALERT_FRONT_MS);
    return () => clearInterval(timer);
  });

  function spoken(item: (typeof items)[number]): string {
    const level = i18n.t(`alerts.level.${ALERT_LEVEL_IDS[item.level]}`);
    const name = i18n.pick(item.family.name);
    if (item.level === 0) return `${name} : ${level}`;
    if (item.count === undefined) return `${name} : ${level}`;
    return i18n.t(item.count === 1 ? 'alerts.squareOne' : 'alerts.squareMany', {
      name,
      level,
      n: String(item.count),
    });
  }
</script>

<ul class="capsule" aria-label={label} bind:this={list} style:--front-ms="{ALERT_FRONT_MS}ms">
  {#each items as item, i (item.family.id)}
    <li class="slot">
      <button
        type="button"
        class="alert"
        class:front={i === front}
        data-alert={ALERT_LEVEL_IDS[item.level]}
        aria-label={spoken(item)}
        onclick={(event) => onopen(item.family.id, event.currentTarget.getBoundingClientRect())}
      >
        <span class="icon"><Icon name={item.family.icon} size={18} /></span>
        {#if item.level > 0}
          <span class="reveal" aria-hidden="true"
            ><span class="label"><span class="text">{i18n.pick(item.family.name)}</span></span
            ></span
          >
        {/if}
        {#if i === front && running}
          {#key `${step}-${round}`}<span class="timer" aria-hidden="true"></span>{/key}
        {/if}
      </button>
      {#if item.level > 0 && item.count !== undefined}<span class="count" aria-hidden="true"
          >{item.count}</span
        >{/if}
    </li>
  {/each}
</ul>

<style>
  .capsule {
    --capsule-move: 0.9s;
    --capsule-ease: cubic-bezier(0.25, 0.8, 0.25, 1);
    display: flex;
    align-items: center;
    justify-self: start;
    gap: 6px;
    width: max-content;
    max-width: 100%;
    margin: 0;
    padding: 5px 8px;
    border: 1px solid var(--glass-edge);
    border-radius: 999px;
    background: var(--nav-glass);
    -webkit-backdrop-filter: blur(22px) saturate(170%);
    backdrop-filter: blur(22px) saturate(170%);
    box-shadow:
      inset 0 1px 0 var(--glass-hi),
      var(--float-shadow);
    list-style: none;
  }

  /* Only the family in front gives way when the capsule meets its box. */
  .slot {
    position: relative;
    display: flex;
    flex: none;
    min-width: 0;
  }

  .slot:has(.front) {
    flex: 0 1 auto;
  }

  .alert {
    position: relative;
    display: flex;
    align-items: center;
    height: 2.25rem;
    min-width: 2.25rem;
    max-width: 100%;
    padding: 0;
    border: 0;
    border-radius: 999px;
    overflow: hidden;
    background: var(--alert-bg);
    color: var(--alert-ink);
    font: inherit;
    font-size: 0.8125rem;
    font-weight: 700;
    cursor: pointer;
  }

  /* A family with no alert: its icon alone, faint. */
  .alert[data-alert='none'] {
    background: none;
    color: var(--ink-faint);
  }

  /* The touch target reaches the capsule's edge (44 px). */
  .alert::before {
    content: '';
    position: absolute;
    inset: -4px -3px;
  }

  .alert:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: 2px;
  }

  .icon {
    display: grid;
    flex: none;
    place-items: center;
    width: 2.25rem;
    height: 2.25rem;    transition: width var(--capsule-move) var(--capsule-ease);
  }

  /* The name: the column grows from nothing to the text's width,
     so the round widens smoothly whatever the length of the name. */
  .reveal {
    display: grid;
    min-width: 0;
    grid-template-columns: 0fr;
    transition: grid-template-columns var(--capsule-move) var(--capsule-ease);
  }

  .front .reveal {
    grid-template-columns: 1fr;
  }

  .label {
    min-width: 0;
    overflow: hidden;
    opacity: 0;
    white-space: nowrap;
    transition: opacity 0.6s ease;
  }

  .front .label {
    opacity: 1;
    transition-delay: 0.2s;
  }

  /* The ellipsis only once the round has widened (a name with no room left
     on a narrow screen), never while it grows. */
  .text {
    display: block;
    overflow: hidden;
    padding-right: 12px;
    text-overflow: clip;
  }

  .front .text {
    text-overflow: ellipsis;
    transition: text-overflow 0s linear var(--capsule-move);
    transition-behavior: allow-discrete;
  }

  /* The time the family stays in front. */
  .timer {
    position: absolute;
    right: 12px;
    bottom: 4px;
    left: 12px;
    height: 2px;
    border-radius: 1px;
    background: currentColor;
    opacity: 0.55;
    transform-origin: left;
    animation: front-time var(--front-ms) linear both;
  }

  @keyframes front-time {
    from {
      transform: scaleX(0);
    }
    to {
      transform: scaleX(1);
    }
  }

  /* The resorts concerned, in the corner, in front too. */
  .count {
    position: absolute;
    top: -6px;
    right: -6px;
    display: grid;
    place-items: center;
    min-width: 1rem;
    height: 1rem;
    padding: 0 4px;
    border-radius: 999px;
    background: var(--ink);
    color: var(--bg);
    font-size: 0.625rem;
    font-weight: 700;
    font-variant-numeric: tabular-nums;
    pointer-events: none;
  }

  /* Narrow phones: tighter rounds, so the longest name ("Visibilidad")
     fits down to 320 px. */
  @media (max-width: 389px) {
    .capsule {
      gap: 3px;
      padding: 4px 5px;
    }

    .alert:not(.front) {
      min-width: 2rem;
    }

    .alert:not(.front) .icon {
      width: 2rem;
    }

    .alert {
      font-size: 0.75rem;
    }

    .text {
      padding-right: 10px;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .icon,
    .reveal,
    .label,
    .front .text {
      transition: none;
    }
  }

  @media (prefers-reduced-transparency: reduce) {
    .capsule {
      background: var(--surface);
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
    }
  }
</style>
