<!--
  One row of an AppMenu: an optional `lead` (an icon in a round), the name
  (followed by `badges`, e.g. country flags) and a hint under it, a check
  when chosen (`aria-pressed`).
-->
<script lang="ts">
  import type { Snippet } from 'svelte';
  import Icon from './Icon.svelte';

  let {
    name,
    hint,
    pressed,
    busy = false,
    dense = false,
    lead,
    badges,
    onclick,
  }: {
    name: string;
    hint?: string;
    pressed: boolean;
    busy?: boolean;
    /** A shorter row (44 px), for a long list of one-line choices. */
    dense?: boolean;
    lead?: Snippet;
    /** Drawn right after the name, on its line (the flags of a massif). */
    badges?: Snippet;
    onclick: () => void;
  } = $props();
</script>

<button type="button" class="option" class:dense aria-pressed={pressed} aria-busy={busy || undefined} {onclick}>
  {#if lead}<span class="lead" class:busy aria-hidden="true">{@render lead()}</span>{/if}
  <span class="labels">
    {#if badges}
      <span class="name-line"><span class="name">{name}</span>{@render badges()}</span>
    {:else}
      <span class="name">{name}</span>
    {/if}
    {#if hint}<span class="hint">{hint}</span>{/if}
  </span>
  <span class="mark" aria-hidden="true">{#if pressed}<Icon name="check" size={18} />{/if}</span>
</button>

<style>
  .option {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-height: 3.25rem;
    padding: 8px 12px;
    border: 0;
    border-radius: 16px;
    background: none;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
  }

  .option.dense {
    min-height: 2.75rem;
    padding-block: 4px;
  }

  .option:hover,
  .option:focus-visible,
  .option[aria-pressed='true'] {
    background: var(--menu-row);
  }

  .option:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: -3px;
  }

  .lead {
    display: grid;
    place-items: center;
    flex: none;
    width: 2.25rem;
    height: 2.25rem;
    border-radius: 999px;
    background: color-mix(in srgb, var(--brand) 14%, transparent);
    color: var(--brand);
  }

  .lead.busy :global(svg) {
    animation: pulse 1s ease-in-out infinite alternate;
  }

  @keyframes pulse {
    to {
      opacity: 0.35;
    }
  }

  .labels {
    display: grid;
    flex: 1;
    gap: 1px;
    min-width: 0;
  }

  .name {
    font-weight: 600;
  }

  .name-line {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px 8px;
    min-width: 0;
  }

  .hint {
    font-size: 0.8rem;
    line-height: 1.35;
    color: var(--ink-soft);
  }

  .mark {
    display: grid;
    place-items: center;
    width: 22px;
    flex: none;
    color: var(--prob-high);
  }

  @media (prefers-reduced-motion: reduce) {
    .lead.busy :global(svg) {
      animation: none;
    }
  }
</style>
