<!--
  The header, melted into the page (design "Nuit étoilée", Liquid Glass):
    - the logo, centred and large, a link to the home page; fixed at the top.
      While the page scrolls down (`compact`, lib/compactHeader.ts, the same
      state as the bottom bar) it shrinks into a small glass island, and grows
      back as soon as the page scrolls up. Under it, once the page has moved
      (`scrolled`), the page fades into the background colour (`.edge`): no
      bar, no line.
    - on the KPI view, a row of floating Liquid Glass pills, fixed under the
      logo (it follows the island up when the page scrolls down): the chosen
      place (pin, deepest level of lib/geoLevels.ts, chevron; a tap opens the
      place view, PickerPlace.svelte, grown out of it), then the filter chips
      (ChipBar.svelte; a chosen chip fills, with a ×, and hides the others,
      then its next levels follow in the same row). The page starts below it.
  Only transforms and opacity move (smooth on phones); all still with reduced
  motion, opaque with reduced transparency. The other views (stations, a
  station, search, menu) only keep the logo (`bars` false). On a station page
  (`overPhoto`) the header takes no room: the hero photo runs up to the top
  of the screen under the logo, which turns white over it until the page
  scrolls (then the page fades into the background under it, as elsewhere);
  once the resort's name has gone up under the logo (`stationShown`), the
  massif (its ski area for a station of one), the resort's name and its flags float under the logo in a Liquid
  Glass island, like the logo's, which follows the logo up when the page
  scrolls down (`.identity`, decorative: the page keeps its own heading).
  A view reached from another one (a station page, `onback`) has a round
  Liquid Glass back button on the left of the logo, level with it, which
  shrinks a little with the island.
-->
<script lang="ts">
  import { type SiteStation, massifs, skiAreaOf, stationFlags } from '../lib/config';
  import { i18n } from '../lib/i18n/i18n.svelte';
  import type { FilterChip } from '../lib/filterLevels';
  import type { Localized } from '../lib/generated/massifs';
  import { router } from '../lib/router.svelte';
  import { HOME } from '../lib/routes';
  import AppLogo from './AppLogo.svelte';
  import ChipBar from './ChipBar.svelte';
  import FlagCountry from './FlagCountry.svelte';
  import Icon from './Icon.svelte';

  let {
    filters,
    onselectfilter,
    placeNames,
    placeOpen,
    onplace,
    bars = true,
    compact = false,
    scrolled = false,
    overPhoto = false,
    station = null,
    stationShown = false,
    onback,
  }: {
    filters: FilterChip[];
    /** Called with the chip `key`. */
    onselectfilter: (key: string) => void;
    /** The place shown, level by level ("Pyrénées", "Hautes-Pyrénées"). */
    placeNames: Localized[];
    placeOpen: boolean;
    /** Opens the place view, grown from the place pill's box. */
    onplace: (from: DOMRect) => void;
    /** Show the place and the filters (the KPI view only). */
    bars?: boolean;
    /** The page scrolls down: the logo shrinks into its island. */
    compact?: boolean;
    /** The page is no longer at its top: it fades under the logo. */
    scrolled?: boolean;
    /** The page starts with a photo under the logo (station page): no room kept. */
    overPhoto?: boolean;
    /** The resort of a station page, for its island. */
    station?: SiteStation | null;
    /** Its name has gone up under the logo: show the island. */
    stationShown?: boolean;
    /** Shows the back button (a station page); called on a tap. */
    onback?: () => void;
  } = $props();

  const stationMassif = $derived(station ? massifs.find((m) => m.id === station.massifId) : undefined);
  const stationArea = $derived(station ? skiAreaOf(station.massifId, station.skiArea) : undefined);
  const flags = $derived(station ? stationFlags(station) : []);

  const placeText = $derived(placeNames.map((n) => i18n.pick(n)));
  const placeLabel = $derived(i18n.t('place.open', { place: placeText.join(', ') }));
  const chips = $derived(filters.map((c) => ({ ...c, removable: c.pressed })));

  const openPlace = (event: MouseEvent) =>
    onplace((event.currentTarget as HTMLElement).getBoundingClientRect());
</script>

