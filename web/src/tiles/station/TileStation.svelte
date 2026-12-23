<!--
  A station card (format of its own, TILES.md "Station cards"): one resort of
  a ski area, in the row at the top of the area's page (PageStation.svelte
  `members`), thin and short (`--tile-station-w` × `--tile-station-h`). Its
  photo behind everything (lib/photos.ts, the mountain illustration when it
  has none) under a side shade (`--spot-shade-side`), its short name and its
  flag(s) on the left. The whole card is a link to the resort's page.
-->
<script lang="ts">
  import Icon from '../../components/Icon.svelte';
  import FlagCountry from '../../components/FlagCountry.svelte';
  import { type SiteStation, massifs, placeRoute, stationFlags } from '../../lib/config';
  import { i18n } from '../../lib/i18n/i18n.svelte';
  import { tilePhoto } from '../../lib/photos';
  import { router } from '../../lib/router.svelte';
  import TileMedia from '../parts/TileMedia.svelte';
  import TileMarquee from '../parts/TileMarquee.svelte';

  let { station }: { station: SiteStation } = $props();

  const route = $derived(placeRoute(station.massifId, station.id));
  const photo = $derived(tilePhoto('leader', station.massifId, station.id));
  const skyline = $derived(massifs.find((m) => m.id === station.massifId)?.skyline ?? []);
  const name = $derived(station.shortName ?? station.name ?? station.id);
</script>

<a
  class="station"
  href={router.href(route)}
  onclick={(event) => router.follow(event, route)}
  aria-label={i18n.t('ranking.openStation', { station: name })}
>
  <div class="media" aria-hidden="true">
    <TileMedia scene="mountain" {skyline} {photo} />
    <div class="shade"></div>
  </div>
  <div class="body" aria-hidden="true">
    <span class="name"><TileMarquee text={name} /></span>
    <span class="flags">
      {#each stationFlags(station) as country (country)}<FlagCountry {country} width={18} />{/each}
    </span>
    <Icon name="chevron-right" size={16} class="chevron" />
  </div>
</a>

<style>
  .station {
    position: relative;
    display: block;
    width: var(--tile-station-w);
    height: var(--tile-station-h);
    overflow: hidden;
    border: 1px solid var(--glass-edge);
    border-radius: var(--radius-m);
    background: var(--surface-2);
    color: var(--on-image);
    text-decoration: none;
    box-shadow: var(--shadow);
    -webkit-tap-highlight-color: transparent;
    transition: transform 0.35s var(--ease-spring);
  }

  .station:active {
    transform: scale(0.97);
  }

  .station:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: 3px;
  }

  .media,
  .shade {
    position: absolute;
    inset: 0;
  }

  .shade {
    background: var(--spot-shade-side);
  }

  .body {
    position: relative;
    display: flex;
    align-items: flex-end;
    gap: 6px;
    height: 100%;
    padding: 10px 10px 10px 12px;
    text-shadow: var(--image-text-shadow);
  }

  .name {
    min-width: 0;
    overflow: hidden;
    font-size: 0.9375rem;
    font-weight: 700;
    line-height: 1.3;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .flags {
    display: inline-flex;
    flex: none;
    gap: 3px;
    margin-bottom: 3px;
  }

  .body :global(.chevron) {
    flex: none;
    margin: 0 0 2px auto;
    opacity: 0.85;
  }

  @media (prefers-reduced-motion: reduce) {
    .station {
      transition: none;
    }
  }
</style>
