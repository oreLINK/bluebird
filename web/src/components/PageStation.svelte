<!--
  Station page (`/stations/<massif>/<station>/`, lib/routes.ts): one resort.
  Hero: a photo of the resort (its banner photos, drawn once per page load,
  lib/photos.ts; the mountain illustration when it has none) fading into
  the page, its short name large and centred, its flag(s) (zone country,
  then `countries` of a cross-border area) and one line with its massif
  (first, on the left) and its base and summit elevations as two arrows. Then its `solo` tiles (TileSolo.svelte, order in
  `station` of config/layout.yaml), each swiped through its own periods; a
  tap opens the expanded tile, drawn by App.svelte above the inert page.
  Once the resort's name has gone up under the logo, `onheading(false)`
  tells App, whose header then shows the massif, the name and the flags in
  a Liquid Glass island (AppHeader.svelte `station`).
-->
<script lang="ts">
  import { type SiteStation, massifs, stationFlags } from '../lib/config';
  import { formatNumber } from '../lib/format';
  import { i18n } from '../lib/i18n/i18n.svelte';
  import { tilePhoto } from '../lib/photos';
  import type { SoloTile } from '../lib/stationPage';
  import TileSkeleton from '../tiles/parts/TileSkeleton.svelte';
  import TileSolo from '../tiles/solo/TileSolo.svelte';
  import TileArt from '../tiles/parts/TileArt.svelte';
  import FlagCountry from './FlagCountry.svelte';
  import Icon from './Icon.svelte';
  import AppMessage from './AppMessage.svelte';

  let {
    station,
    solos,
    status,
    onretry,
    onopen,
    onheading,
  }: {
    station: SiteStation;
    solos: SoloTile[];
    status: 'loading' | 'ready' | 'empty' | 'error';
    onretry: () => void;
    onopen: (tile: number, panel: number, from: DOMRect) => void;
    /** Whether the resort's name is still in view, below the logo. */
    onheading?: (visible: boolean) => void;
  } = $props();

  let heading = $state<HTMLElement>();

  // The name is "gone" once it has passed under the logo (the header's height).
  $effect(() => {
    const el = heading;
    if (!el || !onheading || typeof IntersectionObserver === 'undefined') return;
    const probe = document.createElement('div');
    probe.style.cssText = 'position:absolute;visibility:hidden;height:var(--header-h)';
    document.body.append(probe);
    const top = probe.offsetHeight;
    probe.remove();
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        // Out of the band under the logo: gone if above its line, still to come if below
        // the screen (its top under that line). Comparing with 0 kept a name that had
        // just passed under the logo, still a few px from the top, for "still to come".
        if (entry) onheading(entry.isIntersecting || entry.boundingClientRect.top > top);
      },
      { rootMargin: `-${top}px 0px 0px 0px` },
    );
    observer.observe(el);
    return () => {
      observer.disconnect();
      onheading(true);
    };
  });

  const photo = $derived(tilePhoto('leader', station.massifId, station.id));
  const flags = $derived(stationFlags(station));
  const massif = $derived(massifs.find((m) => m.id === station.massifId));
  const metres = (value: number) => `${formatNumber(value, i18n.locale)} m`;
</script>

