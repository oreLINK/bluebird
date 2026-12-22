<!--
  The star of a station or ski area page, right of its name: empty, it adds
  the place to the favourites; full, a second tap removes it
  (lib/favorites.svelte.ts). A toggle button (`aria-pressed`), 44 px, the
  star drawn in `--favorite` (on the hero photo: `--favorite-on-image`, the
  outline in the text colour); a short pop on a change, none with reduced
  motion. The change is said to screen readers.
-->
<script lang="ts">
  import { favorites } from '../lib/favorites.svelte';
  import { i18n } from '../lib/i18n/i18n.svelte';

  let { massifId, id, name }: { massifId: string; id: string; name: string } = $props();

  const on = $derived(favorites.has(massifId, id));
  let said = $state('');

  function toggle() {
    favorites.toggle(massifId, id);
    said = i18n.t(on ? 'favorites.added' : 'favorites.removed', { name });
  }
</script>

<button
  type="button"
  class="star"
  class:on
  aria-pressed={on}
  aria-label={i18n.t(on ? 'favorites.remove' : 'favorites.add', { name })}
  onclick={toggle}
>
  {#key on}
    <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z" />
    </svg>
  {/key}
</button>
<span class="visually-hidden" role="status">{said}</span>

<style>
  .star {
    display: inline-grid;
    flex: none;
    place-items: center;
    width: 44px;
    height: 44px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: none;
    color: inherit;
    cursor: pointer;
  }

  svg {
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linejoin: round;
    filter: var(--favorite-shadow, none);
  }

  .on svg {
    fill: var(--favorite-mark, var(--favorite));
    stroke: var(--favorite-mark, var(--favorite));
    animation: pop 0.35s var(--ease-spring);
  }

  .star:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: 2px;
  }

  @keyframes pop {
    from {
      transform: scale(0.6);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .on svg {
      animation: none;
    }
  }
</style>