{#snippet placePill()}
  <button
    type="button"
    class="place-pill"
    aria-haspopup="dialog"
    aria-expanded={placeOpen}
    aria-label={placeLabel}
    onclick={openPlace}
  >
    <Icon name="pin" size={16} class="pin" />
    <span class="place-pill-text">{placeText.at(-1)}</span>
    <Icon name="chevron" size={14} class="open" />
  </button>
  <span class="divider" aria-hidden="true"></span>
{/snippet}

<header
  class="header"
  class:compact
  class:scrolled
  class:floating={bars}
  class:over-photo={overPhoto}
  class:identity-shown={stationShown}
>
  <div class="edge" aria-hidden="true"></div>

  <div class="top">
    {#if onback}
      <button type="button" class="back glass-round" aria-label={i18n.t('header.back')} onclick={onback}>
        <Icon name="chevron-left" size={22} />
      </button>
    {/if}
    <div class="lockup">
      <span class="island" aria-hidden="true"></span>
      <!-- The KPI view's heading; the other views have a title of their own. -->
      <svelte:element this={bars ? 'h1' : 'div'} class="brand">
        <a
          class="home"
          href={router.href(HOME)}
          aria-label={i18n.t('header.home')}
          onclick={(event) => router.follow(event, HOME)}><AppLogo scale={1.12} /></a
        >
      </svelte:element>
    </div>
  </div>

  {#if bars}
    <div class="float">
      <div class="container">
        <ChipBar options={chips} onselect={onselectfilter} resetScroll floating lead={placePill} label={i18n.t('filters.label')} />
      </div>
    </div>
  {/if}

  {#if station}
    <!-- The resort, once its name has scrolled away: massif (or ski area) › name, flags. -->
    <div class="identity" aria-hidden="true">
      <span class="identity-pill">
        {#if stationArea}
          <span class="identity-massif">{stationArea.shortName}</span>
          <Icon name="chevron-right" size={13} class="identity-sep" />
        {:else if stationMassif}
          <span class="identity-massif">{i18n.pick(stationMassif.name)}</span>
          <Icon name="chevron-right" size={13} class="identity-sep" />
        {/if}
        <span class="identity-name">{station.shortName}</span>
        {#each flags as country (country)}<FlagCountry {country} width={18} />{/each}
      </span>
    </div>
  {/if}

  <div class="spacer" aria-hidden="true"></div>

</header>

<style>
  .header {
    position: relative;
    z-index: 10;
  }

  .spacer {
    height: var(--header-h);
  }

  /* A station page: its photo starts at the top of the screen, under the logo. */
  .over-photo .spacer {
    height: 0;
  }

  /* The logo on the photo: white, with a soft shadow (no text-shadow on gradient text). */
  .over-photo .brand {
    transition: filter 0.3s ease;
  }

  .over-photo:not(.scrolled) .brand {
    --logo-a: var(--hero-logo-a);
    --logo-b: var(--hero-logo-b);
    --logo-frame: var(--hero-logo-frame);
    filter: drop-shadow(0 1px 10px var(--hero-shade));
  }

  /* The KPI view starts under the floating row. */
  .floating .spacer {
    height: calc(var(--header-float-top) + 2.25rem + 4px);
  }

  /* The page fades into the background under the logo once it has moved. */
  .edge {
    position: fixed;
    z-index: 28;
    top: 0;
    left: var(--content-left, 0px);
    right: 0;
    height: calc(var(--header-h) + 20px);
    background: linear-gradient(
      to bottom,
      var(--bg) 0%,
      var(--bg) 45%,
      color-mix(in srgb, var(--bg) 85%, transparent) 70%,
      color-mix(in srgb, var(--bg) 0%, transparent) 100%
    );
    opacity: 0;
    transform-origin: 50% 0;
    pointer-events: none;
    transition:
      opacity 0.3s ease,
      transform 0.55s var(--ease-out-soft);
  }

  .scrolled .edge {
    opacity: 1;
  }

  .compact .edge {
    transform: scaleY(0.74);
  }

  .floating .edge {
    transform: scaleY(1.9);
  }

  .compact.floating .edge {
    transform: scaleY(1.6);
  }

  /* The resort's island under the logo: the fade reaches below it. */
  .identity-shown .edge {
    transform: scaleY(1.9);
  }

  .identity-shown.compact .edge {
    transform: scaleY(1.6);
  }

  /* The logo: centred, fixed at the top, shrinking into its island. */
  .top {
    position: fixed;
    z-index: 30;
    top: 0;
    left: var(--content-left, 0px);
    right: 0;
    display: flex;
    justify-content: center;
    padding-top: calc(env(safe-area-inset-top) + 12px);
    pointer-events: none;
  }

  .lockup {
    position: relative;
    display: flex;
    pointer-events: auto;
    transform-origin: 50% 0;
    transition: transform 0.55s var(--ease-spring);
  }

  .compact .lockup {
    transform: translateY(4px) scale(0.6);
  }

  /* The back button: a round Liquid Glass button on the left, level with
     the logo (whose mark is about 44 px tall); a little smaller and higher
     with the island. */
  .back {
    position: absolute;
    top: calc(env(safe-area-inset-top) + 14px);
    left: 16px;
    pointer-events: auto;
    transform-origin: 0 50%;
    transition: transform 0.55s var(--ease-spring);
  }

  .back:active {
    transform: scale(0.92);
  }

  .compact .back {
    transform: translateY(-8px) scale(0.82);
  }


  /* Lengths below are scaled by 0.6 once shown: about 8 × 15 px of room, a 1 px rim. */
  .island {
    position: absolute;
    inset: -14px -26px;
    border-radius: 999px;
    border: 1.6px solid var(--glass-edge);
    background: var(--nav-glass);
    -webkit-backdrop-filter: blur(22px) saturate(170%);
    backdrop-filter: blur(22px) saturate(170%);
    box-shadow:
      inset 0 1.6px 0 var(--glass-hi),
      var(--nav-shadow);
    opacity: 0;
    transform: scale(0.86);
    transition:
      opacity 0.22s ease,
      transform 0.55s var(--ease-spring);
  }

  .compact .island {
    opacity: 1;
    transform: none;
  }

  .brand {
    position: relative;
    display: flex;
    margin: 0;
    min-width: 0;
    font-size: inherit;
  }

  .home {
    display: flex;
    min-width: 0;
    border-radius: 14px;
    color: inherit;
    text-decoration: none;
  }

  .home:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: 4px;
  }

  /* The floating row: the place pill, then the chips, under the logo. */
  .float {
    position: fixed;
    z-index: 29;
    top: var(--header-float-top);
    left: var(--content-left, 0px);
    right: 0;
    transition: transform 0.55s var(--ease-spring);
  }

  .compact .float {
    transform: translateY(-12px);
  }

  /* The resort's island, under the logo (a station page). */
  .identity {
    position: fixed;
    z-index: 29;
    top: var(--header-float-top);
    left: var(--content-left, 0px);
    right: 0;
    display: flex;
    justify-content: center;
    padding: 0 16px;
    pointer-events: none;
    opacity: 0;
    transform: translateY(-6px) scale(0.86);
    transition:
      opacity 0.22s ease,
      transform 0.55s var(--ease-spring);
  }

  .identity-shown .identity {
    opacity: 1;
    transform: none;
  }

  .identity-shown.compact .identity {
    transform: translateY(-12px);
  }

  .identity-pill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    max-width: 100%;
    min-height: 2.25rem;
    padding: 0 14px;
    border: 1px solid var(--glass-edge);
    border-radius: 999px;
    background: var(--nav-glass);
    -webkit-backdrop-filter: blur(22px) saturate(170%);
    backdrop-filter: blur(22px) saturate(170%);
    box-shadow:
      inset 0 1px 0 var(--glass-hi),
      var(--float-shadow);
    color: var(--ink);
    font-size: 0.875rem;
    white-space: nowrap;
  }

  .identity-massif {
    flex: 0 100 auto;
    min-width: 0;
    overflow: hidden;
    color: var(--ink-soft);
    font-weight: 600;
    text-overflow: ellipsis;
  }

  .identity-pill :global(.identity-sep) {
    flex: none;
    color: var(--ink-faint);
  }

  .identity-name {
    flex: 0 1 auto;
    min-width: 0;
    overflow: hidden;
    font-weight: 700;
    text-overflow: ellipsis;
  }

  .identity-pill :global(svg:not(.identity-sep)),
  .identity-pill :global(.flag) {
    flex: none;
  }

  .place-pill {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 6px;
    min-height: 2.25rem;
    max-width: 14rem;
    padding: 0 12px 0 10px;
    border: 1px solid var(--glass-edge);
    border-radius: 999px;
    background: var(--nav-glass);
    -webkit-backdrop-filter: blur(22px) saturate(170%);
    backdrop-filter: blur(22px) saturate(170%);
    box-shadow:
      inset 0 1px 0 var(--glass-hi),
      var(--float-shadow);
    color: var(--ink);
    font: inherit;
    font-size: 0.875rem;
    font-weight: 700;
    white-space: nowrap;
    cursor: pointer;
  }

  .place-pill-text {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .place-pill :global(.pin) {
    flex: none;
    color: var(--prob-high);
  }

  .place-pill :global(.open) {
    flex: none;
    color: var(--ink-faint);
  }

  .place-pill:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: 2px;
  }

  .divider {
    flex: none;
    align-self: stretch;
    width: 1px;
    margin: 8px 2px;
    background: var(--line);
  }

  @media (prefers-reduced-transparency: reduce) {
    .island,
    .identity-pill,
    .place-pill {
      background: var(--surface);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .back,
    .edge,
    .lockup,
    .island,
    .float,
    .identity {
      transition: opacity 0.15s ease;
    }
  }
</style>
