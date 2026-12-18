<!--
  Flag of a resort's country (ISO 3166-1 alpha-2, from its zone or its
  `countries`): drawn in SVG for France, Spain, the United Kingdom and
  Andorra (Flag.svelte), as an emoji for any other country. Named for
  screen readers (country name in the page language) and on hover.
-->
<script lang="ts">
  import { flagOf } from '../lib/geoLevels';
  import { i18n } from '../lib/i18n/i18n.svelte';
  import Flag from './Flag.svelte';

  let { country, width = 22 }: { country: string; width?: number } = $props();

  const SVG_FLAGS: Record<string, 'fr' | 'es' | 'gb' | 'ad'> = { FR: 'fr', ES: 'es', GB: 'gb', AD: 'ad' };
  const svg = $derived(SVG_FLAGS[country]);
  const label = $derived.by(() => {
    try {
      return new Intl.DisplayNames([i18n.locale], { type: 'region' }).of(country) ?? country;
    } catch {
      return country;
    }
  });
</script>

<span class="country" title={label}>
  {#if svg}
    <Flag country={svg} {width} />
  {:else}
    <span class="emoji" style="font-size: {Math.round(width * 0.8)}px" aria-hidden="true">{flagOf(country)}</span>
  {/if}
  <span class="visually-hidden">{label}</span>
</span>

<style>
  .country {
    display: inline-flex;
    align-items: center;
    flex: none;
  }

  .emoji {
    line-height: 1;
  }
</style>
