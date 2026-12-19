<!--
  Tile format `compact` (TILES.md §2): no image, as tall as a solo tile (half a `full` or `banner` tile, so two stack beside one on wide screens).
  Drawn by TileRanking.svelte, shared by the three ranking formats.
-->
<script lang="ts">
  import type { TileProps } from '../registry';
  import TileRanking from './TileRanking.svelte';

  let props: TileProps = $props();
</script>

<TileRanking format="compact" {...props} />
