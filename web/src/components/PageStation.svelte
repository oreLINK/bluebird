<!--
  Station page (`/stations/<massif>/<station>/`, lib/routes.ts): one resort,
  or one ski area (`/stations/<massif>/<area>/`, `areaPlace` of lib/config.ts:
  its tiles show the values deduced from its stations; `members`, its
  stations, are a row of TileStation cards between the hero and the tiles,
  scrolled sideways when they overflow).
  A station of a ski area (`/stations/<massif>/<area>/<station>/`) links to
  its area in the facts line, in place of the massif.
  Hero: a photo of the resort (its banner photos, drawn once per page load,
  lib/photos.ts; the mountain illustration when it has none) fading into
  the page, its short name large and centred, its flag(s) (its country,
  then `countries` of a cross-border area) and one line with its massif
  (first, on the left) and its base and summit elevations as two arrows.
  Under the photo, one row like the KPI view's: the date menu
  (PickerDay.svelte: it moves the capsule and every tile to that day), a
  divider, then the filter chips (ChipBar.svelte, `chips` of
  lib/stationFilter.ts: the categories, then their sub-categories, as on the
  KPI view; a tap calls `onfilter`, App keeps the path for the visit) that
  narrow the solo tiles below. Then the alerts (lib/alerts.ts), with no
  heading: the alert capsule (AlertCapsule.svelte: the raised families in front in
  turn with their name; a ski area takes the worst of its stations, the
  number of its stations concerned in the corner, as on the Spot page); a tap opens the alerts window (`onalerts`, drawn by App).
  Then its `solo` tiles (TileSolo.svelte, order in
  `station` of config/layout.yaml), each swiped through its own periods; a
  tap opens the expanded tile, drawn by App.svelte above the inert page.
  Once the resort's name has gone up under the logo, `onheading(false)`
  tells App, whose header then shows the massif, the name and the flags in
  a Liquid Glass island (AppHeader.svelte `station`).
-->
<script lang="ts">
  import FavoriteToggle from './FavoriteToggle.svelte';
  import { type SiteSkiArea, type SiteStation, massifs, placeRoute, stationFlags } from '../lib/config';
  import { formatNumber } from '../lib/format';
  import { i18n } from '../lib/i18n/i18n.svelte';
  import { tilePhoto } from '../lib/photos';
  import { router } from '../lib/router.svelte';
  import type { FamilyAlert } from '../lib/alerts';
  import { SPOT_DAYS, type SpotDay } from '../lib/spot';
  import { addDays } from '../lib/periods';
  import type { SoloTile } from '../lib/stationPage';
  import type { FilterChip } from '../lib/filterLevels';
  import ChipBar from './ChipBar.svelte';
  import AlertCapsule from '../tiles/alerts/AlertCapsule.svelte';
  import PickerDay from './PickerDay.svelte';
  import TileSkeleton from '../tiles/parts/TileSkeleton.svelte';
  import TileSolo from '../tiles/solo/TileSolo.svelte';
  import TileArt from '../tiles/parts/TileArt.svelte';
  import TileStation from '../tiles/station/TileStation.svelte';
  import FlagCountry from './FlagCountry.svelte';
  import Icon from './Icon.svelte';
  import AppMessage from './AppMessage.svelte';

  let {
    station,
    area,
    members = [],
    solos,
    chips = [],
    onfilter,
    status,
    alerts = [],
    day = 0,
    days = SPOT_DAYS,
    skiDay,
    ondaychange,
    onalerts,
    onretry,
    onopen,
    onheading,
  }: {
    station: SiteStation;
    /** The ski area of the resort shown, if any: a link in the facts line. */
    area?: SiteSkiArea;
    /** On a ski area's page, its stations (a row of cards above the tiles). */
    members?: SiteStation[];
    /** The solo tiles of the chosen filters. */
    solos: SoloTile[];
    /** The filter chips (lib/stationFilter.ts), after the date menu. */
    chips?: FilterChip[];
    /** A chip tapped. */
    onfilter?: (chip: FilterChip) => void;
    status: 'loading' | 'ready' | 'empty' | 'error';
    /** One per alert family, for the day shown (none while loading). */
    alerts?: FamilyAlert[];
    /** The day of the toggle, and the days that can be chosen. */
    day?: SpotDay;
    days?: readonly SpotDay[];
    /** Its ski day: every tile shows it. */
    skiDay?: string;
    ondaychange?: (day: SpotDay) => void;
    /** A round of the capsule tapped: the alerts window on that family, grown from it. */
    onalerts?: (familyId: string, from: DOMRect) => void;
    onretry: () => void;
    onopen: (tile: number, panel: number, from: DOMRect) => void;
    /** Whether the resort's name is still in view, below the logo. */
    onheading?: (visible: boolean) => void;
  } = $props();

  const uid = $props.id();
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
  const areaRoute = $derived(area ? placeRoute(area.massifId, area.id) : null);
  const metres = (value: number) => `${formatNumber(value, i18n.locale)} m`;
  const barOptions = $derived(chips.map((c) => ({ ...c, removable: c.pressed })));
