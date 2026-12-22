<!--
  The list of all resorts (`/stations/`, a sub-view of the Menu tab, reached
  from its first section "Toutes les stations"; the header's back button
  leads to Menu): every resort, to
  stroll through and discover others. One section per massif, folded by default
  and unfolded by its heading (the unfolded ones are remembered on the
  device, preference `stations`), then its resorts in configuration order, each a
  link to its station page with its flags on the right (FlagCountry). A ski
  area (domaine) takes the place of its first station: a link to its page,
  its stations listed under it. Searching is the Search view's job (AppNav).
-->
<script lang="ts">
  import { slide } from 'svelte/transition';
  import {
    type SiteSkiArea,
    type SiteStation,
    massifs,
    placeRoute,
    siteSkiAreas,
    siteStations,
    stationFlags,
  } from '../lib/config';
  import { i18n } from '../lib/i18n/i18n.svelte';
  import { readPref, writePref } from '../lib/prefs';
  import { router } from '../lib/router.svelte';
  import { motion } from '../lib/transitions';
  import { favorites } from '../lib/favorites.svelte';
  import BadgeFavorite from '../tiles/parts/BadgeFavorite.svelte';
  import FlagCountry from './FlagCountry.svelte';
  import Icon from './Icon.svelte';

  const uid = $props.id();

  /**
   * Massifs unfolded by the visitor; every massif starts folded. Preference
   * `stations`: `open:` then the ids joined with commas (a value without the
   * prefix is the former list of folded massifs, ignored).
   */
  const OPEN = 'open:';
  const stored = readPref('stations') ?? '';
  let opened = $state<string[]>(stored.startsWith(OPEN) ? stored.slice(OPEN.length).split(',').filter(Boolean) : []);

  /** A row of the list: a resort, or a ski area with its resorts. */
  type Entry = { id: string; station: SiteStation } | { id: string; area: SiteSkiArea; stations: SiteStation[] };

  /** Each massif with its resorts in configuration order, a ski area at the place of its first one. */
  const sections = massifs
    .map((massif) => {
      const stations = siteStations.filter((s) => s.massifId === massif.id);
      const entries: Entry[] = [];
      for (const station of stations) {
        const area = siteSkiAreas.find((a) => a.massifId === massif.id && a.id === station.skiArea);
        if (!area) entries.push({ id: station.id, station });
        else if (!entries.some((e) => e.id === area.id)) {
          entries.push({ id: area.id, area, stations: stations.filter((s) => s.skiArea === area.id) });
        }
      }
      return { massif, count: stations.length, entries };
    })
    .filter((s) => s.count > 0);

  function toggle(id: string) {
    opened = opened.includes(id) ? opened.filter((m) => m !== id) : [...opened, id];
    writePref('stations', OPEN + opened.join(','));
  }

  const routeOf = (massifId: string, id: string) => placeRoute(massifId, id);
</script>

