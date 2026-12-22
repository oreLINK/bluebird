<!--
  The favourites (`/favorites/`, a sub-view of the Menu tab, reached from its
  section "Favoris"; the header's back button leads to Menu): the favourite
  resorts and ski areas in the order they were added (lib/favorites.svelte.ts),
  each with its massif. A row is a link to the place's page; the gold star
  beside it removes the favourite (a toggle: tapped again, it comes back).
  The rows are the favourites as the page opened, so a removed one stays
  until the next visit, its star empty. None: "Aucun favori" and how to add
  one.
-->
<script lang="ts">
  import { massifs, placeRoute, siteSkiAreas, siteStations } from '../lib/config';
  import { parseFavoriteKey } from '../lib/favorites';
  import { favorites } from '../lib/favorites.svelte';
  import { i18n } from '../lib/i18n/i18n.svelte';
  import { router } from '../lib/router.svelte';
  import Icon from './Icon.svelte';

  /** The favourites as the page opened (not reactive: a removed one keeps its row). */
  const listed = favorites.keys.flatMap((key) => {
    const place = parseFavoriteKey(key);
    if (!place) return [];
    const massif = massifs.find((m) => m.id === place.massifId);
    const station = siteStations.find((s) => s.massifId === place.massifId && s.id === place.id);
    const area = siteSkiAreas.find((a) => a.massifId === place.massifId && a.id === place.id);
    const name = area?.shortName ?? station?.shortName ?? station?.name;
    if (!massif || !name) return [];
    return [{ key, ...place, name, massif, area: !!area, route: placeRoute(place.massifId, place.id) }];
  });
</script>

<main class="container view favorites-view">
  <h1 class="view-title">{i18n.t('favorites.title')}</h1>

  {#if listed.length === 0}
    <div class="empty">
      <span class="empty-star" aria-hidden="true"><Icon name="star" size={28} /></span>
      <p class="empty-title">{i18n.t('favorites.empty')}</p>
      <p class="empty-hint">{i18n.t('favorites.emptyHint')}</p>
    </div>
  {:else}
    <p class="view-lead">{i18n.t('favorites.intro')}</p>
    <ul class="view-list">
      {#each listed as place (place.key)}
        {@const on = favorites.has(place.massifId, place.id)}
        <li class="row">
          <a class="view-row" href={router.href(place.route)} onclick={(event) => router.follow(event, place.route)}>
            <span class="who">
              <span class="name">{place.name}</span>
              <span class="massif">
                {place.area ? i18n.t('favorites.area', { massif: i18n.pick(place.massif.name) }) : i18n.pick(place.massif.name)}
              </span>
            </span>
            <Icon name="chevron-right" size={18} class="row-chevron" />
          </a>
          <button
            type="button"
            class="star"
            class:on
            aria-pressed={on}
            aria-label={i18n.t(on ? 'favorites.remove' : 'favorites.add', { name: place.name })}
            onclick={() => favorites.toggle(place.massifId, place.id)}
          >
            <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z" />
            </svg>
          </button>
        </li>
      {/each}
    </ul>
  {/if}
</main>

<style>
  .favorites-view {
    max-width: 620px;
  }

  /* The link takes the row, the star sits at its left edge, outside the link. */
  .row {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    align-items: center;
  }

  .row .view-row {
    grid-column: 2;
    grid-row: 1;
    padding-left: 4px;
  }

  .star {
    grid-column: 1;
    grid-row: 1;
    display: grid;
    place-items: center;
    width: 48px;
    height: 48px;
    margin-left: 6px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: none;
    color: var(--ink-faint);
    cursor: pointer;
  }

  .star svg {
    fill: none;
    stroke: currentColor;
    stroke-width: 1.8;
    stroke-linejoin: round;
  }

  .star.on svg {
    fill: var(--favorite);
    stroke: var(--favorite);
  }

  .star:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: -2px;
  }

  .who {
    display: grid;
    flex: 1;
    gap: 2px;
    min-width: 0;
  }

  .name {
    overflow: hidden;
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .massif {
    color: var(--ink-soft);
    font-size: 0.8125rem;
  }

  .view-row :global(.row-chevron) {
    flex: none;
    color: var(--ink-faint);
  }

  .empty {
    display: grid;
    justify-items: center;
    gap: 8px;
    padding: 40px 24px;
    border: 1px solid var(--glass-edge);
    border-radius: var(--radius-l);
    background: color-mix(in srgb, var(--surface) 55%, transparent);
    text-align: center;
  }

  .empty-star {
    display: grid;
    place-items: center;
    width: 56px;
    height: 56px;
    border-radius: 50%;
    background: color-mix(in srgb, var(--favorite) 16%, transparent);
    color: var(--favorite);
  }

  .empty-title {
    margin: 4px 0 0;
    font-size: 1.125rem;
    font-weight: 700;
  }

  .empty-hint {
    max-width: 32ch;
    margin: 0;
    color: var(--ink-soft);
    line-height: 1.45;
  }
</style>
