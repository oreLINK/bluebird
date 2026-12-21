<!--
  The place view: opened from the place line of the header, it grows out of
  it in the window of the expanded tiles (tiles/parts/TileExpanded.svelte:
  morph, ×, Escape, backdrop, focus back to the place line; no "?").
  Header: the massif's mountain illustration under a shade, "Lieu", the
  chosen place in large (its upper levels above it) and its number of
  resorts. Below, one section per place level of lib/geoLevels.ts
  (`placeLevels`): continent (from two continents), massif, ski area
  (domaine); every option is a row with its number of resorts, the chosen one
  checked. An area level starts with "Toutes les stations", which
  takes the place back up one level. Choosing narrows the place at once
  (App.svelte) and keeps the view open while a finer level remains;
  otherwise the window shrinks back into the place line.
-->
<script lang="ts">
  import { tick } from 'svelte';
  import TileExpanded from '../tiles/parts/TileExpanded.svelte';
  import TileMedia from '../tiles/parts/TileMedia.svelte';
  import { continents, massifs, siteSkiAreas, siteStations } from '../lib/config';
  import type { Localized } from '../lib/generated/massifs';
  import { type PlaceLevel, placeLevels } from '../lib/geoLevels';
  import { i18n } from '../lib/i18n/i18n.svelte';
  import Icon from './Icon.svelte';

  let {
    from,
    path,
    massifId,
    names,
    onchoose,
    onclose,
  }: {
    /** Box of the place line it grows from (and shrinks back into). */
    from: DOMRect | null;
    /** The chosen place levels (`geoState(...).path`). */
    path: string[];
    /** The massif shown (the remembered one when no massif is chosen). */
    massifId: string;
    /** The place shown, level by level (massif first). */
    names: Localized[];
    /** Called with the new place path. */
    onchoose: (path: string[]) => void;
    onclose: () => void;
  } = $props();

  const uid = $props.id();
  let expanded = $state<ReturnType<typeof TileExpanded>>();
  let body = $state<HTMLElement>();

  /** With no massif chosen, the massif shown counts as chosen: its ski areas are listed. */
  const shown = $derived(path.length > 0 ? path : massifId ? [massifId] : []);
  const levels = $derived(placeLevels(shown, massifs, siteStations, siteSkiAreas, massifId, continents));
  const massif = $derived(massifs.find((m) => m.id === (shown[0] ?? massifId)));
  /** Resorts of the place shown. */
  const count = $derived.by(() => {
    const chosen = levels.flatMap((l) => l.options.filter((o) => o.chosen));
    return chosen.at(-1)?.count ?? 0;
  });
  const title = $derived(names.at(-1));
  const above = $derived(names.slice(0, -1));

  const KIND_LABELS = { continent: 'place.continent', massif: 'place.massif', area: 'place.area' } as const;

  const countLabel = (n: number) => (n === 1 ? i18n.t('place.one') : i18n.t('ranking.count', { count: String(n) }));

  async function choose(next: string[]) {
    const deeper = placeLevels(next, massifs, siteStations, siteSkiAreas, massifId, continents).some(
      (l) => l.depth >= next.length,
    );
    onchoose(next);
    if (!deeper) {
      expanded?.close();
      return;
    }
    await tick();
    body?.querySelector<HTMLElement>(`[data-depth="${next.length}"] button`)?.focus({ preventScroll: true });
  }

  /** The "every resort" row of an area level is chosen when no option is. */
  const noneChosen = (level: PlaceLevel) => !level.options.some((o) => o.chosen);
</script>

<TileExpanded bind:this={expanded} {from} labelledby="{uid}-title" {onclose}>
  <div class="hero">
    {#if massif}
      <div class="media" aria-hidden="true">
        <TileMedia scene="mountain" skyline={massif.skyline ?? []} />
        <div class="shade"></div>
      </div>
    {/if}
    <div class="head" data-fade>
      <p class="eyebrow"><Icon name="pin" size={16} />{i18n.t('place.title')}</p>
      {#if above.length > 0}
        <p class="above">{above.map((n) => i18n.pick(n)).join(' › ')}</p>
      {/if}
      <h2 id="{uid}-title" class="name">{title ? i18n.pick(title) : ''}</h2>
      {#if count > 0}<p class="count">{countLabel(count)}</p>{/if}
    </div>
  </div>

  <div class="below" bind:this={body} data-fade>
    {#each levels as level (level.depth)}
      <section class="level" data-depth={level.depth} aria-labelledby="{uid}-l{level.depth}">
        <h3 id="{uid}-l{level.depth}" class="level-title">{i18n.t(KIND_LABELS[level.kind])}</h3>
        <ul class="options">
          {#if level.depth > 0}
            <li>
              <button
                type="button"
                class="option"
                aria-pressed={noneChosen(level)}
                onclick={() => choose(shown.slice(0, level.depth))}
              >
                <span class="label">{i18n.t('place.all')}</span>
                <span class="n">{countLabel(level.total)}</span>
                <span class="mark" aria-hidden="true">
                  {#if noneChosen(level)}<Icon name="check" size={18} />{/if}
                </span>
              </button>
            </li>
          {/if}
          {#each level.options as option (option.id)}
            <li>
              <button
                type="button"
                class="option"
                aria-pressed={option.chosen}
                onclick={() => choose([...shown.slice(0, level.depth), option.id])}
              >
                <span class="label">{i18n.pick(option.name)}</span>
                <span class="n">{countLabel(option.count)}</span>
                <span class="mark" aria-hidden="true">
                  {#if option.chosen}<Icon name="check" size={18} />{:else}<Icon name="chevron-right" size={18} />{/if}
                </span>
              </button>
            </li>
          {/each}
        </ul>
      </section>
    {/each}
  </div>
</TileExpanded>

<style>
  .hero {
    position: relative;
    display: flex;
    align-items: flex-end;
    height: 13rem;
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

  .head p {
    margin: 0;
  }

  .eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }

  .above {
    font-size: 0.875rem;
    font-weight: 600;
    opacity: 0.85;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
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

  .count {
    font-size: 0.875rem;
    font-weight: 500;
    opacity: 0.9;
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

  .n {
    flex: none;
    color: var(--ink-soft);
    font-size: 0.8125rem;
    font-weight: 500;
  }

  .mark {
    display: grid;
    place-items: center;
    flex: none;
    width: 20px;
    color: var(--ink-faint);
  }

  .option[aria-pressed='true'] {
    background: color-mix(in srgb, var(--brand) 10%, transparent);
  }

  .option[aria-pressed='true'] .mark {
    color: var(--brand);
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