{#snippet row(station: SiteStation)}
  {@const route = routeOf(station.massifId, station.id)}
  <a class="view-row" href={router.href(route)} onclick={(event) => router.follow(event, route)}>
    <span class="name">{station.shortName ?? station.name ?? station.id}</span>
    {#if favorites.has(station.massifId, station.id)}<BadgeFavorite size={15} />{/if}
    <span class="flags">
      {#each stationFlags(station) as country (country)}
        <FlagCountry {country} width={21} />
      {/each}
    </span>
    <Icon name="chevron-right" size={18} class="row-chevron" />
  </a>
{/snippet}

<main class="container view">
  <h1 class="view-title">{i18n.t('stations.title')}</h1>
  <p class="view-lead">{i18n.t('stations.intro')}</p>

  {#each sections as { massif, count, entries } (massif.id)}
    {@const open = opened.includes(massif.id)}
    <section class="massif" aria-labelledby="{uid}-{massif.id}">
      <h2 class="massif-heading">
        <button
          type="button"
          id="{uid}-{massif.id}"
          class="massif-toggle"
          aria-expanded={open}
          aria-controls="{uid}-{massif.id}-list"
          onclick={() => toggle(massif.id)}
        >
          <Icon name="mountain" size={22} />
          <span class="massif-name">{i18n.pick(massif.name)}</span>
          <span class="massif-count">{i18n.t('stations.count', { count })}</span>
          <Icon name="chevron" size={18} class={open ? 'chevron open' : 'chevron'} />
        </button>
      </h2>
      {#if open}
        <ul class="view-list places" id="{uid}-{massif.id}-list" transition:slide={{ duration: motion(260) }}>
          {#each entries as entry (entry.id)}
            <li>
              {#if 'area' in entry}
                {@const route = routeOf(massif.id, entry.area.id)}
                <a class="view-row area" href={router.href(route)} onclick={(event) => router.follow(event, route)}>
                  <span class="name-block">
                    <span class="name"
                      >{entry.area.shortName}{#if favorites.has(massif.id, entry.area.id)}
                        <BadgeFavorite size={15} />{/if}</span
                    >
                    <span class="sub">{i18n.t('stations.area', { count: entry.stations.length })}</span>
                  </span>
                  <Icon name="chevron-right" size={18} class="row-chevron" />
                </a>
                <ul class="view-list members">
                  {#each entry.stations as station (station.id)}
                    <li>{@render row(station)}</li>
                  {/each}
                </ul>
              {:else}
                {@render row(entry.station)}
              {/if}
            </li>
          {/each}
        </ul>
      {/if}
    </section>
  {/each}
</main>

<style>
  .massif {
    border-radius: var(--radius-l);
    background: color-mix(in srgb, var(--surface) 55%, transparent);
    border: 1px solid var(--glass-edge);
    box-shadow: inset 0 1px 0 var(--glass-hi);
  }

  .massif-heading {
    margin: 0;
  }

  .massif-toggle {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-height: 64px;
    padding: 0 18px;
    border: 0;
    border-radius: var(--radius-l);
    background: none;
    color: var(--ink);
    font: inherit;
    text-align: left;
    cursor: pointer;
  }

  .massif-toggle :global(svg) {
    flex: none;
    color: var(--prob-high);
  }

  .massif-toggle :global(.chevron) {
    color: var(--ink-faint);
    transition: transform 0.3s ease;
  }

  .massif-toggle :global(.chevron.open) {
    transform: rotate(180deg);
  }

  .massif-toggle:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: 2px;
  }

  .massif-name {
    flex: 1;
    min-width: 0;
    font-family: var(--font-display);
    font-size: 1.25rem;
    font-weight: var(--display-weight);
    letter-spacing: var(--display-tracking);
  }

  .massif-count {
    color: var(--ink-soft);
    font-size: 0.875rem;
    white-space: nowrap;
  }

  /* One card of rows; two columns or more on a wide screen. */
  .places {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 300px), 1fr));
    align-items: start;
    column-gap: 16px;
    margin: 2px 12px 16px;
  }

  /* The resorts of a ski area, under it. */
  .members {
    margin: 0 0 8px 18px;
    padding-left: 4px;
    border: 0;
    border-left: 2px solid var(--line);
    border-radius: 0;
    background: none;
    box-shadow: none;
  }

  .members :global(.view-row) {
    min-height: 44px;
  }

  .name-block {
    display: grid;
    min-width: 0;
  }

  .sub {
    color: var(--ink-soft);
    font-size: 0.8125rem;
  }

  .name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .flags {
    display: inline-flex;
    flex: none;
    gap: 4px;
  }

  .view-row :global(.row-chevron) {
    flex: none;
    margin-left: auto;
    color: var(--ink-faint);
  }

  @media (prefers-reduced-motion: reduce) {
    .massif-toggle :global(.chevron) {
      transition: none;
    }
  }
</style>
