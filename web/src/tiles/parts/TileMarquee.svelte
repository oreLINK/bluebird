<!--
  A resort's name on one line (TILES.md §9 "Long names"). When it fits its
  box it is plain text; when it does not, it scrolls in a continuous loop:
  still for a moment, then sliding left with a slow start, a faster middle
  and a slow end until its copy, a gap behind, takes its place. The right
  edge fades while it scrolls; the left one only fades the name leaving,
  never the copy arriving (its mask stays on the box's edge as the name
  slides, `shift` in step with `slide`). It only plays on screen (from
  the start each time it comes into view, so a swiped panel shows the
  beginning of the name) and never with reduced motion, where the name
  ends in an ellipsis as before. The copy is hidden from screen readers.
  Timing in `tileMarquee.ts`. The parent sizes the box (`min-width: 0` in a
  flex row); the copy is out of the flow, so the name's own width is
  unchanged and a box that hugs its content still does.
-->
<script lang="ts" module>
  // One observer of each kind for every name of the page.
  const sizes = new Map<Element, () => void>();
  const views = new Map<Element, (seen: boolean) => void>();
  let resizer: ResizeObserver | undefined;
  let viewer: IntersectionObserver | undefined;

  function watchSize(el: Element, measure: () => void): () => void {
    resizer ??= new ResizeObserver((entries) => {
      for (const entry of entries) sizes.get(entry.target)?.();
    });
    sizes.set(el, measure);
    resizer.observe(el);
    return () => {
      sizes.delete(el);
      resizer?.unobserve(el);
    };
  }

  function watchView(el: Element, show: (seen: boolean) => void): () => void {
    viewer ??= new IntersectionObserver(
      (entries) => {
        for (const entry of entries) views.get(entry.target)?.(entry.isIntersecting);
      },
      { threshold: 0.6 },
    );
    views.set(el, show);
    viewer.observe(el);
    return () => {
      views.delete(el);
      viewer?.unobserve(el);
    };
  }
</script>

<script lang="ts">
  import { prefersReducedMotion } from 'svelte/motion';
  import { MARQUEE_GAP_EM, marqueeDuration, overflows } from './tileMarquee';

  let { text }: { text: string } = $props();

  let box = $state<HTMLSpanElement>();
  let track = $state<HTMLSpanElement>();
  let long = $state(false);
  let distance = $state(0);
  let seen = $state(false);

  // Layout sizes (offsetWidth, clientWidth), never the transformed box: a
  // tile pressed (scale 0.97) or the header island shrunk must not count.
  function measure() {
    if (!box || !track) return;
    const width = track.offsetWidth;
    long = overflows(width, box.clientWidth);
    distance = width + parseFloat(getComputedStyle(box).fontSize) * MARQUEE_GAP_EM;
  }

  $effect(() => {
    void text;
    const el = box;
    if (!el) return;
    measure();
    let live = true;
    document.fonts?.ready.then(() => {
      if (live) measure();
    });
    const stop = watchSize(el, measure);
    return () => {
      live = false;
      stop();
    };
  });

  const moving = $derived(long && !prefersReducedMotion.current);

  $effect(() => {
    const el = box;
    if (!el || !moving) return;
    const stop = watchView(el, (shown) => (seen = shown));
    return () => {
      stop();
      seen = false;
    };
  });

  const run = $derived(moving && seen);
</script>

<span
  class="marquee"
  class:moving
  class:run
  bind:this={box}
  style:--marquee-gap="{MARQUEE_GAP_EM}em"
  style:--marquee-distance={moving ? `${distance}px` : undefined}
  style:--marquee-duration={moving ? `${marqueeDuration(distance)}ms` : undefined}
  ><span class="track" bind:this={track}
    >{#if moving}<span class="leaving">{text}</span><span class="echo" aria-hidden="true">{text}</span
      >{:else}{text}{/if}</span
  ></span
>

<style>
  .marquee {
    display: block;
    min-width: 0;
    max-width: 100%;
    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;
  }

  .track {
    position: relative;
  }

  /* The right edge fades while the name scrolls. */
  .moving {
    --marquee-fade: 0.75em;
    -webkit-mask-image: linear-gradient(
      90deg,
      #000 calc(100% - var(--marquee-fade)),
      transparent 100%
    );
    mask-image: linear-gradient(
      90deg,
      #000 calc(100% - var(--marquee-fade)),
      transparent 100%
    );
    text-overflow: clip;
  }

  .moving .track {
    display: inline-block;
  }

  /* The left fade belongs to the name only: its mask starts at the box's
     left edge and moves with it (`shift`), so the copy arriving behind it
     is never faded. What lies left of the mask is outside the box anyway. */
  .leaving {
    display: inline-block;
    -webkit-mask-image: linear-gradient(
      90deg,
      transparent 0,
      #000 var(--marquee-fade-start),
      #000 100%
    );
    mask-image: linear-gradient(
      90deg,
      transparent 0,
      #000 var(--marquee-fade-start),
      #000 100%
    );
    -webkit-mask-repeat: no-repeat;
    mask-repeat: no-repeat;
    -webkit-mask-size: 100% 100%;
    mask-size: 100% 100%;
  }

  .echo {
    position: absolute;
    top: 0;
    left: 100%;
    padding-left: var(--marquee-gap);
  }

  .run .track {
    animation: slide var(--marquee-duration) linear infinite;
  }

  .run .leaving {
    animation:
      shift var(--marquee-duration) linear infinite,
      fade var(--marquee-duration) linear infinite;
  }

  /* Still for 35 % of the cycle, then one eased slide (slow, fast, slow)
     by the name's width and the gap: the copy lands where the name was.
     `--marquee-distance` is that width and gap in px (measured). */
  @keyframes slide {
    0%,
    35% {
      transform: translateX(0);
      animation-timing-function: cubic-bezier(0.65, 0, 0.35, 1);
    }
    100% {
      transform: translateX(calc(-1 * var(--marquee-distance)));
    }
  }

  /* The name's mask, the other way at the same pace: it stays on the box's
     left edge while the name slides under it. */
  @keyframes shift {
    0%,
    35% {
      -webkit-mask-position: 0 0;
      mask-position: 0 0;
      animation-timing-function: cubic-bezier(0.65, 0, 0.35, 1);
    }
    100% {
      -webkit-mask-position: var(--marquee-distance) 0;
      mask-position: var(--marquee-distance) 0;
    }
  }

  /* The left edge fades once the name starts to move, until it has left
     (`--marquee-fade-start` is registered in base.css so it can be
     animated); back to none as the loop starts again, where the copy, never
     faded, gives way to the name. */
  @keyframes fade {
    0%,
    35% {
      --marquee-fade-start: 0px;
    }
    42%,
    100% {
      --marquee-fade-start: var(--marquee-fade);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .run .track,
    .run .leaving {
      animation: none;
    }
  }
</style>
