<!--
  The Spot page, the site's home (route `home`): the best resorts within
  reach of a starting point (config/layout.yaml `spot`, lib/spot.ts).

  On top, one row of controls: the reach (PickerReach.svelte: one glass
  pill "Toulouse · ≤ 3 h" and one menu, the starting point then the longest
  drive, `spot.radius_options`, 3 h by default, preference `drive`) and the
  day toggle (PickerDay.svelte, shared with the station and KPI pages; today
  leaves once its whole day is over). Then the five alert squares of the
  resorts within reach (AlertSquares.svelte, lib/alerts.ts; a tap opens the
  alerts window, `onalerts`, drawn by App), "Ton spot du jour"
  (TileSpotHero.svelte), the row of the visitor's favourites (any massif,
  any drive: lib/spot.ts `spotFavorites`, `payloads` of their massifs
  loaded by App; none: no row) and one row per section, each a sideways list of
  TileSpot.svelte cards ("Tout voir" shows every resort of the row), their
  dangers as red rounds. Driving times are estimates, said once at the
  bottom.
-->
<script lang="ts">
  import { areaPlace, kpis, layout, siteSkiAreas, siteStations } from '../lib/config';
  import { parseFavoriteKey } from '../lib/favorites';
  import { favorites } from '../lib/favorites.svelte';
  import type { MassifDaily } from '../lib/data';
  import { i18n } from '../lib/i18n/i18n.svelte';
  import { type FamilyAlerts, dangersOf, spotAlerts } from '../lib/alerts';
  import { dayChoice } from '../lib/dayChoice.svelte';
  import {
    type LatLon,
    driveParts,
    reachOf,
    readSpotRadius,
    skiDayOf,
    spotDays,
    spotFavorites,
    spotHero,
    spotRows,
  } from '../lib/spot';
  import AlertSquares from '../tiles/alerts/AlertSquares.svelte';
  import TileSpot from '../tiles/spot/TileSpot.svelte';
  import TileSpotHero from '../tiles/spot/TileSpotHero.svelte';
  import type { Attachment } from 'svelte/attachments';
  import { prefersReducedMotion } from 'svelte/motion';
  import { readPref, writePref } from '../lib/prefs';
  import AppMessage from './AppMessage.svelte';
  import Icon from './Icon.svelte';
  import PickerDay from './PickerDay.svelte';
  import PickerReach from './PickerReach.svelte';

  let {
    payload,
    payloads = {},
    status,
    now,
    from,
    massifId,
    origin,
    placeName,
    locating = false,
    locateError = false,
    onretry,
    onorigin,
    onalerts,
  }: {
    payload: MassifDaily | null;
    /** The payloads of the favourites' other massifs (App), for their row. */
    payloads?: Readonly<Record<string, MassifDaily>>;
    status: 'loading' | 'ready' | 'empty' | 'error';
    now: number;
    /** The starting point. */
    from: LatLon;
    /** The massif read (the nearest one). */
    massifId: string;
    /** The starting point chosen: an origin id or `here`. */
    origin: string;
    placeName: string;
    locating?: boolean;
    locateError?: boolean;
    onretry: () => void;
    /** Called with an origin id or `here`. */
    onorigin: (id: string) => void;
    /** A square tapped: the alerts window on that family, grown from the square. */
    onalerts: (open: {
      focus: string;
      from: DOMRect;
      summary: FamilyAlerts[];
      day: 'today' | 'tomorrow';
      scope: string;
    }) => void;
  } = $props();

  const uid = $props.id();
  const spot = layout.spot!;
  /** The longest drive (minutes), remembered on the device. */
  let radiusMin = $state(readSpotRadius(readPref('drive'), spot));
  const reachConfig = $derived({ ...spot, radius_min: radiusMin });
  /** Rows showing all their cards ("Tout voir"). */
  let opened = $state<string[]>([]);

  /** "2 h 20", "55 min". */
  function driveText(minutes: number): string {
    const { hours, minutes: m } = driveParts(minutes);
    if (hours === 0) return i18n.t('spot.minutes', { m: String(m) });
    return m === 0
      ? i18n.t('spot.hoursOnly', { h: String(hours) })
      : i18n.t('spot.hours', { h: String(hours), m: String(m).padStart(2, '0') });
  }

  const radius = $derived(driveText(radiusMin));
  const reach = $derived(reachOf(siteStations, massifId, from, reachConfig));
  const days = $derived(payload ? spotDays(payload, spot, now) : []);
  const day = $derived(days.includes(dayChoice.value) ? dayChoice.value : (days[0] ?? dayChoice.value));
  const skiDay = $derived(payload ? skiDayOf(payload, day, now) : '');
  const rows = $derived(payload ? spotRows(spot, kpis, payload, skiDay, now, reach) : []);
  const hero = $derived(payload ? spotHero(spot, kpis, payload, skiDay, now, reach.within) : null);
  const families = layout.alerts?.families ?? [];
  const alerts = $derived(
    payload && families.length
      ? spotAlerts(families, kpis, payload, skiDay, now, reach.within.map((r) => r.station.id))
      : [],
  );
  /** The favourites as places: a station, or a ski area at its first station's position. */
  const favoritePlaces = $derived(
    favorites.keys.flatMap((key) => {
      const place = parseFavoriteKey(key);
      if (!place) return [];
      const station = siteStations.find((s) => s.massifId === place.massifId && s.id === place.id);
      const area = siteSkiAreas.find((a) => a.massifId === place.massifId && a.id === place.id);
      const position = station?.position ?? (area ? areaPlace(area).position : undefined);
      return station || area ? [{ ...place, position }] : [];
    }),
  );
  const favoriteCards = $derived(
    payload && favoritePlaces.length
      ? spotFavorites(spot, kpis, { ...payloads, [payload.massif_id]: payload }, day, now, from, favoritePlaces)
      : [],
  );
  const favoriteKpi = $derived(favoriteCards[0]?.view.kpi);
  const FAVORITES_ROW = 'favorites';
  const iconOf = (kpiId: string) => spot.sections.find((s) => s.kpi === kpiId)?.icon ?? 'sparkle';
  /** What the alerts cover: the resorts within reach, or the whole massif. */
  const scope = $derived(
    reach.far
      ? i18n.t('alerts.scopeFar')
      : origin === 'here'
        ? i18n.t('alerts.scopeHere', { time: radius })
        : i18n.t('alerts.scope', { time: radius, place: placeName }),
  );

  function chooseRadius(minutes: number) {
    radiusMin = minutes;
    writePref('drive', String(minutes));
  }

  function toggle(id: string) {
    opened = opened.includes(id) ? opened.filter((o) => o !== id) : [...opened, id];
  }

  // Whether each row is scrolled to its start or end (the arrows of a mouse).
  let edges = $state<Record<string, { start: boolean; end: boolean }>>({});

  const tracked = (id: string): Attachment<HTMLElement> => (node) => {
    const update = () => {
      const start = node.scrollLeft <= 1;
      const end = node.scrollLeft + node.clientWidth >= node.scrollWidth - 1;
      if (edges[id]?.start !== start || edges[id]?.end !== end) edges[id] = { start, end };
    };
    update();
    node.addEventListener('scroll', update, { passive: true });
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => {
      node.removeEventListener('scroll', update);
      observer.disconnect();
    };
  };

  /** Scrolls a row by the cards it shows, less one so the eye keeps a landmark. */
  function slide(id: string, direction: 1 | -1) {
    const list = document.getElementById(`${uid}-${id}-list`);
    const card = list?.querySelector('li');
    if (!list || !card) return;
    const step = card.getBoundingClientRect().width + 12;
    const cards = Math.max(1, Math.floor((list.clientWidth + 12) / step) - 1);
    list.scrollBy({ left: direction * cards * step, behavior: prefersReducedMotion.current ? 'auto' : 'smooth' });
  }
