<!--
  "Data from 06:00": shown on a tile whose values come from an earlier refresh
  than the page (the KPI could not be recomputed since). Positioned by its
  parent; the text keeps ≥ 4.5:1 contrast on its own background.
  `iconOnly`: the orange clock alone, left of the time badge on the tile
  fronts (ranking and solo); the time is written in the expanded tile.
-->
<script lang="ts">
  import { formatTime } from '../../lib/format';
  import { i18n } from '../../lib/i18n/i18n.svelte';
  import Icon from '../../components/Icon.svelte';

  let {
    since,
    timezone,
    iconOnly = false,
    class: className = '',
  }: { since: string; timezone: string; iconOnly?: boolean; class?: string } = $props();

  const text = $derived(i18n.t('tile.staleSince', { time: formatTime(since, i18n.locale, timezone) }));
</script>

{#if iconOnly}
  <span class="stale-icon {className}" role="img" aria-label={text} title={text}>
    <Icon name="clock" size={16} />
  </span>
{:else}
  <p class="stale-badge {className}">
    <Icon name="clock" size={14} />
    <span>{text}</span>
  </p>
{/if}

<style>
  .stale-icon {
    display: inline-grid;
    flex: none;
    place-items: center;
    color: var(--stale-mark);
    filter: drop-shadow(0 1px 2px var(--stale-mark-shade));
  }

  .stale-badge {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    width: max-content;
    padding: 3px 9px;
    border-radius: 999px;
    background: var(--state-stale-bg);
    color: var(--state-stale-ink);
    font-size: 0.75rem;
    font-weight: 700;
    line-height: 1.3;
  }
</style>
