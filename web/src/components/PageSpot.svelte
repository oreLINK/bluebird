<!--
  The Spot page, the site's home (route `home`): the best resorts within
  reach of a starting point (config/layout.yaml `spot`, lib/spot.ts).

  On top, a row of controls: the starting point (PickerOrigin.svelte: a
  glass pill and its menu, "Autour de moi" then the cities), the longest
  drive (PickerDrive.svelte, `spot.radius_options`, 3 h by default,
  preference `drive`) and the day (two tickets in the colours of the time
  badges, today or tomorrow; today leaves once its whole day is over). Then a warning band when a resort within reach is at
  a high avalanche danger, "Ton spot du jour" (TileSpotHero.svelte) and one
  row per section, each a sideways list of TileSpot.svelte cards ("Tout voir"
  shows every resort of the row). Driving times are estimates, said once at
  the bottom.
-->
<script lang="ts">
  import { type SiteStation, kpis, layout, siteStations } from '../lib/config';
  import type { MassifDaily } from '../lib/data';
  import { i18n } from '../lib/i18n/i18n.svelte';
  import { shortName } from '../lib/kpiView';
  import {
    type LatLon,
    type SpotDay,
    driveParts,
    reachOf,
    readSpotRadius,
    skiDayOf,
    spotAlert,
    spotDays,
    spotHero,
    spotRows,
  } from '../lib/spot';
  import TileSpot from '../tiles/spot/TileSpot.svelte';
  import TileSpotHero from '../tiles/spot/TileSpotHero.svelte';
  import type { Attachment } from 'svelte/attachments';
  import { prefersReducedMotion } from 'svelte/motion';
  import { readPref, writePref } from '../lib/prefs';
  import AppMessage from './AppMessage.svelte';
  import Icon from './Icon.svelte';
  import PickerDrive from './PickerDrive.svelte';
  import PickerOrigin from './PickerOrigin.svelte';

  let {
    payload,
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
  }: {
    payload: MassifDaily | null;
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
  } = $props();

  const uid = $props.id();
  const spot = layout.spot!;
  let chosenDay = $state<SpotDay>('today');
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
  const day = $derived(days.includes(chosenDay) ? chosenDay : (days[0] ?? chosenDay));
  const skiDay = $derived(payload ? skiDayOf(payload, day, now) : '');
  const rows = $derived(payload ? spotRows(spot, kpis, payload, skiDay, now, reach) : []);
  const hero = $derived(payload ? spotHero(spot, kpis, payload, skiDay, now, reach.within) : null);
  const alert = $derived(payload ? spotAlert(spot, kpis, payload, skiDay, now, reach.within) : null);
  const iconOf = (kpiId: string) => spot.sections.find((s) => s.kpi === kpiId)?.icon ?? 'sparkle';
  const nameOf = (id: string) => {
    const view = rows[0]?.cards[0]?.view ?? hero?.card.view;
    return view ? shortName(view, id) : (siteStations.find((s: SiteStation) => s.id === id)?.shortName ?? id);
  };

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
    <PickerOrigin chosen={origin} {placeName} {locating} onchoose={onorigin} />
    {#if spot.radius_options?.length}
      <PickerDrive minutes={radiusMin} options={spot.radius_options} text={driveText} onchoose={chooseRadius} />
    {:else}
      <span class="radius"><Icon name="clock" size={15} />{i18n.t('spot.radius', { time: radius })}</span>
    {/if}
    <div class="days" role="group" aria-label={i18n.t('spot.day')}>
      {#each ['today', 'tomorrow'] as const as option (option)}
        <button
          type="button"
          class="day"
          data-when={option}
          aria-pressed={day === option}
          disabled={payload !== null && !days.includes(option)}
          onclick={() => (chosenDay = option)}
        >
          {i18n.t(option === 'today' ? 'spot.today' : 'spot.tomorrow')}
        </button>
      {/each}
    </div>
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

    {#if alert}
      <p class="alert" role="note" data-scale={alert.step.tone}>
        <Icon name="alert" size={18} />
        <span>
          {i18n.t('spot.alert', {
            kpi: i18n.pick(alert.kpi.name),
            level: String(alert.step.value),
            step: i18n.pick(alert.step.label),
            stations: alert.stationIds.map(nameOf).join(', '),
          })}
        </span>
      </p>
    {/if}

    {#if hero}
      <TileSpotHero
        {hero}
        eyebrow={i18n.t(day === 'today' ? 'spot.heroToday' : 'spot.heroTomorrow')}
        why={reach.far ? i18n.t('spot.heroWhyFar') : i18n.t('spot.heroWhy', { time: radius })}
        drive={driveText(hero.card.minutes)}
        {iconOf}
      />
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
              <TileSpot {card} kpi={row.kpi} icon={row.section.icon} drive={driveText(card.minutes)} />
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

  /* The day: two tickets like the time badges (BadgeTime.svelte), the
     chosen one filled with the colour of its day. */
  .days {
    display: inline-flex;
    gap: 6px;
  }

  .day {
    position: relative;
    height: 2.125rem;
    padding: 0 12px;
    border: 1px solid var(--line);
    border-radius: 6px;
    background: var(--surface-2);
    color: var(--ink-soft);
    font: inherit;
    font-size: 0.75rem;
    font-weight: 700;
    line-height: 1.3;
    letter-spacing: 0.06em;
    text-transform: uppercase;
    cursor: pointer;
  }

  /* A 44 px tap target around the 34 px ticket. */
  .day::after {
    content: '';
    position: absolute;
    inset: -5px -3px;
  }

  .day[aria-pressed='true'] {
    border-color: transparent;
    background: var(--when-today);
    color: var(--when-ink);
  }

  .day[data-when='tomorrow'][aria-pressed='true'] {
    background: var(--when-tomorrow);
  }

  .day:disabled {
    opacity: 0.4;
    cursor: default;
  }

  .day:focus-visible,
  .see-all:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: 2px;
  }

  .radius {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 2.5rem;
    padding: 0 12px;
    border: 1px dashed var(--line);
    border-radius: 999px;
    color: var(--ink-soft);
    font-size: 0.8125rem;
    font-weight: 600;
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

  /* A level of the official scale in its colour (data-scale, styles/base.css). */
  .alert {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    margin: 0;
    padding: 12px 14px;
    border-radius: var(--radius-m);
    background: var(--scale-bg);
    color: var(--scale-ink);
    font-size: 0.875rem;
    font-weight: 600;
    line-height: 1.4;
  }

  .alert :global(svg) {
    flex: none;
    margin-top: 1px;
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
