<!--
  A glass pill and the menu it opens, shared by the place of the KPI view
  (PickerPlace.svelte) and the reach of the Spot page (PickerReach.svelte:
  the starting point and the longest drive). The menu is a native popover (top layer, a tap outside or
  Escape closes it, focus back to the pill) in Liquid Glass (--menu-* tokens),
  grown out of the pill just under it, left edges aligned (menuPosition of
  lib/shareImage.ts); scrolling or resizing the window closes it. The pill
  holds `pill` and a chevron turning up while open; the menu a heading (or
  `head`, drawn in its place: the month of the date menu), then `children`
  (AppMenuOption rows, given `close`), then `foot` (also given `close`). On
  opening, the focus goes to the `.option[aria-pressed="true"]`, else the
  first `.option`. With `tint` (a CSS colour: the date menu's day colour,
  --when-*) the pill is filled with it, text in --when-ink, and passes to a
  new tint in 0.45 s.
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import { menuPosition } from '../lib/shareImage';
  import Icon from './Icon.svelte';

  let {
    label,
    heading,
    width = 272,
    size = 'small',
    tint,
    pill,
    head,
    children,
    foot,
  }: {
    /** Accessible name of the pill (what it shows and what it opens). */
    label: string;
    /** First line of the menu, its accessible name. */
    heading: string;
    /** Width of the menu (px). */
    width?: number;
    /** `small`: the header's floating row (2.25rem); `medium`: the Spot page (2.5rem). */
    size?: 'small' | 'medium';
    /** Fill of the pill (a CSS colour, white text on it); glass when absent. */
    tint?: string;
    pill: Snippet;
    /** Drawn in place of the heading line (which stays the menu's name for screen readers). */
    head?: Snippet;
    children: Snippet<[() => void]>;
    foot?: Snippet<[() => void]>;
  } = $props();

  const uid = $props.id();
  const menuId = `menu-${uid}`;
  let button = $state<HTMLButtonElement>();
  let menu = $state<HTMLElement>();
  let open = $state(false);

  function close() {
    if (menu?.matches(':popover-open')) menu.hidePopover();
  }

  /** Under the pill, left edges aligned, inside the window. */
  function place() {
    if (!button || !menu) return;
    // Layout size: the opening animation scales the menu's box.
    const at = menuPosition(
      button.getBoundingClientRect(),
      { width: menu.offsetWidth || width, height: menu.offsetHeight || 180 },
      { width: window.innerWidth, height: window.innerHeight },
      8,
      8,
      { align: 'start', prefer: 'below' },
    );
    menu.style.left = `${at.left}px`;
    menu.style.top = `${at.top}px`;
    const b = button.getBoundingClientRect();
    menu.style.setProperty('--origin', `${b.left + b.width / 2 - at.left}px ${b.top + b.height / 2 - at.top}px`);
  }

  $effect(() => {
    const el = menu;
    if (!el) return;
    const before = (event: Event) => {
      open = (event as ToggleEvent).newState === 'open';
      if (open) place();
    };
    const toggled = (event: Event) => {
      if ((event as ToggleEvent).newState !== 'open') return;
      place();
      (el.querySelector<HTMLButtonElement>('.option[aria-pressed="true"]') ?? el.querySelector('.option'))?.focus();
      window.addEventListener('scroll', close, { passive: true, once: true });
      window.addEventListener('resize', close, { once: true });
    };
    el.addEventListener('beforetoggle', before);
    el.addEventListener('toggle', toggled);
    return () => {
      el.removeEventListener('beforetoggle', before);
      el.removeEventListener('toggle', toggled);
      window.removeEventListener('scroll', close);
      window.removeEventListener('resize', close);
    };
  });
</script>

<button
  type="button"
  class="menu-pill {size}"
  class:open
  class:tinted={!!tint}
  style:--pill-tint={tint}
  bind:this={button}
  popovertarget={menuId}
  aria-label={label}
>
  {@render pill()}
  <Icon name="chevron" size={14} class="chevron" />
</button>

