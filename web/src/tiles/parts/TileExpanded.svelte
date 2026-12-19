<!--
  The window of an expanded tile, shared by the solo tiles
  (TileSoloExpanded.svelte) and the ranking tiles (TileRankingExpanded.svelte):
  opened by a tap on a tile, the tile grows into it and shrinks back into
  the tile when it closes (a FLIP morph: the window opens from the tile's
  box while its content slides from the tile's place; the text and the
  controls (`[data-fade]`, the `.edge` arrows) fade in once it has grown; a
  plain fade with reduced motion).
  The content (`children`) scrolls inside a solid window. The "?" button in
  the top right corner blurs it and shows `explanation` on top (the back of
  the tile, TileBack.svelte), until "?" or the back button is pressed again;
  without `explanation` there is no "?" (the place view, PickerPlace.svelte).
  Closes with ×, Escape (the explanation first) or the backdrop; the page
  behind is blurred and inert (App.svelte), focus goes back to the tile.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import { fade } from 'svelte/transition';
  import Icon from '../../components/Icon.svelte';
  import { i18n } from '../../lib/i18n/i18n.svelte';
  import { lockScroll, unlockScroll } from '../../lib/scrollLock';

  let {
    from,
    labelledby,
    onclose,
    children,
    explanation,
  }: {
    /** Box of the tile it grows from (and shrinks back into). */
    from: DOMRect | null;
    /** Id of the heading that names the window (inside `children`). */
    labelledby: string;
    onclose: () => void;
    children: Snippet;
    /** The explanation shown over the blurred content by "?"; none: no "?". */
    explanation?: Snippet;
  } = $props();

  let explain = $state(false);
  let closing = $state(false);
  let closeButton = $state<HTMLButtonElement>();
  let box = $state<HTMLElement>();
  let frame = $state<HTMLElement>();
  let content = $state<HTMLElement>();
  let backdrop = $state<HTMLElement>();
  const reduced = $derived(prefersReducedMotion.current);

  let opener: HTMLElement | null = null;
  $effect.pre(() => {
    opener ??= document.activeElement as HTMLElement | null;
  });

  $effect(() => {
    lockScroll();
    closeButton?.focus({ preventScroll: true });
    return () => {
      unlockScroll();
      const target = opener;
      requestAnimationFrame(() => target?.focus({ preventScroll: true }));
    };
  });

  /*
   * The morph. The window is laid out at its own size from the start; a
   * clip opens it from the tile's box to its own, while the frame slides
   * from the tile's place to its own, so the image or effect behind seems to
   * grow out of the tile. Transform and clip only: no layout per frame, and
   * a canvas inside is never resized. The text fades in once most of the
   * way grown; closing plays it back into the tile's box, the text fading
   * first, and the window fades out at the very end over the tile.
   */
  const GROW = { duration: 460, easing: 'cubic-bezier(0.2, 0.9, 0.25, 1.04)' };
  const SHRINK = { duration: 380, easing: 'cubic-bezier(0.4, 0, 0.2, 1)' };

  function geometry() {
    const to = box?.getBoundingClientRect();
    if (!from || !to || !to.width || !to.height) return null;
    const radius = frame ? getComputedStyle(frame).borderTopLeftRadius || '24px' : '24px';
    const t = from.top - to.top;
    const l = from.left - to.left;
    const r = to.right - from.right;
    const b = to.bottom - from.bottom;
    return {
      clip: `inset(${t}px ${r}px ${b}px ${l}px round ${radius})`,
      open: `inset(0px 0px 0px 0px round ${radius})`,
      shift: `translate(${l}px, ${t}px)`,
    };
  }

  /** The text and the controls: they fade in once grown, out before shrinking. */
  function fades(): Element[] {
    return frame ? [...frame.querySelectorAll('[data-fade], .edge')] : [];
  }

  $effect(() => {
    if (!box || !frame || typeof box.animate !== 'function') return;
    const g = reduced ? null : geometry();
    backdrop?.animate([{ opacity: 0 }, { opacity: 1 }], { duration: reduced ? 160 : 320, easing: 'ease-out' });
    if (!g) {
      box.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 160, easing: 'ease-out' });
      return;
    }
    box.animate([{ clipPath: g.clip }, { clipPath: g.open }], GROW);
    frame.animate([{ transform: g.shift }, { transform: 'none' }], GROW);
    for (const el of fades()) {
      el.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 240, delay: 180, easing: 'ease-out', fill: 'backwards' });
    }
  });

  export function close() {
    if (closing) return;
    closing = true;
    explain = false;
    if (!box || !frame || typeof box.animate !== 'function') return onclose();
    const g = reduced ? null : geometry();
    const fadeOut = { duration: reduced ? 140 : 300, easing: 'ease-in', fill: 'forwards' as const };
    backdrop?.animate([{ opacity: 1 }, { opacity: 0 }], fadeOut);
    if (!g) {
      box.animate([{ opacity: 1 }, { opacity: 0 }], fadeOut).finished.then(onclose, onclose);
      return;
    }
    // The header goes back to the top, under the fading text.
    content?.scrollTo({ top: 0, behavior: 'instant' });
    for (const el of fades()) el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 140, fill: 'forwards' });
    box.animate([{ clipPath: g.open }, { clipPath: g.clip }], { ...SHRINK, fill: 'forwards' });
    box.animate([{ opacity: 1 }, { opacity: 1, offset: 0.7 }, { opacity: 0 }], { ...SHRINK, easing: 'linear', fill: 'forwards' });
    frame
      .animate([{ transform: 'none' }, { transform: g.shift }], { ...SHRINK, fill: 'forwards' })
      .finished.then(onclose, onclose);
  }

  function onkeydown(event: KeyboardEvent) {
    if (event.key !== 'Escape') return;
    event.preventDefault();
    if (explain) explain = false;
    else close();
  }
