<!--
  The edge arrows of a solo track (tileSoloTrack.svelte.ts), for the tile
  and the header of the expanded tile: thin arrows centred on the height of
  the box they sit in (its nearest positioned parent), shown on a side only
  while there is a panel that way. A split track (a day with several
  panels) centres its double arrows (days) on the top half, over the layer
  that jumps days with a swipe, and its single arrows (every panel) on the
  bottom half.
-->
<script lang="ts">
  import Icon from '../../components/Icon.svelte';
  import { i18n } from '../../lib/i18n/i18n.svelte';
  import type { SoloTrack } from './tileSoloTrack.svelte';

  let { track, ontap }: { track: SoloTrack; /** A tap on the day layer. */ ontap?: () => void } = $props();

  let dayZone = $state<HTMLElement>();

  $effect(() => {
    const el = dayZone;
    if (!el) return;
    return track.daySwipe(el, () => ontap?.());
  });
</script>

{#if track.split}
  <div class="days" bind:this={dayZone} aria-hidden="true"></div>
  <button
    type="button"
    class="edge day prev"
    class:shown={track.prevDay !== null}
    inert={track.prevDay === null}
    aria-label={i18n.t('solo.prevDay')}
    onclick={() => track.jumpDay(track.prevDay)}
  >
    <Icon name="chevrons-left" size={18} />
  </button>
  <button
    type="button"
    class="edge day next"
    class:shown={track.nextDay !== null}
    inert={track.nextDay === null}
    aria-label={i18n.t('solo.nextDay')}
    onclick={() => track.jumpDay(track.nextDay)}
  >
    <Icon name="chevrons-right" size={18} />
  </button>
{/if}
<button
  type="button"
  class="edge prev"
  class:split={track.split}
  class:shown={track.canPrev}
  inert={!track.canPrev}
  aria-label={i18n.t('solo.prev')}
  onclick={() => track.step(-1)}
>
  <Icon name="chevron-left" size={18} />
</button>
<button
  type="button"
  class="edge next"
  class:split={track.split}
  class:shown={track.canNext}
  inert={!track.canNext}
  aria-label={i18n.t('solo.next')}
  onclick={() => track.step(1)}
>
  <Icon name="chevron-right" size={18} />
</button>

<style>
  /* The top half jumps days. Its layer lies over the top of the box;
     sideways moves are its own, vertical ones scroll the page; no text
     selection while dragging with a mouse. */
  .days {
    position: absolute;
    inset: 0 0 50%;
    z-index: 2;
    touch-action: pan-y;
    user-select: none;
    cursor: pointer;
  }

  .edge {
    position: absolute;
    top: 50%;
    z-index: 3;
    display: grid;
    place-items: center;
    width: 24px;
    height: 44px;
    padding: 0;
    border: 0;
    border-radius: 999px;
    background: none;
    color: inherit;
    opacity: 0;
    transform: translate(var(--edge-shift), -50%);
    transition:
      opacity 0.25s ease,
      transform 0.25s ease;
    cursor: pointer;
  }

  .edge.prev {
    left: 2px;
    --edge-shift: 4px;
  }

  .edge.next {
    right: 2px;
    --edge-shift: -4px;
  }

  .edge.shown {
    opacity: 0.6;
    transform: translate(0, -50%);
  }

  .edge.split {
    top: 75%;
  }

  .edge.day {
    top: 25%;
  }

  .edge:hover,
  .edge:focus-visible {
    opacity: 1;
  }

  .edge:focus-visible {
    outline: 3px solid var(--focus);
  }

  @media (prefers-reduced-motion: reduce) {
    .edge {
      transition: none;
    }
  }
</style>
