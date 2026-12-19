<script lang="ts">
  import AppFooter from './components/AppFooter.svelte';
  import AppHeader from './components/AppHeader.svelte';
  import PickerLanguage from './components/PickerLanguage.svelte';
  import PickerTheme from './components/PickerTheme.svelte';
  import PickerPlace from './components/PickerPlace.svelte';
  import AppSeason from './components/AppSeason.svelte';
  import Icon from './components/Icon.svelte';
  import PageInfo from './components/PageInfo.svelte';
  import AppMessage from './components/AppMessage.svelte';
  import PageStation from './components/PageStation.svelte';
  import PickerStation from './components/PickerStation.svelte';
  import TileSoloExpanded from './tiles/solo/TileSoloExpanded.svelte';
  import TileRankingExpanded from './tiles/ranking/TileRankingExpanded.svelte';
  import { soloTiles } from './lib/stationPage';
  import {
    filters,
    layout,
    massifs,
    pages,
    rewindPayload,
    rewinds,
    siteSkiAreas,
    siteStations,
    stationTiles,
    stationWebcams,
    tilesForMassif,
  } from './lib/config';
  import { geoState, readGeoPath } from './lib/geoLevels';
  import { type MassifDaily, type ServiceStatus, loadMassif, loadStatus } from './lib/data';
  import { i18n } from './lib/i18n/i18n.svelte';
  import { readPref, writePref } from './lib/prefs';
  import { router, sheets } from './lib/router.svelte';
  import { HOME } from './lib/routes';
  import { arrive, leave, motion } from './lib/transitions';
  import { flip } from 'svelte/animate';
  import { filterState, nextPath, readFilterPath, writeFilterPath } from './lib/filterLevels';
  import { viewFor } from './lib/kpiView';
  import { liveWebcam } from './lib/webcams';
  import { boundaryDelay, isLiveTile, nextBoundary, tileTitle } from './lib/periods';
  import { type RankingPanel, skeletonVariant, tileComponent, tileRows } from './tiles/registry';
  import TileFallback from './tiles/parts/TileFallback.svelte';
  import TileSkeleton from './tiles/parts/TileSkeleton.svelte';

  type Status = 'loading' | 'ready' | 'empty' | 'error';

  /** Chosen place, level by level (lib/geoLevels.ts): massif, zone, linked area; all remembered. */
  const storedGeo = readGeoPath(readPref('geo'), readPref('massif'));
  const initialGeo = storedGeo.length ? storedGeo : massifs[0] ? [massifs[0].id] : [];
  let geoPath = $state<string[]>(initialGeo);
  /** The massif kept on the page while no massif chip is chosen. */
  let lastMassif = $state(initialGeo[0] ?? massifs[0]?.id ?? '');
  const place = $derived(geoState(geoPath, massifs, siteStations, siteSkiAreas, lastMassif));
  const massifId = $derived(place.massifId);
  /** Chosen filter chips, level by level (lib/filterLevels.ts); remembered up to level 4. */
  let filterPath = $state<string[]>(readFilterPath(readPref('filter')));
  let languageOpen = $state(false);
  let themeOpen = $state(false);
  /** The place view (PickerPlace.svelte), grown from the place line's box, if open. */
  let placeZoom = $state<DOMRect | null>(null);
  let searchOpen = $state(false);
  /** The expanded solo tile of the station page (TileSoloExpanded.svelte), if open. */
  let zoom = $state<{ tile: number; panel: number; from: DOMRect } | null>(null);
  /** The expanded ranking tile (TileRankingExpanded.svelte), if open: its tile id. */
  let rankZoom = $state<{ id: string; panel: number; from: DOMRect } | null>(null);
  let status = $state<Status>('loading');
  let payload = $state<MassifDaily | null>(null);
  let serviceStatus = $state<ServiceStatus | null>(null);
  let attempt = $state(0);
  /** The visitor's clock: periods disappear when they end, without a reload. */
  let now = $state(Date.now());
  /**
   * Clock of the home ranking (lib/homeFeed.ts): moved on new data, at the end
   * of a period and when the tab comes back, not every minute, so the home
   * page never reshuffles under the visitor's eyes.
   */
  let rankAt = $state(Date.now());

  const resolvedTiles = $derived(tilesForMassif(massifId));
  /** A full-window page is open (`/<page id>/` in the address): the page behind is inert. */
  const sheetOpen = $derived(pages.some((p) => p.id === sheets.current));
  /** Chips of the filter bar and tiles of the page for the chosen filters (home: lib/homeFeed.ts). */
  const filtered = $derived(
    filterState(filterPath, filters, resolvedTiles, payload, now, {
      config: layout.home,
      only: place.stationIds,
      rankAt,
    }),
  );
  const visibleTiles = $derived(filtered.tiles);
  /** The Rewind of the chosen filter: its tiles do not depend on the live forecasts. */
  const activeRewind = $derived(filtered.rewind);
  const showsLive = $derived(visibleTiles.some(isLiveTile));
  /**
   * One tile per configured tile chosen by the filters (or the home feed),
   * each swiping through the periods of its KPI not over yet, opening on the
   * period the filters chose (lib/periods.ts `stackTiles`), with the view of
   * each period narrowed to the chosen place; `panels` is empty while the
   * data load.
   */
  const decks = $derived(
    filtered.decks.map((deck) => {
      const panels: RankingPanel[] = [];
      for (const p of deck.panels) {
        const view = viewFor(deck.kpis[0], massifId, payload, rewinds, rewindPayload, p.slot, place.stationIds);
        if (view) panels.push({ ...p, view, webcam: liveWebcam(deck.tile, view, now, stationWebcams) });
      }
      const key = deck.panels[deck.start]?.key;
      const start = Math.max(0, panels.findIndex((p) => p.key === key));
      return { ...deck, panels, start };
    }),
  );
  /** The chosen place, level by level, for the expanded ranking tile. */
  const placeNames = $derived.by(() => {
    const chosen = place.chips.filter((c) => c.pressed).sort((a, b) => a.level - b.level);
    if (chosen.length > 0) return chosen.map((c) => c.name);
    return massif ? [massif.name] : [];
  });
  const massif = $derived(massifs.find((m) => m.id === massifId));
  /** What the "Service status" page needs (config/pages.yaml `service_*` blocks). */
  const serviceContext = $derived({
    status: serviceStatus,
    massifId,
    timezone: payload?.timezone ?? massif?.timezone ?? 'Europe/Paris',
    now,
  });

  $effect(() => {
    const id = dataMassif;
    void attempt; // re-run on retry
    let cancelled = false;
    status = 'loading';
    payload = null;
    loadMassif(id)
      .then((result) => {
        if (cancelled) return;
        payload = result;
        rankAt = Date.now();
        status = result ? 'ready' : 'empty';
      })
      .catch((error: unknown) => {
        if (cancelled) return;
        console.error(error);
        status = 'error';
      });
    return () => {
      cancelled = true;
    };
  });

  $effect(() => {
    void attempt; // re-run on retry
    let cancelled = false;
    loadStatus()
      .then((result) => {
        if (!cancelled) serviceStatus = result;
      })
      .catch((error: unknown) => {
        console.error(error); // the footer says the status is unavailable
        if (!cancelled) serviceStatus = null;
      });
    return () => {
      cancelled = true;
    };
  });

  // Tick the clock when the next visible period ends, every minute, and when
  // the tab comes back to the foreground.
  $effect(() => {
    const tick = () => (now = Date.now());
    const rerank = () => (now = rankAt = Date.now());
    const delay = boundaryDelay(nextBoundary(payload, now), now);
    const timeout = delay === null ? undefined : setTimeout(rerank, delay);
    const interval = setInterval(tick, 60_000);
    const onVisible = () => {
      if (!document.hidden) rerank();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      clearTimeout(timeout);
      clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisible);
    };
  });

  $effect(() => {
    document.documentElement.lang = i18n.locale;
  });

  /** The station or page the address names, if the configuration knows it. */
  const routeStation = $derived.by(() => {
    const view = router.view;
    return view.kind === 'station'
      ? siteStations.find((s) => s.id === view.station && s.massifId === view.massif)
      : undefined;
  });
  const routePage = $derived.by(() => {
    const route = router.route;
    return route.kind === 'page' ? pages.find((p) => p.id === route.page) : undefined;
  });

  /** The station page: the massif of its resort is the one loaded. */
  const onStation = $derived(router.view.kind === 'station' && !!routeStation);
  const dataMassif = $derived(routeStation?.massifId ?? massifId);
  const stationTileList = stationTiles();
  const solos = $derived(routeStation ? soloTiles(stationTileList, payload, routeStation.id, now) : []);
  const zoomed = $derived(zoom ? solos[zoom.tile] : undefined);
  const rankZoomed = $derived(rankZoom ? decks.find((d) => d.id === rankZoom?.id && d.panels.length > 0) : undefined);

  // Another view: the expanded tile closes.
  $effect(() => {
    void router.view;
    zoom = null;
    rankZoom = null;
  });

  // An address naming a station or a page the site does not have: the home page.
  $effect(() => {
    if (router.view.kind === 'station' && !routeStation) router.replace(HOME);
    else if (router.route.kind === 'page' && !routePage) router.replace(router.view);
  });

  // The tab title follows the address (the prerendered pages start with the same one).
  $effect(() => {
    const name = routePage ? i18n.pick(routePage.title) : routeStation?.shortName;
    document.title = name ? `${name} · Bluebird` : 'Bluebird';
  });

  function choosePlace(path: string[]) {
    geoPath = path;
    if (geoPath[0]) lastMassif = geoPath[0];
    writePref('geo', geoPath.join('/'));
  }

  function selectFilter(key: string) {
    const chip = filtered.chips.find((c) => c.key === key);
    if (!chip) return;
    filterPath = nextPath(filtered.path, chip);
    writePref('filter', writeFilterPath(filterPath));
  }

