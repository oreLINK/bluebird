<!--
  A value label drawn in three sizes: the whole part large, its decimals and
  at half size and the unit far smaller (`--value-unit-size`, 0.3em by
  default: "91" "/100"), so a rating reads by its whole number first. Used for the values of a band with a `tone` (the Millésime:
  solo tile, expanded tiles, the leader of the ranking tile), whose metal or
  ink is set by the parent on the whole label (gradient text covers the
  small parts too).
-->
<script lang="ts">
  import { splitDecimals, splitValue } from '../../lib/shareImage';

  let { label }: { label: string } = $props();

  const value = $derived(splitValue(label));
  const parts = $derived(splitDecimals(value.number));
  /** "/100" sticks to the number; a word unit ("cm") keeps its space. */
  const unit = $derived(value.unit && !value.unit.startsWith('/') ? `\u00a0${value.unit}` : value.unit);
</script>

{parts.whole}{#if parts.fraction}<small class="fraction">{parts.fraction}</small>{/if}{#if unit}<small class="unit">{unit}</small>{/if}

<style>
  .fraction,
  .unit {
    font-size: 0.5em;
    letter-spacing: 0;
  }

  .unit {
    font-size: var(--value-unit-size, 0.3em);
    font-weight: 600;
  }
</style>
