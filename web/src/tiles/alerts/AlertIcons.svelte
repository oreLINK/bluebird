<!--
  The dangers of a resort on a Spot card (TileSpot.svelte, TileSpotHero.svelte):
  one red round per family at a danger (lib/alerts.ts `dangersOf`), in config
  order. Decorative: the card's accessible name says them.
-->
<script lang="ts">
  import Icon from '../../components/Icon.svelte';
  import type { AlertFamily } from '../../lib/generated/layout';

  let { families }: { families: readonly AlertFamily[] } = $props();
</script>

{#if families.length}
  <span class="icons" aria-hidden="true">
    {#each families as family (family.id)}
      <span class="icon" data-alert="danger"><Icon name={family.icon} size={14} /></span>
    {/each}
  </span>
{/if}

<style>
  .icons {
    display: inline-flex;
    flex-wrap: wrap;
    justify-content: flex-end;
    gap: 4px;
  }

  .icon {
    display: grid;
    place-items: center;
    width: 1.5rem;
    height: 1.5rem;
    border-radius: 999px;
    background: var(--alert-bg);
    color: var(--alert-ink);
    box-shadow: 0 1px 4px rgba(0, 0, 0, 0.3);
    text-shadow: none;
  }
</style>