<div class="menu" id={menuId} popover="auto" bind:this={menu} style:width="{width}px" aria-labelledby="{menuId}-heading">
  {#if head}
    <p class="visually-hidden" id="{menuId}-heading">{heading}</p>
    {@render head()}
  {:else}
    <p class="heading" id="{menuId}-heading">{heading}</p>
  {/if}
  {@render children(close)}
  {@render foot?.(close)}
</div>

<style>
  .menu-pill {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 6px;
    min-height: 2.25rem;
    max-width: 14rem;
    padding: 0 12px 0 10px;
    border: 1px solid var(--glass-edge);
    border-radius: 999px;
    background: var(--nav-glass);
    -webkit-backdrop-filter: blur(22px) saturate(170%);
    backdrop-filter: blur(22px) saturate(170%);
    box-shadow:
      inset 0 1px 0 var(--glass-hi),
      var(--float-shadow);
    color: var(--ink);
    font: inherit;
    font-size: 0.875rem;
    font-weight: 700;
    white-space: nowrap;
    cursor: pointer;
  }

  /* Filled with the day colour of the date menu (exact token, no glass). */
  .menu-pill.tinted {
    border-color: transparent;
    background: var(--pill-tint);
    -webkit-backdrop-filter: none;
    backdrop-filter: none;
    box-shadow: var(--float-shadow);
    color: var(--when-ink);
    transition: background-color 0.45s ease;
  }

  .menu-pill.tinted :global(.chevron) {
    color: currentColor;
    opacity: 0.85;
  }

  .menu-pill.tinted:focus-visible {
    outline-color: var(--focus);
  }

  .menu-pill.medium {
    min-height: 2.5rem;
    padding: 0 13px 0 12px;
  }

  .menu-pill :global(.chevron) {
    flex: none;
    color: var(--ink-faint);
    transition: transform 0.3s var(--ease-spring);
  }

  /* The chevron turns up while the menu is open. */
  .menu-pill.open :global(.chevron) {
    transform: rotate(180deg);
  }

  .menu-pill:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: 2px;
  }

  /* The menu: Liquid Glass in the top layer, like the share menu. */
  .menu {
    position: fixed;
    inset: auto;
    max-width: calc(100vw - 16px);
    max-height: min(28rem, calc(100dvh - 140px));
    margin: 0;
    padding: 8px;
    box-sizing: border-box;
    overflow-y: auto;
    border-radius: var(--radius-l);
    border: 1px solid var(--glass-edge);
    background: var(--menu-glass);
    box-shadow:
      inset 0 1px 0 var(--glass-hi),
      var(--menu-shadow);
    -webkit-backdrop-filter: blur(24px) saturate(180%);
    backdrop-filter: blur(24px) saturate(180%);
    color: var(--ink);
    font-family: var(--font-sans);
    font-size: 1rem;
    text-shadow: none;
    /* Closed (and where the opening starts): folded into the pill. */
    opacity: 0;
    transform: scale(0.35);
    transform-origin: var(--origin, 0 0);
    transition:
      opacity 0.16s ease-in,
      transform 0.2s cubic-bezier(0.5, 0, 0.75, 0.3),
      display 0.2s allow-discrete,
      overlay 0.2s allow-discrete;
  }

  .menu:popover-open {
    display: grid;
    /* An implicit auto column would grow to its content (the date grid). */
    grid-template-columns: minmax(0, 1fr);
    gap: 2px;
    opacity: 1;
    transform: none;
    transition:
      opacity 0.18s ease-out,
      transform 0.5s var(--ease-spring),
      display 0.5s allow-discrete,
      overlay 0.5s allow-discrete;
  }

  @starting-style {
    .menu:popover-open {
      opacity: 0;
      transform: scale(0.35);
    }
  }

  .heading {
    margin: 0;
    padding: 6px 12px;
    font-size: 0.78rem;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--ink-soft);
  }

  @supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
    .menu {
      background: var(--surface);
    }
  }

  @media (prefers-reduced-transparency: reduce) {
    .menu-pill,
    .menu {
      background: var(--surface);
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
    }

    .menu-pill.tinted {
      background: var(--pill-tint);
    }
  }

  /* Reduced motion: a plain fade, no growth. */
  @media (prefers-reduced-motion: reduce) {
    .menu-pill :global(.chevron),
    .menu-pill.tinted {
      transition: none;
    }

    .menu,
    .menu:popover-open {
      transform: none;
      transition:
        opacity 0.12s linear,
        display 0.12s allow-discrete,
        overlay 0.12s allow-discrete;
    }

    @starting-style {
      .menu:popover-open {
        transform: none;
      }
    }
  }
</style>
