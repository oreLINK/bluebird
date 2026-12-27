<script lang="ts">
  import AppHeader from './components/AppHeader.svelte';
  import AppNav from './components/AppNav.svelte';
  import PageMenu from './components/PageMenu.svelte';
  import PageSearch from './components/PageSearch.svelte';
  import PageStations from './components/PageStations.svelte';
  import PageFavorites from './components/PageFavorites.svelte';
  import AppSeason from './components/AppSeason.svelte';
  import Icon from './components/Icon.svelte';
  import PageInfo from './components/PageInfo.svelte';
  import AppMessage from './components/AppMessage.svelte';
  import PageStation from './components/PageStation.svelte';
  import PageSpot from './components/PageSpot.svelte';
  import TileSoloExpanded from './tiles/solo/TileSoloExpanded.svelte';
  import TileRankingExpanded from './tiles/ranking/TileRankingExpanded.svelte';
  import AlertsExpanded from './tiles/alerts/AlertsExpanded.svelte';
  import { type FamilyAlerts, stationAlerts } from './lib/alerts';
  import { dayChoice } from './lib/dayChoice.svelte';
  import { soloTiles } from './lib/stationPage';
  import { stationFilterState } from './lib/stationFilter';
  import {
    areaPlace,
    docs,
    firstVisitDoc,
    kpis as allKpis,
    filters,
    layout,
    massifs,
    pages,
    placeRoute,
    rewindPayload,
    rewinds,
    siteStations,
    skiAreaOf,
    skiAreaStations,
    stationTiles,
    stationWebcams,
    tilesForMassif,
  } from './lib/config';
  import { readGeoMassif } from './lib/geoLevels';
  import { favorites } from './lib/favorites.svelte';
  import { type MassifDaily, type ServiceStatus, loadMassif, loadStatus } from './lib/data';
  import { i18n } from './lib/i18n/i18n.svelte';
  import { readLastView, readStartPage, startView, writeLastView } from './lib/lastView';
  import { type LatLon, SPOT_DAYS, type SpotDay, nearestMassif, readSpotOrigin, skiDayOf } from './lib/spot';
  import { readPref, writePref } from './lib/prefs';
  import { INTRO_DONE, docPageIndex, offersIntro } from './lib/docs';
  import PageDoc from './docs/PageDoc.svelte';
  import DocPrompt from './docs/DocPrompt.svelte';
  import { router, sheets } from './lib/router.svelte';
  import { HOME, type NavTab, TAB_ROUTES, pathOf, sameRoute, tabOf } from './lib/routes';
  import { COUNT_PREF, countAllowed, goatCounter, viewCounter } from './lib/analytics';
  import { SCROLL_OPTIONS, type ScrollState, nextScrollState } from './lib/compactHeader';
  import type { SearchTarget } from './lib/search';
  import { theme } from './lib/theme.svelte';
  import { arrive, leave, motion } from './lib/transitions';
  import { flip } from 'svelte/animate';
  import { filterState, nextPath, readFilterPath, writeFilterPath } from './lib/filterLevels';
  import { groupSkiAreas, viewFor } from './lib/kpiView';
  import { liveWebcam } from './lib/webcams';
  import { boundaryDelay, isLiveTile, nextBoundary, payloadSlots, referenceDay, tileTitle } from './lib/periods';
  import { type RankingPanel, skeletonVariant, tileComponent, tileRows } from './tiles/registry';
  import TileFallback from './tiles/parts/TileFallback.svelte';
  import TileSkeleton from './tiles/parts/TileSkeleton.svelte';

  type Status = 'loading' | 'ready' | 'empty' | 'error';

  /** The massif of the KPI view (lib/geoLevels.ts: the place stops at the massif), remembered. */
  let massifId = $state(readGeoMassif(readPref('geo'), readPref('massif'), massifs));
  /** Chosen filter chips, level by level (lib/filterLevels.ts); remembered up to level 4. */
  let filterPath = $state<string[]>(readFilterPath(readPref('filter')));
  /**
   * The site opened at its home address in a fresh entry: the start page
   * chosen in the Menu (lib/lastView.ts: the Spot page by default, the KPI
   * view or the last view seen), the place and filters being remembered apart.
   */
  const restored = startView(
    router.view,
    history.state == null,
    readLastView(readPref('view')),
    readStartPage(readPref('start')),
  );
  /** The tab of the last view that has one: a station page keeps it (lib/routes.ts `tabOf`). */
  let lastTab = $state<NavTab>(restored?.tab ?? 'spot');
  if (restored) router.go(restored.route);
  /** The search field has the keyboard: the bottom bar steps aside. */
  let typing = $state(false);
  /** The side rail shows its icons only (wide screens). */
  let railNarrow = $state(false);
  /**
   * Where a search result leads, once its view is on screen: a KPI's tile
   * (found among the tiles of its filter) or an element by id (a setting).
   */
  let spotlight = $state<{ kpi: string } | { id: string } | { solo: string } | null>(null);
  /** The expanded solo tile of the station page (TileSoloExpanded.svelte), if open. */
  let zoom = $state<{ tile: number; panel: number; from: DOMRect } | null>(null);
  /** The expanded ranking tile (TileRankingExpanded.svelte), if open: its tile id. */
  let rankZoom = $state<{ id: string; panel: number; from: DOMRect } | null>(null);
  /**
   * The alerts window (AlertsExpanded.svelte), if open: on the Spot page the
   * families over the resorts within reach (as the page computed them), on a
   * station page the station's (computed here, they follow the day).
   */
  let alertZoom = $state<
    | { kind: 'spot'; focus: string; from: DOMRect; summary: FamilyAlerts[]; day: SpotDay; skiDay: string; scope: string }
    | { kind: 'station'; focus: string; from: DOMRect }
    | null
  >(null);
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

  /**
   * The starting point of the Spot page (lib/spot.ts): a city of
   * config/layout.yaml `spot.origins` or `here`, the device's position,
   * asked on demand and kept in memory only (never stored nor sent).
   */
  const spotConfig = layout.spot;
  const storedOrigin = spotConfig ? readSpotOrigin(readPref('spot'), spotConfig) : '';
  let spotOrigin = $state(storedOrigin);
  let herePosition = $state<LatLon | null>(null);
  let locating = $state(false);
  let locateError = $state(false);
  const spotCity = $derived(spotConfig?.origins.find((o) => o.id === spotOrigin) ?? spotConfig?.origins[0]);
  /** Where the drives start: the position once known, else the city (the first one while locating). */
  const spotFrom = $derived<LatLon | null>(
    spotOrigin === 'here' && herePosition ? herePosition : spotCity ? { lat: spotCity.lat, lon: spotCity.lon } : null,
  );
  const spotPlace = $derived(
    spotOrigin === 'here' ? i18n.t('spot.here') : spotCity ? i18n.pick(spotCity.name) : '',
  );
  /** The Spot page reads the massif of the resort nearest the starting point. */
  const spotMassif = $derived((spotFrom && nearestMassif(siteStations, spotFrom)) || massifId);

  function locate() {
    if (!('geolocation' in navigator)) {
      locateError = true;
      return;
    }
    locating = true;
    locateError = false;
    navigator.geolocation.getCurrentPosition(
      (position) => {
        herePosition = { lat: position.coords.latitude, lon: position.coords.longitude };
        spotOrigin = 'here';
        writePref('spot', 'here');
        locating = false;
      },
      () => {
        locating = false;
        locateError = true;
        // Back to a city: the message says to choose one.
        if (spotOrigin === 'here' && spotConfig) {
          spotOrigin = spotConfig.origins[0].id;
          writePref('spot', spotOrigin);
        }
      },
      { maximumAge: 10 * 60_000, timeout: 15_000 },
    );
  }

  function chooseOrigin(id: string) {
    if (id === 'here') {
      locate();
      return;
    }
    spotOrigin = id;
    locateError = false;
    writePref('spot', id);
  }

  // "Autour de moi" was the last choice: the position is asked again (the
  // browser remembers the permission), never read from storage.
  if (storedOrigin === 'here') locate();

  const resolvedTiles = $derived(tilesForMassif(massifId));
  /** A full-window page is open (`/<page id>/` in the address): the page behind is inert. */
  const sheetOpen = $derived(pages.some((p) => p.id === sheets.current));
  /** A doc is open (`/<doc id>/`): full window, over the bars too. */
  const docOpen = $derived(docs.some((d) => d.id === sheets.current));
  /** The page a doc opens on (a search result names one), else its first. */
  let docStart = $state(0);
  /** The answer to the first-visit prompt (pref `intro`). */
  let introAnswer = $state(readPref('intro'));
  /** The prompt waits a moment after the first paint, so the page shows first. */
  let introReady = $state(false);
  $effect(() => {
    const timer = setTimeout(() => (introReady = true), 1200);
    return () => clearTimeout(timer);
  });
  const showIntro = $derived(introReady && offersIntro(introAnswer, router.route, firstVisitDoc));

  function answerIntro(yes: boolean) {
    introAnswer = INTRO_DONE;
    writePref('intro', INTRO_DONE);
    if (yes && firstVisitDoc) {
      docStart = 0;
      router.openPage(firstVisitDoc.id);
    }
  }
  /** Chips of the filter bar and tiles of the page for the chosen filters (home: lib/homeFeed.ts). */
  const filtered = $derived(
    filterState(
      filterPath,
      filters,
      resolvedTiles,
      payload,
      now,
      { config: layout.home, rankAt },
      undefined,
      dayChoice.value,
    ),
  );
  /** The date menu of the KPI view: offset 0 and the days with a period not over. */
  const kpiDayRef = $derived(payload ? referenceDay(payload, now) : undefined);
  const kpiDays = $derived.by(() => {
    if (!payload) return undefined;
    const days = new Set(payloadSlots(payload, now).map((s) => s.skiDay));
    return SPOT_DAYS.filter((d) => days.has(skiDayOf(payload!, d, now)));
  });
  const visibleTiles = $derived(filtered.tiles);
  /** The Rewind of the chosen filter: its tiles do not depend on the live forecasts. */
  const activeRewind = $derived(filtered.rewind);
  const showsLive = $derived(visibleTiles.some(isLiveTile));
  /**
   * One tile per configured tile chosen by the filters (or the home feed),
   * each swiping through the periods of its KPI not over yet, opening on the
   * period the filters chose (lib/periods.ts `stackTiles`), with the view of
   * each period narrowed to the chosen place and each ski area one row;
   * `panels` is empty while the
   * data load.
   */
  const decks = $derived(
    filtered.decks.map((deck) => {
      const panels: RankingPanel[] = [];
      for (const p of deck.panels) {
        const found = viewFor(deck.kpis[0], massifId, payload, rewinds, rewindPayload, p.slot);
        // A ski area is one row, its stations folded under it (lib/kpiView.ts).
        const view = found?.kind === 'live' ? groupSkiAreas(found) : found;
        if (view) panels.push({ ...p, view, webcam: liveWebcam(deck.tile, view, now, stationWebcams) });
      }
      const key = deck.panels[deck.start]?.key;
      const start = Math.max(0, panels.findIndex((p) => p.key === key));
      return { ...deck, panels, start };
    }),
  );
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

  /**
   * The place the address names, if the configuration knows it: a station,
   * or a ski area read as one place (`areaPlace`, its page is the station
   * page's with its stations listed). `stations/<massif>/<id>/` may name
   * either (lib/routes.ts cannot tell them apart).
   */
  const routeArea = $derived.by(() => {
    const view = router.view;
    if (view.kind === 'area') return skiAreaOf(view.massif, view.area);
    return view.kind === 'station' && !view.area ? skiAreaOf(view.massif, view.station) : undefined;
  });
  const routeStation = $derived.by(() => {
    const view = router.view;
    if (routeArea) return areaPlace(routeArea);
    return view.kind === 'station'
      ? siteStations.find((s) => s.id === view.station && s.massifId === view.massif)
      : undefined;
  });
  /** The stations of the ski area shown, or the ski area of the station shown. */
  const routeMembers = $derived(routeArea ? skiAreaStations(routeArea) : []);
  const routeStationArea = $derived(
    !routeArea && routeStation ? skiAreaOf(routeStation.massifId, routeStation.skiArea) : undefined,
  );
  const routePage = $derived.by(() => {
    const route = router.route;
    return route.kind === 'page' ? (pages.find((p) => p.id === route.page) ?? docs.find((d) => d.id === route.page)) : undefined;
  });

  /** The station page: the massif of its resort is the one loaded. */
  const onStation = $derived((router.view.kind === 'station' || router.view.kind === 'area') && !!routeStation);
  /**
   * The payloads of the other massifs of the favourites, for the Spot page's
   * row of favourites (lib/favorites.svelte.ts): loaded once each while the
   * Spot page is shown, never required (a failure leaves their cards out).
   */
  let favoritePayloads = $state<Record<string, MassifDaily>>({});
  $effect(() => {
    if (router.view.kind !== 'home') return;
    const wanted = new Set(favorites.keys.map((key) => key.split('/')[0] ?? '').filter(Boolean));
    for (const id of wanted) {
      if (id === spotMassif || id in favoritePayloads) continue;
      loadMassif(id)
        .then((result) => {
          if (result) favoritePayloads = { ...favoritePayloads, [id]: result };
        })
        .catch((error: unknown) => console.error(error));
    }
  });

  const dataMassif = $derived(routeStation?.massifId ?? (router.view.kind === 'home' ? spotMassif : massifId));
  const stationTileList = stationTiles();
  const solos = $derived(routeStation ? soloTiles(stationTileList, payload, routeStation.id, now) : []);
  /** The filter chips of the station pages: kept for the visit, from one resort to the next, never stored. */
  let stationPath = $state<string[]>([]);
  const stationView = $derived(stationFilterState(stationPath, filters, solos));
  const zoomed = $derived(zoom ? stationView.solos[zoom.tile] : undefined);
  /** The days a station page can show (its tiles have panels on them), and the day shown. */
  const stationDays = $derived<SpotDay[]>(
    payload
      ? SPOT_DAYS.filter((d) => {
          const day = skiDayOf(payload!, d, now);
          return solos.some((s) => s.panels.some((p) => p.slot.skiDay === day));
        })
      : [...SPOT_DAYS],
  );
  const stationDay = $derived<SpotDay>(
    stationDays.includes(dayChoice.value) ? dayChoice.value : (stationDays[0] ?? 0),
  );
  const stationSkiDay = $derived(payload ? skiDayOf(payload, stationDay, now) : undefined);
  /** The alerts of the station page: the resort, or the worst station of a ski area. */
  const routeAlerts = $derived(
    payload && routeStation && stationSkiDay && layout.alerts
      ? stationAlerts(
          layout.alerts.families,
          allKpis,
          payload,
          stationSkiDay,
          now,
          routeMembers.length ? routeMembers.map((m) => m.id) : [routeStation.id],
        )
      : [],
  );
  const shortNameOf = (id: string) => siteStations.find((s) => s.id === id)?.shortName ?? id;
  const rankZoomed = $derived(rankZoom ? decks.find((d) => d.id === rankZoom?.id && d.panels.length > 0) : undefined);

  // Another view: the expanded tile closes.
  $effect(() => {
    void router.view;
    zoom = null;
    rankZoom = null;
    alertZoom = null;
  });

  // An address naming a station or a page the site does not have: the home page.
  $effect(() => {
    const view = router.view;
    if ((view.kind === 'station' || view.kind === 'area') && !routeStation) router.replace(HOME);
    else if (routeStation && !sameRoute(placeRoute(routeStation.massifId, routeStation.id), view)) {
      // One address per place: a station of a ski area under its area, an area by its own path.
      router.replace(placeRoute(routeStation.massifId, routeStation.id));
    } else if (router.route.kind === 'page' && !routePage) router.replace(router.view);
  });

  const view = $derived(router.view.kind);
  const tab = $derived(tabOf(router.view, lastTab));

  $effect(() => {
    if (view !== 'station' && view !== 'area') lastTab = tab;
  });

  // Audience measurement: every address shown, once settled, unless refused
  // on the Privacy page (lib/analytics.ts).
  const audience = viewCounter(goatCounter, () => document.title, undefined, () =>
    countAllowed(readPref(COUNT_PREF)),
  );
  $effect(() => {
    audience.view(pathOf(router.route, '/'));
  });

  // The last view seen, for the next visit (not the search nor a page sheet).
  $effect(() => {
    const value = writeLastView(router.view, tab);
    if (value) writePref('view', value);
  });

  /**
   * The page scrolls down: the header's logo shrinks into its island and the
   * bottom bar to its current tab, both together (lib/compactHeader.ts);
   * `scrolled`: the page has left its top (it fades under the logo).
   */
  let compact = $state(false);
  let scrolled = $state(false);
  /** A station page whose name has gone up under the logo: the header shows it in an island. */
  let stationHeading = $state(true);
  let scrollState: ScrollState = { collapsed: false, anchor: 0 };

  $effect(() => {
    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const y = window.scrollY;
        scrollState = nextScrollState(scrollState, y, SCROLL_OPTIONS);
        compact = scrollState.collapsed;
        scrolled = y > 4;
      });
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      cancelAnimationFrame(frame);
    };
  });

  // Another view opens at its top: the header and the bar open too.
  $effect(() => {
    void router.view;
    compact = false;
    scrollState = { collapsed: false, anchor: 0 };
  });

  /** One key per view: a new one enters with a short fade (`.view-enter`). */
  const viewKey = $derived(routeStation ? `station/${routeStation.massifId}/${routeStation.id}` : router.view.kind);

  // The tab title follows the address (the prerendered pages start with the same one).
  $effect(() => {
    const views: Partial<Record<string, string>> = {
      kpi: i18n.t('nav.kpi'),
      stations: i18n.t('stations.title'),
      favorites: i18n.t('favorites.title'),
      search: i18n.t('search.title'),
      menu: i18n.t('menu.title'),
    };
    const name = routePage ? i18n.pick(routePage.title) : (routeStation?.shortName ?? views[view]);
    document.title = name ? `${name} · Bluebird` : 'Bluebird';
  });

  function choosePlace(id: string) {
    massifId = id;
    writePref('geo', id);
  }

  /** A search result: its view, then its element (spotlighted once on screen). */
  function choose(target: SearchTarget) {
    switch (target.kind) {
      case 'station':
        lastTab = 'menu';
        router.go(placeRoute(target.massif, target.station));
        break;
      case 'kpi':
        filterPath = [target.filter];
        writePref('filter', writeFilterPath(filterPath));
        spotlight = { kpi: target.kpi };
        router.go(TAB_ROUTES.kpi);
        break;
      case 'page': {
        const doc = docs.find((d) => d.id === target.page);
        if (doc) {
          docStart = docPageIndex(doc, target.section);
          router.openPage(target.page);
          break;
        }
        router.openPage(target.page);
        if (target.section) {
          const id = `${target.page}-${target.section}`;
          // After the sheet has risen (AppSheet).
          setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: 'start', behavior: smooth() }), 420);
        }
        break;
      }
      case 'theme':
        theme.set(target.theme);
        spotlight = { id: 'menu-theme' };
        router.go(TAB_ROUTES.menu);
        break;
      case 'locale':
        i18n.setLocale(target.locale);
        spotlight = { id: 'menu-language' };
        router.go(TAB_ROUTES.menu);
        break;
    }
  }

  const smooth = (): ScrollBehavior =>
    window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';

  // Spotlight the element a search result led to, once its view shows it.
  $effect(() => {
    const target = spotlight;
    if (!target) return;
    let id: string | undefined;
    if ('id' in target) {
      if (view !== 'menu') return;
      id = target.id;
    } else if ('solo' in target) {
      // A family of the alerts: its tile on the station page.
      if (!onStation || status === 'loading') return;
      // A tile hidden by the station page's filter: show every tile first.
      if (!stationView.solos.some((s) => s.kpi.id === target.solo) && stationPath.length > 0) {
        stationPath = [];
        return;
      }
      id = solos.find((s) => s.kpi.id === target.solo)?.tile.id;
    } else {
      if (view !== 'kpi' || (showsLive && status === 'loading')) return;
      id = decks.find((d) => d.panels.length > 0 && d.kpis.some((k) => k.id === target.kpi))?.id;
    }
    const timer = setTimeout(() => {
      spotlight = null;
      const element = id ? document.getElementById(id) : null;
      if (!element) return;
      element.scrollIntoView({ block: 'center', behavior: smooth() });
      element.classList.remove('spotlight');
      void element.offsetWidth; // restart the animation
      element.classList.add('spotlight');
      setTimeout(() => element.classList.remove('spotlight'), 2600);
    }, 120);
    return () => clearTimeout(timer);
  });

  /** ⌘K / Ctrl K: the search, from anywhere. */
  function onkeydown(event: KeyboardEvent) {
    if (event.key.toLowerCase() === 'k' && (event.metaKey || event.ctrlKey) && !event.altKey) {
      event.preventDefault();
      router.go(TAB_ROUTES.search);
    }
  }

  /** The KPI of an alert family. */
  const familyKpiId = (familyId: string) => layout.alerts?.families.find((f) => f.id === familyId)?.kpi;

  /** A resort of the Spot alerts window: its page, on the family's tile. */
  function goToAlert(stationId: string, familyId: string) {
    const station = siteStations.find((s) => s.id === stationId);
    const kpi = familyKpiId(familyId);
    alertZoom = null;
    if (!station) return;
    if (kpi) spotlight = { solo: kpi };
    router.go(placeRoute(station.massifId, station.id));
  }

  function selectFilter(key: string) {
    const chip = filtered.chips.find((c) => c.key === key);
    if (!chip) return;
    filterPath = nextPath(filtered.path, chip);
    writePref('filter', writeFilterPath(filterPath));
  }