</script>

<main class="container spot">
  <h1 class="visually-hidden">{i18n.t('spot.title')}</h1>

  <div class="controls">
    <PickerReach
      {origin}
      {placeName}
      {locating}
      minutes={radiusMin}
      options={spot.radius_options ?? []}
      text={driveText}
      count={reach.within.length}
      {onorigin}
      onradius={chooseRadius}
    />
    <PickerDay
      value={day}
      available={payload ? days : ['today', 'tomorrow']}
      floating
      onchange={(d) => (dayChoice.value = d)}
    />
  </div>

  {#if locateError}
    <p class="note" role="status">{i18n.t('spot.locateError')}</p>
  {/if}

  {#if status === 'error'}
    <AppMessage message={i18n.t('status.error')}>
      {#snippet action()}
        <button type="button" class="retry" onclick={onretry}>
          <Icon name="refresh" size={18} />
          {i18n.t('status.retry')}
        </button>
      {/snippet}
    </AppMessage>
  {:else if status === 'empty' || (status === 'ready' && rows.length === 0 && !hero)}
    <AppMessage icon="snowflake" message={i18n.t('status.noData')} />
  {:else if status === 'loading'}
    <p class="visually-hidden" role="status">{i18n.t('status.loading')}</p>
    <div class="skeleton hero-skeleton" aria-hidden="true"></div>
    {#each spot.sections as section (section.id)}
      <div class="section" aria-hidden="true">
        <div class="section-head"><h2 class="section-title">{i18n.pick(section.title)}</h2></div>
        <ul class="row">
          {#each { length: spot.per_section } as _, i (i)}<li class="skeleton card-skeleton"></li>{/each}
        </ul>
      </div>
    {/each}
  {:else}
    {#if reach.far}
      <p class="note">{i18n.t('spot.far', { time: radius })}</p>
    {/if}

    {#if alerts.length}
      <section class="alerts" aria-labelledby="{uid}-alerts">
        <h2 class="alerts-title" id="{uid}-alerts">{i18n.t('alerts.title')}</h2>
        <AlertSquares
          items={alerts.map((a) => ({ family: a.family, level: a.level, count: a.rows.length }))}
          label={i18n.t('alerts.title')}
          onopen={(focus, from) => onalerts({ focus, from, summary: alerts, day, scope })}
        />
      </section>
    {/if}

    {#if hero}
      <TileSpotHero
        {hero}
        eyebrow={i18n.t(day === 'today' ? 'spot.heroToday' : 'spot.heroTomorrow')}
        why={reach.far ? i18n.t('spot.heroWhyFar') : i18n.t('spot.heroWhy', { time: radius })}
        drive={driveText(hero.card.minutes)}
        {iconOf}
        dangers={dangersOf(alerts, hero.card.stationId)}
      />
    {/if}

    {#if favoriteCards.length && favoriteKpi}
      {@const all = opened.includes(FAVORITES_ROW)}
      {@const shown = all ? favoriteCards : favoriteCards.slice(0, spot.per_section)}
      {@const edge = edges[FAVORITES_ROW]}
      <section class="section favorites" aria-labelledby="{uid}-{FAVORITES_ROW}">
        <div class="section-head">
          <span class="section-icon star" aria-hidden="true"><Icon name="star" size={18} /></span>
          <div class="section-text">
            <h2 class="section-title" id="{uid}-{FAVORITES_ROW}">{i18n.t('spot.favoritesTitle')}</h2>
            <p class="section-sub">{i18n.t('spot.favoritesSub', { kpi: i18n.pick(favoriteKpi.name) })}</p>
          </div>
          {#if !all && edge && !(edge.start && edge.end)}
            <div class="slide">
              <button
                type="button"
                class="glass-round"
                aria-label={i18n.t('spot.prev')}
                aria-controls="{uid}-{FAVORITES_ROW}-list"
                disabled={edge.start}
                onclick={() => slide(FAVORITES_ROW, -1)}
              >
                <Icon name="chevron-left" size={18} />
              </button>
              <button
                type="button"
                class="glass-round"
                aria-label={i18n.t('spot.next')}
                aria-controls="{uid}-{FAVORITES_ROW}-list"
                disabled={edge.end}
                onclick={() => slide(FAVORITES_ROW, 1)}
              >
                <Icon name="chevron-right" size={18} />
              </button>
            </div>
          {/if}
          {#if favoriteCards.length > spot.per_section}
            <button
              type="button"
              class="see-all"
              aria-expanded={all}
              aria-controls="{uid}-{FAVORITES_ROW}-list"
              onclick={() => toggle(FAVORITES_ROW)}
            >
              {i18n.t(all ? 'spot.seeLess' : 'spot.seeAll')}
              <Icon name={all ? 'chevron-left' : 'chevron-right'} size={16} />
            </button>
          {/if}
        </div>
        <ul class="row" class:all id="{uid}-{FAVORITES_ROW}-list" {@attach tracked(FAVORITES_ROW)}>
          {#each shown as card (`${card.massifId}/${card.stationId}`)}
            <li>
              <TileSpot
                {card}
                kpi={favoriteKpi}
                icon={iconOf(favoriteKpi.id)}
                drive={driveText(card.minutes)}
                beyond={card.minutes > radiusMin}
                dangers={card.massifId === massifId ? dangersOf(alerts, card.stationId) : []}
              />
            </li>
          {/each}
        </ul>
      </section>
    {/if}

    {#each rows as row (row.section.id)}
      {@const all = opened.includes(row.section.id)}
      {@const shown = all ? row.cards : row.cards.slice(0, spot.per_section)}
      {@const edge = edges[row.section.id]}
      <section class="section" aria-labelledby="{uid}-{row.section.id}">
        <div class="section-head">
          <span class="section-icon" aria-hidden="true"><Icon name={row.section.icon} size={18} /></span>
          <div class="section-text">
            <h2 class="section-title" id="{uid}-{row.section.id}">{i18n.pick(row.section.title)}</h2>
            <p class="section-sub">{i18n.pick(row.section.subtitle)}</p>
          </div>
          {#if !all && edge && !(edge.start && edge.end)}
            <div class="slide">
              <button
                type="button"
                class="glass-round"
                aria-label={i18n.t('spot.prev')}
                aria-controls="{uid}-{row.section.id}-list"
                disabled={edge.start}
                onclick={() => slide(row.section.id, -1)}
              >
                <Icon name="chevron-left" size={18} />
              </button>
              <button
                type="button"
                class="glass-round"
                aria-label={i18n.t('spot.next')}
                aria-controls="{uid}-{row.section.id}-list"
                disabled={edge.end}
                onclick={() => slide(row.section.id, 1)}
              >
                <Icon name="chevron-right" size={18} />
              </button>
            </div>
          {/if}
          {#if row.cards.length > spot.per_section}
            <button
              type="button"
              class="see-all"
              aria-expanded={all}
              aria-controls="{uid}-{row.section.id}-list"
              onclick={() => toggle(row.section.id)}
            >
              {i18n.t(all ? 'spot.seeLess' : 'spot.seeAll')}
              <Icon name={all ? 'chevron-left' : 'chevron-right'} size={16} />
            </button>
          {/if}
        </div>
        <ul class="row" class:all id="{uid}-{row.section.id}-list" {@attach tracked(row.section.id)}>
          {#each shown as card (card.stationId)}
            <li>
              <TileSpot
                {card}
                kpi={row.kpi}
                icon={row.section.icon}
                drive={driveText(card.minutes)}
                dangers={dangersOf(alerts, card.stationId)}
              />
            </li>
          {/each}
        </ul>
      </section>
    {/each}

    <p class="foot-note">{i18n.t('spot.estimated')}</p>
  {/if}
</main>

<style>
  .spot {
    display: flex;
    flex-direction: column;
    gap: 22px;
    padding-top: 14px;
  }

  /* Glass controls, like the floating row of the KPI page. */
  .controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 8px;
  }

  .section-icon.star {
    color: var(--favorite);
  }

  .see-all:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: 2px;
  }

  .note,
  .foot-note {
    margin: 0;
    color: var(--ink-soft);
    font-size: 0.8125rem;
    line-height: 1.4;
    text-align: center;
  }

  .foot-note {
    color: var(--ink-faint);
  }

  .alerts {
    display: grid;
    gap: 8px;
  }

  .alerts-title {
    margin: 0;
    color: var(--ink-soft);
    font-size: 0.8125rem;
    font-weight: 600;
  }

  .section {
    display: flex;
    flex-direction: column;
    gap: 12px;
    min-width: 0;
  }

  .section-head {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .section-icon {
    display: grid;
    place-items: center;
    flex: none;
    width: 2.25rem;
    height: 2.25rem;
    border-radius: 999px;
    background: color-mix(in srgb, var(--brand) 14%, transparent);
    color: var(--brand);
  }

  .section-text {
    flex: 1;
    min-width: 0;
  }

  .section-title {
    margin: 0;
    font-family: var(--font-display);
    font-size: 1.1875rem;
    font-weight: var(--display-weight);
    letter-spacing: var(--display-tracking);
    line-height: 1.25;
  }

  .section-sub {
    margin: 1px 0 0;
    color: var(--ink-soft);
    font-size: 0.8125rem;
    font-weight: 500;
  }

  .see-all {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 2px;
    min-height: 2.75rem;
    padding: 0 2px 0 8px;
    border: 0;
    background: none;
    color: var(--link);
    font: inherit;
    font-size: 0.8125rem;
    font-weight: 700;
    cursor: pointer;
  }

  /* A row scrolls sideways from edge to edge of the screen (phones). */
  .row {
    display: flex;
    gap: 12px;
    margin: 0 calc(-1 * max(var(--gutter), env(safe-area-inset-left)));
    padding: 2px max(var(--gutter), env(safe-area-inset-left)) 8px;
    overflow-x: auto;
    list-style: none;
    scroll-padding-inline: max(var(--gutter), env(safe-area-inset-left));
    scroll-snap-type: x mandatory;
    scrollbar-width: none;
  }

  .row::-webkit-scrollbar {
    display: none;
  }

  .row > li {
    flex: 0 0 var(--tile-spot-w);
    min-width: 0;
    scroll-snap-align: start;
  }

  /* Every card of the row: as many columns of full cards as fit (one on a
     phone), never narrower than a card of the row. */
  .row.all {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(var(--tile-spot-w), 100%), 1fr));
    margin: 0;
    padding: 2px 0 8px;
    overflow: visible;
  }

  /* Arrows for a mouse: the row keeps scrolling sideways on every screen. */
  .slide {
    display: none;
    flex: none;
    gap: 6px;
    --glass-round-size: 2.25rem;
  }

  .slide button:disabled {
    opacity: 0.4;
    cursor: default;
  }

  @media (hover: hover) and (pointer: fine) and (min-width: 768px) {
    .slide {
      display: flex;
    }
  }

  .skeleton {
    border-radius: var(--radius-l);
    background: var(--surface-2);
    animation: shimmer 1.4s ease-in-out infinite alternate;
  }

  .hero-skeleton {
    height: var(--tile-spot-hero-h);
  }

  .card-skeleton {
    height: var(--tile-spot-h);
  }

  @keyframes shimmer {
    to {
      opacity: 0.55;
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

  @media (prefers-reduced-motion: reduce) {
    .skeleton {
      animation: none;
    }
  }
</style>
