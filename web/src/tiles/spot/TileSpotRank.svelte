<!--
  The big rank number of a Spot row (components/PageSpot.svelte), like a
  streaming service's top 10: in the top left quarter of the card, a little
  over its top and left edges (the row item leaves `--spot-rank-rise` above
  the card; the number starts `--spot-rank-lean` left of it), in the logo's
  lettering (`--font-logo`, Barlow Semi Condensed ExtraBold Italic,
  `--spot-rank-size`), filled with the page (`--bg`) and outlined
  (`--spot-rank-stroke`): a cut out of the photo, which is not darkened.
  Drawn in SVG so its top sits exactly on the item's top (the figures are
  0.7 em tall, baseline at 0.72 em). Decorative: the card's name says the
  rank.
-->
<script lang="ts">
  let { rank }: { rank: number } = $props();
</script>

<svg class="rank" aria-hidden="true"><text x="0.03em" y="0.72em">{rank}</text></svg>

<style>
  .rank {
    position: absolute;
    top: 0;
    left: calc(-1 * var(--spot-rank-lean));
    z-index: 2;
    width: 1.2em;
    height: 0.78em;
    overflow: visible;
    font-family: var(--font-logo);
    font-size: var(--spot-rank-size);
    font-style: italic;
    font-weight: 800;
    letter-spacing: -0.01em;
    pointer-events: none;
    user-select: none;
  }

  /* The outline under the fill: half of it shows, around the figure. */
  text {
    fill: var(--bg);
    stroke: var(--spot-rank-stroke);
    stroke-width: 6px;
    stroke-linejoin: round;
    paint-order: stroke;
  }
</style>
