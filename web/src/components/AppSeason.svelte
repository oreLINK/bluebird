<!--
  Plain text above the tiles of a Rewind filter (no card): "Saison
  2025/2026" (years of its start and end dates) and a small line saying it
  is a season review. Live views show no date line: each tile names its
  period with its time badge, and older values carry the stale badge.
-->
<script lang="ts">
  import type { Rewind } from '../lib/config';
  import { formatSeason } from '../lib/format';
  import { i18n } from '../lib/i18n/i18n.svelte';

  let { rewind }: { rewind: Rewind } = $props();
</script>

<div class="season">
  <p class="years">{i18n.t('rewind.season', { years: formatSeason(rewind.start, rewind.end) })}</p>
  <p class="detail">{i18n.t('rewind.statusDetail')}</p>
</div>

<style>
  .season {
    display: grid;
    gap: 2px;
    padding: 16px 2px 14px;
  }

  .years {
    font-family: var(--font-display);
    letter-spacing: var(--display-tracking);
    font-size: 1.625rem;
    font-weight: var(--display-weight);
    line-height: 1.1;
    color: var(--rewind-ink);
  }

  .detail {
    font-size: 0.8125rem;
    color: var(--ink-faint);
  }
</style>
