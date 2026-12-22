<!--
  The mark of a favourite resort or ski area (lib/favorites.svelte.ts): a
  small filled star after its name, in the rankings, the Spot cards and the
  list of all resorts. Its colour is `--favorite-mark`, set on images to
  `--favorite-on-image`, else `--favorite`. Named for screen readers
  ("favori") unless `silent` (a part whose name is given elsewhere).
-->
<script lang="ts">
  import { i18n } from '../../lib/i18n/i18n.svelte';

  let { size = 14, silent = false }: { size?: number; silent?: boolean } = $props();
</script>

<span class="favorite">
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z" />
  </svg>
  {#if !silent}<span class="visually-hidden">{` ${i18n.t('favorites.mark')}`}</span>{/if}
</span>

<style>
  .favorite {
    display: inline-flex;
    flex: none;
    align-items: center;
  }

  svg {
    fill: var(--favorite-mark, var(--favorite));
    stroke: var(--favorite-mark, var(--favorite));
    stroke-width: 1.5;
    stroke-linejoin: round;
  }
</style>
