<!--
  Tile format `banner` (TILES.md §2): the image is a band at the top holding the head and the leader; the second and the third below it on the card.
  Drawn by TileRanking.svelte, shared by the three ranking formats.
-->
<script lang="ts">
  import type { TileProps } from '../registry';
  import TileRanking from './TileRanking.svelte';

  let props: TileProps = $props();
</script>

<TileRanking format="banner" {...props} />
