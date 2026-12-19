<!--
  The Stations view (`/stations/`, tab Stations of AppNav): every resort, to
  stroll through and discover others. One section per massif, folded and
  unfolded by its heading (the folded ones are remembered on the device,
  preference `stations`), then one group per zone (département, foreign
  region) in config/massifs.yaml order, each resort a link to its station
  page with its flags on the right (FlagCountry). Searching is the Search
  view's job (AppNav).
-->
<script lang="ts">
  import { slide } from 'svelte/transition';
  import { type SiteStation, massifs, siteStations, stationFlags } from '../lib/config';
  import { i18n } from '../lib/i18n/i18n.svelte';
  import { readPref, writePref } from '../lib/prefs';
  import { router } from '../lib/router.svelte';
  import { motion } from '../lib/transitions';
  import FlagCountry from './FlagCountry.svelte';
  import Icon from './Icon.svelte';

  const uid = $props.id();

  /** Massifs folded by the visitor (preference `stations`: ids joined with commas). */
  let folded = $state<string[]>((readPref('stations') ?? '').split(',').filter(Boolean));

  /** Each massif with its zones in configuration order; stations without a zone last. */
  const sections = massifs
    .map((massif) => {
      const stations = siteStations.filter((s) => s.massifId === massif.id);
      const zones = (massif.zones ?? []).map((zone) => ({
        id: zone.id,
        name: zone.name,
        stations: stations.filter((s) => s.zone === zone.id),
      }));
      const loose = stations.filter((s) => !zones.some((z) => z.id === s.zone));
      if (loose.length) zones.push({ id: '', name: massif.name, stations: loose });
      return { massif, count: stations.length, zones: zones.filter((z) => z.stations.length > 0) };
    })
    .filter((s) => s.count > 0);

  function toggle(id: string) {
    folded = folded.includes(id) ? folded.filter((m) => m !== id) : [...folded, id];
    writePref('stations', folded.join(','));
  }

  const routeOf = (s: SiteStation) => ({ kind: 'station', massif: s.massifId, station: s.id }) as const;
</script>

<main class="container view">
  <h1 class="view-title">{i18n.t('stations.title')}</h1>
  <p class="view-lead">{i18n.t('stations.intro')}</p>

  {#each sections as { massif, count, zones } (massif.id)}
    {@const open = !folded.includes(massif.id)}
    <section class="massif" aria-labelledby="{uid}-{massif.id}">
      <h2 class="massif-heading">
        <button
          type="button"
          id="{uid}-{massif.id}"
          class="massif-toggle"
          aria-expanded={open}
          aria-controls="{uid}-{massif.id}-zones"
          onclick={() => toggle(massif.id)}
        >
          <Icon name="mountain" size={22} />
          <span class="massif-name">{i18n.pick(massif.name)}</span>
          <span class="massif-count">{i18n.t('stations.count', { count })}</span>
          <Icon name="chevron" size={18} class={open ? 'chevron open' : 'chevron'} />
        </button>
      </h2>
      {#if open}
        <div class="zones" id="{uid}-{massif.id}-zones" transition:slide={{ duration: motion(260) }}>
          {#each zones as zone (zone.id)}
            <div class="zone">
              <h3 class="view-heading">{i18n.pick(zone.name)}</h3>
              <ul class="view-list">
                {#each zone.stations as station (station.id)}
                  <li>
                    <a
                      class="view-row"
                      href={router.href(routeOf(station))}
                      onclick={(event) => router.follow(event, routeOf(station))}
                    >
                      <span class="name">{station.shortName ?? station.name ?? station.id}</span>
                      <span class="flags">
                        {#each stationFlags(station) as country (country)}
                          <FlagCountry {country} width={21} />
                        {/each}
                      </span>
                      <Icon name="chevron-right" size={18} class="row-chevron" />
                    </a>
                  </li>
                {/each}
              </ul>
            </div>
          {/each}
        </div>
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

  .zones {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 260px), 1fr));
    gap: 18px 16px;
    padding: 2px 12px 16px;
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