</script>

{#snippet dayPill()}
  {#if ondaychange}
    <PickerDay
      value={day}
      refDay={skiDay ? addDays(skiDay, -day) : undefined}
      available={days}
      size="medium"
      onchange={ondaychange}
    />
    {#if barOptions.length > 0}<span class="divider" aria-hidden="true"></span>{/if}
  {/if}
{/snippet}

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
    <div class="name-row">
      <h2 class="name" bind:this={heading}>{station.shortName}</h2>
      <FavoriteToggle massifId={station.massifId} id={station.id} name={station.shortName ?? station.name ?? station.id} />
    </div>
    {#if massif || station.elevation}
      <ul class="facts" aria-label={i18n.t('station.facts')}>
        {#if massif && !area}
          <li>
            <Icon name="mountain" size={15} />
            <span aria-hidden="true">{i18n.pick(massif.name)}</span>
            <span class="visually-hidden">{i18n.t('station.massif', { name: i18n.pick(massif.name) })}</span>
          </li>
        {/if}
        {#if area && areaRoute}
          <li>
            <a class="area" href={router.href(areaRoute)} onclick={(event) => router.follow(event, areaRoute)}>
              <Icon name="piste" size={15} />
              <span aria-hidden="true">{area.shortName}</span>
              <span class="visually-hidden">{i18n.t('ranking.openArea', { area: area.shortName })}</span>
            </a>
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

{#if status === 'ready' && (ondaychange || barOptions.length > 0 || alerts.length > 0)}
  <div class="container alerts">
    {#if ondaychange || barOptions.length > 0}
      <ChipBar
        options={barOptions}
        onselect={(key) => {
          const chip = chips.find((c) => c.key === key);
          if (chip) onfilter?.(chip);
        }}
        resetScroll
        lead={dayPill}
        label={i18n.t('filters.label')}
      />
    {/if}
    {#if alerts.length > 0}
      <section class="capsule" aria-label={i18n.t('alerts.title')}>
        <AlertCapsule
          items={alerts.map((a) => ({ family: a.family, level: a.level, count: a.rows?.length }))}
          label={i18n.t('alerts.title')}
          onopen={(familyId, from) => onalerts?.(familyId, from)}
        />
      </section>
    {/if}
  </div>
{/if}

{#if members.length > 0}
  <nav class="members" aria-labelledby="{uid}-members">
    <h2 class="visually-hidden" id="{uid}-members">
      {i18n.t('ranking.areaStations', { area: station.shortName ?? station.id })}
    </h2>
    <ul class="members-row">
      {#each members as member (member.id)}
        <li><TileStation station={member} /></li>
      {/each}
    </ul>
  </nav>
{/if}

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
        <TileSolo {solo} {station} day={skiDay} onopen={(panel, from) => onopen(index, panel, from)} />
      {/each}
    </div>
  {/if}
</main>

<style>
  .alerts {
    display: grid;
    /* The capsule and the chip row never widen the column past the screen. */
    grid-template-columns: minmax(0, 1fr);
    gap: 10px;
    margin: 6px auto 14px;
  }

  .capsule {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
  }

  /* Between the date menu and the chips, as in the KPI view's floating row. */
  .divider {
    flex: none;
    align-self: stretch;
    width: 1px;
    margin: 8px 2px;
    background: var(--line);
  }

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

  /* The name and its favourite star (FavoriteToggle), the star kept beside the last word. */
  .name-row {
    --favorite-mark: var(--favorite-on-image);
    --favorite-shadow: drop-shadow(0 1px 6px rgba(3, 12, 30, 0.45));
    display: flex;
    align-items: center;
    gap: 2px;
    max-width: 100%;
  }

  .name {
    min-width: 0;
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

  .area {
    display: inline-flex;
    align-items: center;
    gap: 3px;
    color: inherit;
    text-decoration: underline;
    text-decoration-thickness: 1px;
    text-underline-offset: 3px;
  }

  /* The stations of a ski area: one row scrolled sideways, aligned with the
     tiles below (the page's gutter as padding and snap margin). */
  .members-row {
    display: flex;
    gap: 10px;
    margin: 0 auto;
    max-width: 1120px;
    padding: 2px var(--gutter) 16px;
    list-style: none;
    overflow-x: auto;
    overscroll-behavior-x: contain;
    scroll-snap-type: x mandatory;
    scroll-padding-inline: var(--gutter);
    scrollbar-width: none;
  }

  .members-row::-webkit-scrollbar {
    display: none;
  }

  .members-row > li {
    flex: none;
    scroll-snap-align: start;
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
