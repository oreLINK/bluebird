<!--
  Generic full-window sheet ("over-page"): covers the whole window with a
  strong Liquid Glass surface (the page behind is heavily blurred), a round
  Liquid Glass back button on the left of its title (the pages are reached
  from the Menu view: back leads there, `sheets.close()`), and scrollable
  content.
  It rises from the bottom when it opens and slides back down when it closes
  (lib/transitions.ts `rise`, instant with reduced motion).
  While open, page scrolling is locked (lib/scrollLock.ts) and App.svelte
  makes the page inert. Closes with Escape or the back button; focus goes
  to the back button, then back to the element that opened it.
  Open state usually comes from lib/router.svelte.ts (`sheets`: `/<id>/` in the address).

  <AppSheet id="legal" title="Mentions légales" open={…} onclose={…}>…</AppSheet>
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { i18n } from '../lib/i18n/i18n.svelte';
  import { lockScroll, unlockScroll } from '../lib/scrollLock';
  import { rise } from '../lib/transitions';
  import Icon from './Icon.svelte';

  let {
    id,
    title,
    open,
    onclose,
    children,
  }: {
    id: string;
    title: string;
    open: boolean;
    onclose: () => void;
    children: Snippet;
  } = $props();

  let closeButton = $state<HTMLButtonElement>();
  /** Element that had focus before opening (the footer link…), focused again on close. */
  let opener: HTMLElement | null = null;

  // Before the DOM update: once the sheet renders, App.svelte makes the page
  // inert, which blurs the opener.
  $effect.pre(() => {
    if (open) opener = document.activeElement as HTMLElement | null;
  });

  $effect(() => {
    if (!open) return;
    lockScroll();
    closeButton?.focus({ preventScroll: true });
    return () => {
      unlockScroll();
      const target = opener;
      requestAnimationFrame(() => target?.focus({ preventScroll: true }));
    };
  });

  function onkeydown(event: KeyboardEvent) {
    if (open && event.key === 'Escape') {
      event.preventDefault();
      onclose();
    }
  }
</script>

<svelte:window {onkeydown} />

{#if open}
  <div
    class="sheet"
    role="dialog"
    aria-modal="true"
    aria-labelledby="{id}-sheet-title"
    transition:rise
  >
    <header class="head">
      <div class="head-inner">
        <button
          bind:this={closeButton}
          type="button"
          class="glass-round"
          aria-label={i18n.t('header.back')}
          onclick={onclose}
        >
          <Icon name="chevron-left" size={22} />
        </button>
        <h2 id="{id}-sheet-title">{title}</h2>
      </div>
    </header>
    <div class="scroll">
      <div class="content">
        {@render children()}
      </div>
    </div>
  </div>
{/if}

<style>
  .sheet {
    position: fixed;
    inset: 0;
    z-index: 50;
    display: flex;
    flex-direction: column;
    background: var(--sheet-bg);
    -webkit-backdrop-filter: blur(var(--sheet-blur)) saturate(170%);
    backdrop-filter: blur(var(--sheet-blur)) saturate(170%);
    color: var(--ink);
  }

  .head {
    flex: none;
    padding: max(12px, env(safe-area-inset-top)) max(var(--gutter), env(safe-area-inset-right)) 10px
      max(var(--gutter), env(safe-area-inset-left));
    border-bottom: 1px solid var(--glass-border);
  }

  .head-inner,
  .content {
    width: 100%;
    max-width: 720px;
    margin: 0 auto;
  }

  .head-inner {
    display: flex;
    align-items: center;
    gap: 12px;
  }

  h2 {
    min-width: 0;
    font-family: var(--font-display);
    letter-spacing: var(--display-tracking);
    font-size: 1.875rem;
    font-weight: var(--display-weight);
    line-height: 1.1;
    color: var(--brand);
  }

  .scroll {
    flex: 1;
    min-height: 0;
    overflow-y: auto;
    overscroll-behavior: contain;
    padding: 6px max(var(--gutter), env(safe-area-inset-right))
      max(32px, env(safe-area-inset-bottom)) max(var(--gutter), env(safe-area-inset-left));
  }

  /* On a phone the navigation bar is drawn over the sheet (App.svelte): room under the last line. */
  @media (max-width: 1023.98px) {
    .scroll {
      padding-bottom: var(--page-end);
    }
  }

  @supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
    .sheet {
      background: var(--glass-solid);
    }
  }

  @media (prefers-reduced-transparency: reduce) {
    .sheet {
      background: var(--glass-solid);
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
    }
  }
</style>