</script>

<svelte:window {onkeydown} />

<div
  class="page"
  class:narrow={railNarrow}
  inert={sheetOpen || docOpen || !!zoomed || !!rankZoomed || !!alertZoom}
>
  <AppHeader
    filters={filtered.chips}
    onselectfilter={selectFilter}
    {massifId}
    onplace={choosePlace}
    bars={view === 'kpi'}
    {compact}
    {scrolled}
    overPhoto={onStation}
    station={onStation ? routeStation : null}
    stationShown={onStation && !stationHeading}
    dayRef={kpiDayRef}
    dayOptions={kpiDays}
    onback={onStation || view === 'stations' || view === 'favorites' ? () => router.back(TAB_ROUTES[tab]) : undefined}
  />

  {#key viewKey}
  <div class="view-enter">

  {#if onStation && routeStation}
    <PageStation
      station={routeStation}
      area={routeStationArea}
      members={routeMembers}
      solos={stationView.solos}
      chips={stationView.chips}
      onfilter={(chip) => (stationPath = nextPath(stationView.path, chip))}
      {status}
      alerts={routeAlerts}
      day={stationDay}
      days={stationDays}
      skiDay={stationSkiDay}
      ondaychange={(day) => (dayChoice.value = day)}
      onalerts={(focus, from) => (alertZoom = { kind: 'station', focus, from })}
      onretry={() => attempt++}
      onopen={(tile, panel, from) => (zoom = { tile, panel, from })}
      onheading={(visible) => (stationHeading = visible)}
    />
  {:else if view === 'home' && spotConfig && spotFrom}
    <PageSpot
      {payload}
      payloads={favoritePayloads}
      {status}
      {now}
      from={spotFrom}
      massifId={spotMassif}
      origin={spotOrigin}
      placeName={spotPlace}
      {locating}
      {locateError}
      onretry={() => attempt++}
      onorigin={chooseOrigin}
      onalerts={(open) => (alertZoom = { kind: 'spot', ...open })}
    />
  {:else if view === 'stations'}
    <PageStations />
  {:else if view === 'favorites'}
    <PageFavorites />
  {:else if view === 'search'}
    <PageSearch onchoose={choose} ontyping={(value) => (typing = value)} />
  {:else if view === 'menu'}
    <PageMenu status={serviceStatus} massifId={dataMassif} {now} />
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
            id={deck.id}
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
  </div>
  {/key}
</div>

<!--
  The bar stays usable over a page of the Menu (its tab leads back to the
  Menu), not over an expanded tile; on a phone it is drawn above the page
  sheet.
-->
<div class="nav-layer" class:over-sheet={sheetOpen} inert={docOpen || !!zoomed || !!rankZoomed || !!alertZoom}>
  <AppNav {tab} {compact} {typing} bind:narrow={railNarrow} />
</div>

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
    place={massif ? [massif.name] : []}
    onclose={() => (rankZoom = null)}
  />
{/if}

{#if alertZoom?.kind === 'spot'}
  <AlertsExpanded
    from={alertZoom.from}
    day={alertZoom.day}
    skiDay={alertZoom.skiDay}
    focus={alertZoom.focus}
    scope={alertZoom.scope}
    nameOf={shortNameOf}
    spot={alertZoom.summary}
    ongo={goToAlert}
    onclose={() => (alertZoom = null)}
  />
{:else if alertZoom?.kind === 'station' && routeStation}
  <AlertsExpanded
    from={alertZoom.from}
    day={stationDay}
    skiDay={stationSkiDay}
    focus={alertZoom.focus}
    scope={routeStation.shortName ?? routeStation.id}
    nameOf={shortNameOf}
    ongo={goToAlert}
    station={{
      alerts: routeAlerts,
      tileOf: (kpiId) => {
        const solo = solos.find((s) => s.kpi.id === kpiId);
        return solo ? i18n.pick(solo.tile.title ?? solo.kpi.name) : undefined;
      },
    }}
    ontile={(familyId) => {
      const kpi = familyKpiId(familyId);
      if (kpi) spotlight = { solo: kpi };
    }}
    onclose={() => (alertZoom = null)}
  />
{/if}

{#each pages as page (page.id)}
  <PageInfo {page} service={serviceContext} />
{/each}

{#each docs as doc (doc.id)}
  <PageDoc
    {doc}
    open={sheets.current === doc.id}
    start={docStart}
    {payload}
    {now}
    onclose={() => {
      docStart = 0;
      sheets.close();
    }}
  />
{/each}

{#if showIntro && firstVisitDoc && !zoomed && !rankZoomed && !alertZoom}
  <DocPrompt doc={firstVisitDoc} onanswer={answerIntro} />
{/if}

<style>
  /* Room for the bottom bar under the last tile; beside the side rail on wide screens. */
  .nav-layer {
    display: contents;
  }

  @media (max-width: 1023.98px) {
    .nav-layer.over-sheet {
      display: block;
      position: relative;
      z-index: 60;
    }
  }

  .page {
    --content-left: 0px; /* where the fixed header starts (beside the rail) */
    padding-bottom: var(--page-end);
  }

  @media (min-width: 1024px) {
    .page {
      --content-left: calc(var(--rail-w) + 16px);
      padding-bottom: 32px;
      padding-left: var(--content-left);
      transition: padding-left 0.45s var(--ease-out-soft);
    }

    .page.narrow {
      --content-left: calc(var(--rail-w-narrow) + 16px);
    }
  }

  @media (min-width: 1024px) and (prefers-reduced-motion: reduce) {
    .page {
      transition: none;
    }
  }

  .main {
    padding-top: 18px;
  }


  .tiles {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: var(--tile-gap);
    align-items: start;
  }

  .slot {
    min-width: 0;
    border-radius: var(--radius-l); /* the spotlight ring follows the card */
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