</script>

<svelte:window {onkeydown} />

<div class="backdrop" bind:this={backdrop} onclick={close} aria-hidden="true"></div>
<div class="zoom" bind:this={box} role="dialog" aria-modal="true" aria-labelledby={labelledby} inert={closing}>
  <div class="frame card-body" bind:this={frame}>
    <div class="content" bind:this={content} class:blurred={explain} inert={explain}>
      {@render children()}
    </div>

    {#if explain && explanation}
      <div class="explain" transition:fade={{ duration: reduced ? 0 : 160 }}>
        {@render explanation()}
        <button type="button" class="back" onclick={() => (explain = false)}>
          <Icon name="chevron-left" size={18} />
          {i18n.t('zoom.back')}
        </button>
      </div>
    {/if}

    <div class="tools" data-fade>
      {#if explanation}
        <button
          type="button"
          class="tool"
          aria-label={i18n.t('zoom.explain')}
          aria-pressed={explain}
          onclick={() => (explain = !explain)}
        >
          <Icon name="help" size={20} />
        </button>
      {/if}
      <button bind:this={closeButton} type="button" class="tool" aria-label={i18n.t('zoom.close')} onclick={close}>
        <Icon name="close" size={20} />
      </button>
    </div>
  </div>
</div>

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    z-index: 40;
    background: var(--scrim);
    -webkit-backdrop-filter: blur(14px) saturate(120%);
    backdrop-filter: blur(14px) saturate(120%);
  }

  .zoom {
    position: fixed;
    inset: calc(env(safe-area-inset-top) + 16px) var(--gutter) calc(env(safe-area-inset-bottom) + 16px);
    z-index: 41;
    width: min(560px, calc(100vw - 2 * var(--gutter)));
    margin: 0 auto;
  }

  /* Solid, like the tile it grows from: the page never shows through it
     while the blur behind fades in. */
  .frame {
    position: relative;
    height: 100%;
    background: var(--surface);
  }

  .content {
    height: 100%;
    overflow-y: auto;
    overscroll-behavior: contain;
    transition: filter 0.2s ease;
  }

  .content.blurred {
    filter: blur(10px);
  }

  .explain {
    position: absolute;
    inset: 0;
    z-index: 6;
    overflow-y: auto;
    overscroll-behavior: contain;
    /* Room for the two tool buttons above the explanation. */
    padding: 64px 6px 18px;
    background: color-mix(in srgb, var(--surface) 72%, transparent);
  }

  .back {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 2.75rem;
    margin: 8px 12px 0;
    padding: 0 16px;
    border-radius: 999px;
    border: 1px solid var(--line);
    background: var(--surface);
    color: var(--ink);
    font: inherit;
    font-weight: 600;
    cursor: pointer;
  }

  .tools {
    position: absolute;
    top: 10px;
    right: 10px;
    z-index: 7;
    display: flex;
    gap: 8px;
  }

  .tool {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: 999px;
    border: 1px solid var(--glass-edge);
    background: var(--expanded-glass);
    -webkit-backdrop-filter: blur(12px) saturate(140%);
    backdrop-filter: blur(12px) saturate(140%);
    color: var(--ink);
    cursor: pointer;
  }

  .tool[aria-pressed='true'] {
    border-color: var(--brand);
    background: var(--brand);
    color: var(--on-brand);
  }

  .tool:focus-visible,
  .back:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    .content {
      transition: none;
    }
  }

  @media (prefers-reduced-transparency: reduce) {
    .backdrop {
      background: var(--scrim-solid);
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
    }

    .explain {
      background: var(--surface);
    }

    .tool {
      background: var(--surface);
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
    }
  }
</style>