<header class="hero" class:art={!photo}>
  {#if photo}
    <img class="photo" src={photo.url} alt="" decoding="async" />
  {:else}
    <div class="photo"><TileArt scene="mountain" /></div>
  {/if}
  <div class="scrim" aria-hidden="true"></div>
  <div class="text">
    <p class="flags">
      {#each flags as country (country)}<FlagCountry {country} width={24} />{/each}
    </p>
    <h2 class="name" bind:this={heading}>{station.shortName}</h2>
    {#if massif || station.elevation}
      <ul class="facts" aria-label={i18n.t('station.facts')}>
        {#if massif}
          <li>
            <Icon name="mountain" size={15} />
            <span aria-hidden="true">{i18n.pick(massif.name)}</span>
            <span class="visually-hidden">{i18n.t('station.massif', { name: i18n.pick(massif.name) })}</span>
          </li>
        {/if}
        {#if station.elevation}
          <li>
            <Icon name="arrow-down" size={15} />
            <span aria-hidden="true">{metres(station.elevation.base)}</span>
            <span class="visually-hidden">{i18n.t('station.base', { elevation: metres(station.elevation.base) })}</span>
          </li>
          <li>
            <Icon name="arrow-up" size={15} />
            <span aria-hidden="true">{metres(station.elevation.summit)}</span>
            <span class="visually-hidden">{i18n.t('station.summit', { elevation: metres(station.elevation.summit) })}</span>
          </li>
        {/if}
      </ul>
    {/if}
  </div>
  {#if photo?.credit}
    <p class="credit">{i18n.t('station.photoCredit', { author: photo.credit.author })}{photo.credit.license ? ` · ${photo.credit.license}` : ''}</p>
  {/if}
</header>

<main class="container main" aria-label={i18n.t('station.forecast')}>
  {#if status === 'error'}
    <AppMessage message={i18n.t('status.error')}>
      {#snippet action()}
        <button type="button" class="retry" onclick={onretry}>
          <Icon name="refresh" size={18} />
          {i18n.t('status.retry')}
        </button>
      {/snippet}
    </AppMessage>
  {:else if status === 'empty'}
    <AppMessage icon="snowflake" message={i18n.t('status.noData')} />
  {:else if status === 'loading'}
    <p class="visually-hidden" role="status">{i18n.t('station.loading')}</p>
    <div class="solos">
      {#each solos as solo (solo.tile.id)}
        <TileSkeleton id={solo.tile.id} title={i18n.pick(solo.tile.title ?? solo.kpi.name)} variant="compact" />
      {/each}
    </div>
  {:else}
    <div class="solos">
      {#each solos as solo, index (solo.tile.id)}
        <TileSolo {solo} {station} onopen={(panel, from) => onopen(index, panel, from)} />
      {/each}
    </div>
  {/if}
</main>

<style>
  .hero {
    position: relative;
    display: grid;
    align-items: end;
    /* The header keeps no room here: the photo runs under the logo to the top. */
    min-height: calc(17.5rem + var(--header-h));
    padding-top: var(--header-h);
    margin-bottom: 4px;
    overflow: hidden;
    isolation: isolate;
  }

  .photo {
    position: absolute;
    inset: 0;
    z-index: -2;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }

  .photo :global(svg) {
    width: 100%;
    height: 100%;
  }

  /* A veil behind the logo at the top, a dark veil for the white text, then
     the photo fades into the page over its last 12 % (a short fade, on
     every screen). */
  .scrim {
    position: absolute;
    inset: 0;
    z-index: -1;
    background:
      linear-gradient(to bottom, var(--hero-top) 0%, transparent calc(var(--header-h) + 3rem)),
      linear-gradient(to bottom, transparent 88%, var(--bg) 100%),
      linear-gradient(to bottom, transparent 15%, var(--hero-scrim) 78%);
  }

  /* On a wide screen the photo starts beside the navigation rail: it melts
     into the page on its left the same way as at the bottom (the first
     12 % of its width), drawn above the other veils. */
  @media (min-width: 1024px) {
    .scrim {
      background:
        linear-gradient(to left, transparent 88%, var(--bg) 100%),
        linear-gradient(to bottom, var(--hero-top) 0%, transparent calc(var(--header-h) + 3rem)),
        linear-gradient(to bottom, transparent 88%, var(--bg) 100%),
        linear-gradient(to bottom, transparent 15%, var(--hero-scrim) 78%);
    }
  }

  .text {
    display: grid;
    justify-items: center;
    gap: 6px;
    padding: 0 var(--gutter) 40px;
    color: var(--hero-ink);
    text-align: center;
    text-shadow: 0 1px 12px var(--hero-shade);
  }

  .flags {
    display: flex;
    gap: 6px;
  }

  .name {
    max-width: 100%;
    margin: 0;
    font-family: var(--font-display);
    font-size: clamp(2.25rem, 11vw, 3.5rem);
    font-weight: var(--display-weight);
    letter-spacing: var(--display-tracking);
    line-height: 1.05;
    overflow-wrap: anywhere;
  }

  .facts {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 4px 16px;
    margin: 0;
    padding: 0;
    list-style: none;
    color: var(--hero-soft);
    font-size: 0.9375rem;
    font-weight: 600;
  }

  .facts li {
    display: inline-flex;
    align-items: center;
    gap: 3px;
  }

  .credit {
    position: absolute;
    right: var(--gutter);
    bottom: 8px;
    font-size: 0.6875rem;
    color: var(--ink-soft);
    text-shadow: none;
  }

  .main {
    padding-bottom: 20px;
  }

  .solos {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--tile-gap);
    align-items: start;
  }

  @media (min-width: 768px) {
    .solos {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (min-width: 1100px) {
    .solos {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }

  .retry {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    min-height: 2.75rem;
    padding: 0 18px;
    border: 0;
    border-radius: 999px;
    background: var(--brand);
    color: var(--on-brand);
    font-weight: 650;
    cursor: pointer;
  }
</style>
