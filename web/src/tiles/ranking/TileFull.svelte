<!--
  Tile format `full` (TILES.md §2): the image (photo of the leading station or illustration) fills the whole card, behind the head and the podium; the second and the third on glass rows.
  Drawn by TileRanking.svelte, shared by the three ranking formats.
-->
<script lang="ts">
  import type { TileProps } from '../registry';
  import TileRanking from './TileRanking.svelte';

  let props: TileProps = $props();
</script>

<TileRanking format="full" {...props} />
