<!--
  Static placeholder shown in place of a ranking tile while its data loads.
  Mirrors the layout of the format (TileRanking.svelte): the title, then the
  podium (the leader's value and name, two rows); on `full` the image is a
  grey card, on `banner` a grey band. Same heights as the tiles. No
  animation, on purpose.
-->
<script lang="ts">
  import type { SkeletonVariant } from '../registry';

  let {
    id,
    title,
    variant = 'compact',
  }: {
    id: string;
    title: string;
    variant?: SkeletonVariant;
  } = $props();
</script>

<section class="card" aria-labelledby="{id}-title" aria-busy="true">
  <div class="card-body {variant}">
    <div class="top">
      <h2 id="{id}-title">{title}</h2>
      <span class="lead" aria-hidden="true"><i class="value"></i><i class="name"></i></span>
    </div>
    <div class="rows" aria-hidden="true"><i></i><i></i></div>
  </div>
</section>

<style>
  .card-body {
    display: grid;
    grid-template-rows: minmax(0, 1fr) auto;
    height: var(--tile-front-h);
  }

  .card-body.compact {
    height: var(--tile-compact-h);
  }

  .top {
    display: grid;
    align-content: space-between;
    padding: 14px 26px;
  }

  .full {
    background: var(--track);
  }

  .card-body.banner {
    grid-template-rows: var(--tile-banner-h) minmax(0, 1fr);
  }

  .banner .top {
    background: var(--track);
  }

  h2 {
    margin: 0;
    font-family: var(--font-display);
    font-size: 1.0625rem;
    font-weight: var(--display-weight);
    letter-spacing: var(--display-tracking);
    color: var(--ink-faint);
  }

  .lead {
    display: flex;
    align-items: flex-end;
    gap: 12px;
  }

  i {
    display: block;
    border-radius: var(--radius-s, 8px);
    background: var(--track);
  }

  .full i,
  .banner .lead i {
    background: var(--surface);
  }

  .value {
    width: 6rem;
    height: 3rem;
  }

  .compact .value {
    width: 4.5rem;
    height: 2.25rem;
  }

  .name {
    width: 7rem;
    height: 1rem;
    margin-bottom: 0.3rem;
  }

  .rows {
    display: grid;
    gap: 10px;
    padding: 0 26px 18px;
  }

  .banner .rows {
    align-content: center;
    gap: 2.25rem;
    padding-block: 0;
  }

  .rows i {
    height: 1rem;
  }

  .full .rows i {
    height: 2.625rem;
  }

  .compact .rows {
    gap: 6px;
    padding-bottom: 12px;
  }

  .compact .rows i {
    width: 70%;
    height: 0.75rem;
  }
</style>
