<!--
  The starting point of the Spot page: opened from its place pill, it grows
  out of it in the window of the expanded tiles (tiles/parts/TileExpanded.svelte:
  morph, ×, Escape, backdrop, focus back to the pill; no "?"), like the place
  view of the KPI page (PickerPlace.svelte). Header: the massif's mountain,
  "Point de départ", the starting point in large. Below, "Autour de moi"
  (the device's position, asked on demand and kept in memory only), then the
  cities of config/layout.yaml `spot.origins`. A choice applies at once and
  the window shrinks back into the pill.
-->
<script lang="ts">
  import TileExpanded from '../tiles/parts/TileExpanded.svelte';
  import TileMedia from '../tiles/parts/TileMedia.svelte';
  import { layout, massifs } from '../lib/config';
  import { i18n } from '../lib/i18n/i18n.svelte';
  import Icon from './Icon.svelte';

  let {
    from,
    chosen,
    title,
    massifId,
    onchoose,
    onclose,
  }: {
    /** Box of the pill it grows from (and shrinks back into). */
    from: DOMRect | null;
    /** The chosen origin id, or `here`. */
    chosen: string;
    /** The starting point shown. */
    title: string;
    /** The massif of the page (its mountain in the header). */
    massifId: string;
    /** Called with an origin id or `here`. */
    onchoose: (id: string) => void;
    onclose: () => void;
  } = $props();

  const uid = $props.id();
  let expanded = $state<ReturnType<typeof TileExpanded>>();
  const origins = layout.spot?.origins ?? [];
  const massif = $derived(massifs.find((m) => m.id === massifId));

  function choose(id: string) {
    onchoose(id);
    expanded?.close();
  }
</script>

<TileExpanded bind:this={expanded} {from} labelledby="{uid}-title" {onclose}>
  <div class="hero">
    <div class="media" aria-hidden="true">
      <TileMedia scene="mountain" skyline={massif?.skyline ?? []} />
      <div class="shade"></div>
    </div>
    <div class="head" data-fade>
      <p class="eyebrow"><Icon name="pin" size={16} />{i18n.t('spot.place')}</p>
      <h2 id="{uid}-title" class="name">{title}</h2>
    </div>
  </div>

  <div class="below" data-fade>
    <section aria-labelledby="{uid}-here">
      <h3 id="{uid}-here" class="level-title">{i18n.t('spot.here')}</h3>
      <ul class="options">
        <li>
          <button type="button" class="option" aria-pressed={chosen === 'here'} onclick={() => choose('here')}>
            <Icon name="locate" size={18} />
            <span class="label">{i18n.t('spot.locate')}</span>
            <span class="mark" aria-hidden="true">
              {#if chosen === 'here'}<Icon name="check" size={18} />{/if}
            </span>
          </button>
        </li>
      </ul>
      <p class="note">{i18n.t('spot.hereNote')}</p>
    </section>
    <section aria-labelledby="{uid}-cities">
      <h3 id="{uid}-cities" class="level-title">{i18n.t('spot.cities')}</h3>
      <ul class="options">
        {#each origins as origin (origin.id)}
          <li>
            <button type="button" class="option" aria-pressed={chosen === origin.id} onclick={() => choose(origin.id)}>
              <span class="label">{i18n.pick(origin.name)}</span>
              <span class="mark" aria-hidden="true">
                {#if chosen === origin.id}<Icon name="check" size={18} />{/if}
              </span>
            </button>
          </li>
        {/each}
      </ul>
    </section>
  </div>
</TileExpanded>

<style>
  .hero {
    position: relative;
    display: flex;
    align-items: flex-end;
    height: 11rem;
    overflow: hidden;
    color: var(--on-image);
    text-shadow: var(--image-text-shadow);
  }

  .media,
  .shade {
    position: absolute;
    inset: 0;
  }

  .shade {
    background: var(--image-shade);
  }

  .head {
    position: relative;
    z-index: 1;
    display: grid;
    gap: 2px;
    min-width: 0;
    padding: 0 20px 18px;
  }

  .eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    margin: 0;
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .name {
    margin: 0;
    font-family: var(--font-display);
    font-size: 2rem;
    font-weight: var(--display-weight);
    letter-spacing: var(--display-tracking);
    line-height: 1.15;
    overflow-wrap: anywhere;
  }

  .below {
    display: grid;
    gap: 22px;
    padding: 18px 16px 24px;
  }

  .level-title {
    margin: 0 4px 8px;
    color: var(--ink-soft);
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .note {
    margin: 8px 4px 0;
    color: var(--ink-soft);
    font-size: 0.8125rem;
    line-height: 1.4;
  }

  .options {
    display: grid;
    margin: 0;
    padding: 0;
    list-style: none;
    border-radius: var(--radius-m);
    border: 1px solid var(--line);
    background: var(--surface-2);
    overflow: hidden;
  }

  .options li + li {
    border-top: 1px solid var(--line);
  }

  .option {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    min-height: 3.25rem;
    padding: 0 12px 0 16px;
    border: 0;
    background: none;
    color: var(--ink);
    font: inherit;
    font-size: 0.9375rem;
    font-weight: 600;
    text-align: left;
    cursor: pointer;
  }

  .label {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .mark {
    display: grid;
    place-items: center;
    flex: none;
    width: 20px;
    color: var(--brand);
  }

  .option[aria-pressed='true'] {
    background: color-mix(in srgb, var(--brand) 10%, transparent);
  }

  @media (hover: hover) {
    .option:hover {
      background: color-mix(in srgb, var(--brand) 6%, transparent);
    }
  }

  .option:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: -3px;
  }
</style>
