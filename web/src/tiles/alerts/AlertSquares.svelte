<!--
  The five alert squares (config/layout.yaml `alerts`, lib/alerts.ts) of the
  Spot page and of a station page: one per family in config order, always
  shown, green (Aucune alerte), yellow (Avertissement) or red (Danger), the
  icon and the short name (`short`, 6 characters at most) under it. On the
  Spot page a yellow or red square counts the resorts concerned in its
  corner. A tap opens the alerts window (AlertsExpanded.svelte) on that
  family: `onopen(familyId, box)`, `box` the square's rectangle (the window
  grows out of it).
-->
<script lang="ts">
  import Icon from '../../components/Icon.svelte';
  import { ALERT_LEVEL_IDS, type AlertLevel } from '../../lib/alerts';
  import type { AlertFamily } from '../../lib/generated/layout';
  import { i18n } from '../../lib/i18n/i18n.svelte';

  let {
    items,
    label,
    onopen,
  }: {
    items: { family: AlertFamily; level: AlertLevel; count?: number }[];
    /** Accessible name of the group ("Alertes"). */
    label: string;
    onopen: (familyId: string, box: DOMRect) => void;
  } = $props();

  function spoken(item: (typeof items)[number]): string {
    const level = i18n.t(`alerts.level.${ALERT_LEVEL_IDS[item.level]}`);
    const name = i18n.pick(item.family.name);
    return item.count && item.level > 0
      ? i18n.t(item.count === 1 ? 'alerts.squareOne' : 'alerts.squareMany', {
          name,
          level,
          n: String(item.count),
        })
      : `${name} : ${level}`;
  }
</script>

<ul class="squares" aria-label={label}>
  {#each items as item (item.family.id)}
    <li>
      <button
        type="button"
        class="square"
        data-alert={ALERT_LEVEL_IDS[item.level]}
        aria-label={spoken(item)}
        onclick={(event) => onopen(item.family.id, event.currentTarget.getBoundingClientRect())}
      >
        <Icon name={item.family.icon} size={20} />
        <span class="short">{i18n.pick(item.family.short)}</span>
        {#if item.count && item.level > 0}<span class="count" aria-hidden="true">{item.count}</span>{/if}
      </button>
    </li>
  {/each}
</ul>

<style>
  .squares {
    display: grid;
    /* Squares on every screen: as wide as a phone gives them, at most
       --alert-square, aligned left on wider screens. */
    grid-template-columns: repeat(5, minmax(0, var(--alert-square)));
    justify-content: start;
    gap: 6px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .square {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    width: 100%;
    aspect-ratio: 1;
    padding: 0 3px;
    border: 0;
    border-radius: 14px;
    background: var(--alert-bg);
    color: var(--alert-ink);
    font: inherit;
    font-size: 0.6875rem;
    font-weight: 700;
    line-height: 1.1;
    cursor: pointer;
    transition: transform 0.2s var(--ease-spring);
  }

  .square:active {
    transform: scale(0.95);
  }

  .square:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: 2px;
  }

  .short {
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* The resorts concerned, in the corner. */
  .count {
    position: absolute;
    top: -5px;
    right: -5px;
    display: grid;
    place-items: center;
    min-width: 1.1875rem;
    height: 1.1875rem;
    padding: 0 5px;
    border-radius: 999px;
    background: var(--ink);
    color: var(--bg);
    font-size: 0.6875rem;
    font-variant-numeric: tabular-nums;
  }

  @media (prefers-reduced-motion: reduce) {
    .square {
      transition: none;
    }
  }
</style>