</script>

<div class="page" inert={languageOpen || themeOpen || !!placeZoom || searchOpen || sheetOpen || !!zoomed || !!rankZoomed}>
  <AppHeader
    places={place.chips}
    filters={filtered.chips}
    onselectfilter={selectFilter}
    {placeNames}
    placeOpen={!!placeZoom}
    onplace={(from) => (placeZoom = from)}
    {languageOpen}
    onlanguage={() => (languageOpen = true)}
    {themeOpen}
    ontheme={() => (themeOpen = true)}
    {searchOpen}
    onsearch={() => (searchOpen = true)}
    bars={!onStation}
  />

  {#if onStation && routeStation}
    <PageStation
      station={routeStation}
      {solos}
      {status}
      onretry={() => attempt++}
      onopen={(tile, panel, from) => (zoom = { tile, panel, from })}
    />
  {:else}
  <main class="container main">
    {#if activeRewind}
      <AppSeason rewind={activeRewind} />
    {/if}

    {#if showsLive && status === 'empty'}
      <AppMessage icon="snowflake" message={i18n.t('status.noData')} />
    {:else if showsLive && status === 'error'}
      <AppMessage message={i18n.t('status.error')}>
        {#snippet action()}
          <button type="button" class="retry" onclick={() => attempt++}>
            <Icon name="refresh" size={18} />
            {i18n.t('status.retry')}
          </button>
        {/snippet}
      </AppMessage>
    {:else if visibleTiles.length === 0}
      <AppMessage icon="info" message={i18n.t('filter.empty')} />
    {:else if showsLive && status === 'loading'}
      <p class="visually-hidden" role="status">{i18n.t('status.loading')}</p>
      <div class="tiles">
        {#each visibleTiles as { tile, kpis } (tile.id)}
          <div class="slot" class:tall={tileRows(tile.format) === 2}>
            <TileSkeleton
              id={tile.id}
              title={i18n.pick(tileTitle(tile, kpis))}
              variant={skeletonVariant(tile.format)}
            />
          </div>
        {/each}
      </div>
    {:else if decks.length === 0}
      <AppMessage icon="info" message={i18n.t('tiles.allOver')} />
    {:else}
      <div class="tiles">
        {#each decks as deck, index (deck.id)}
          {@const { tile, kpis, panels, start } = deck}
          {@const TileComponent = tileComponent(tile.format)}
          <div
            class="slot"
            class:tall={tileRows(tile.format) === 2}
            animate:flip={{ duration: motion(260) }}
            in:arrive={{ delay: Math.min(index, 8) * 45 }}
            out:leave
          >
            {#if panels.length === 0}
              <TileSkeleton
                id={tile.id}
                title={i18n.pick(tile.title ?? kpis[0]?.name)}
                variant={skeletonVariant(tile.format)}
              />
            {:else if TileComponent}
              <TileComponent
                {tile}
                {kpis}
                {panels}
                {start}
                onopen={(panel, from) => (rankZoom = { id: tile.id, panel, from })}
              />
            {:else if import.meta.env.DEV}
              <TileFallback id={tile.id} title={i18n.pick(tile.title ?? kpis[0]?.name)} icon={tile.icon}>
                <p>{i18n.t('tile.unsupported', { type: tile.format })}</p>
              </TileFallback>
            {/if}
          </div>
        {/each}
      </div>
    {/if}
  </main>
  {/if}

  <AppFooter status={serviceStatus} massifId={dataMassif} {now} />
</div>

<PickerLanguage open={languageOpen} onclose={() => (languageOpen = false)} />
<PickerTheme open={themeOpen} onclose={() => (themeOpen = false)} />
<PickerStation open={searchOpen} onclose={() => (searchOpen = false)} stations={siteStations} />

{#if placeZoom}
  <PickerPlace
    from={placeZoom}
    path={place.path}
    {massifId}
    names={placeNames}
    onchoose={choosePlace}
    onclose={() => (placeZoom = null)}
  />
{/if}

{#if zoom && zoomed && routeStation}
  <TileSoloExpanded
    solo={zoomed}
    start={zoom.panel}
    from={zoom.from}
    station={routeStation}
    onclose={() => (zoom = null)}
  />
{/if}

{#if rankZoom && rankZoomed}
  <TileRankingExpanded
    tile={rankZoomed.tile}
    kpis={rankZoomed.kpis}
    panels={rankZoomed.panels}
    start={Math.min(rankZoom.panel, rankZoomed.panels.length - 1)}
    from={rankZoom.from}
    place={placeNames}
    onclose={() => (rankZoom = null)}
  />
{/if}

{#each pages as page (page.id)}
  <PageInfo {page} service={serviceContext} />
{/each}

<style>
  .main {
    padding-top: 14px;
    padding-bottom: 20px;
  }


  .tiles {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--tile-gap);
    align-items: start;
  }

  .slot {
    min-width: 0;
    transform-origin: 50% 40%;
  }

  @media (min-width: 768px) {
    .tiles {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }

    /* A banner tile spans two rows: two compact tiles stack beside it (tileRows). */
    .slot.tall {
      grid-row: span 2;
    }
  }

  @media (min-width: 1100px) {
    .tiles {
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
