<!--
  The visual of a doc page (config/pages.yaml `docs[].pages[].visual`), drawn
  above its title by PageDoc.svelte in a box of `--doc-visual-h`. Wherever it
  can, it draws the real parts of the site with today's data (lib/docs.ts),
  so a doc shows the tiles as the visitor sees them, in their theme and
  language; the rest are drawings from the same parts (DocTileParts.svelte).

    logo             the goggle mark and the wordmark, large
    kpi_questions    one row per KPI of `kpis`: icon, name, the leader's value
    ranking_tile     the ranking tile of `tiles[0]`
    spot_hero        the alert capsule and the spot of the day, from the
                     first starting city of the Spot page
    alert_squares    the alert capsule of that same Spot page
    station_tiles    the station tiles of `tiles`, of the resort leading each
    millesime        the station tile of `tiles[0]`, then its toned bands
    tile_swipe       the ranking tile of `tiles[0]`, swiped by itself (still
                     with reduced motion), a finger showing the gesture
    favorites        a large star over the favourites (else three resorts)
    privacy          four numbered signs (no account, settings kept on the
                     device, position, anonymous visit counter), explained
                     by the page's steps
    tile_kinds       a ranking tile and a station tile (`tiles`), named
    tile_front, tile_back, time_badges, certified
                     the drawings of DocTileParts.svelte
    tile_formats     the ranking tiles of `tiles`, reduced, named by format
    ranking_list     the first rows of the full ranking of `tiles[0]`
    solo_facts       the station tile of `tiles[0]` and the facts of its
                     expanded view: value, reliability, rank
    tile_signs       six numbered signs of the tiles, explained by the steps
    install          a phone screen of the install doc (`screen`,
                     DocInstall.svelte)

  Everything is decoration of the page's text: PageDoc makes the box inert
  (nothing in it can be tapped or focused), the tiles keep their names for
  screen readers. While the data load, a live visual shows a quiet blank.
-->
<script lang="ts">
  import { i18n } from '../lib/i18n/i18n.svelte';
  import DocInstall from './DocInstall.svelte';
  import { kpis as allKpis, siteStations, tiles as allTiles, type DocPage } from '../lib/config';
  import type { MassifDaily } from '../lib/data';
  import { kpiLeader, rankingDeck, soloTileOf, spotSample } from '../lib/docs';
  import { favorites } from '../lib/favorites.svelte';
  import { parseFavoriteKey } from '../lib/favorites';
  import { bandRanges, itemLabel } from '../lib/kpiView';
  import { dangersOf } from '../lib/alerts';
  import { driveParts } from '../lib/spot';
  import { TILE_COMPONENTS } from '../tiles/registry';
  import TileSolo from '../tiles/solo/TileSolo.svelte';
  import TileSpotHero from '../tiles/spot/TileSpotHero.svelte';
  import TileRankingRow from '../tiles/ranking/TileRankingRow.svelte';
  import AlertCapsule from '../tiles/alerts/AlertCapsule.svelte';
  import ReliabilityDots from '../tiles/parts/ReliabilityDots.svelte';
  import BadgeFavorite from '../tiles/parts/BadgeFavorite.svelte';
  import BadgeMedal from '../tiles/parts/BadgeMedal.svelte';
  import BadgeCertified from '../tiles/parts/BadgeCertified.svelte';
  import AppLogo from '../components/AppLogo.svelte';
  import Icon from '../components/Icon.svelte';
  import DocTileParts from './DocTileParts.svelte';

  let {
    page,
    payload,
    now,
    active = false,
  }: {
    page: DocPage;
    /** The payload of the massif on screen (App), null while it loads. */
    payload: MassifDaily | null;
    now: number;
    /** The page is the one shown: the swiping tile only moves then. */
    active?: boolean;
  } = $props();

  /** Width of the visual: a tile drawn at 358 px shrinks to fit a narrower one. */
  let room = $state(0);
  const fitted = (scale: number) => (room > 0 ? Math.min(scale, room / 358) : scale);

  const tileIds = $derived(page.tiles ?? []);
  const decks = $derived(tileIds.map((id) => rankingDeck(id, payload, now)));
  const solos = $derived(tileIds.map((id) => soloTileOf(id, payload, now)));
  const spot = $derived(
    page.visual === 'spot_hero' || page.visual === 'alert_squares' ? spotSample(payload, now) : null,
  );
  const noop = () => {};

  /** Icon of a KPI: its first ranking tile's. */
  const iconOf = (kpiId: string) =>
    allTiles.find((t) => (t.scope ?? 'ranking') === 'ranking' && t.kpis?.includes(kpiId))?.icon ?? 'sparkle';

  /** "2 h 20", "55 min", as on the Spot page. */
  function driveText(minutes: number): string {
    const { hours, minutes: m } = driveParts(minutes);
    if (hours === 0) return i18n.t('spot.minutes', { m: String(m) });
    return m === 0
      ? i18n.t('spot.hoursOnly', { h: String(hours) })
      : i18n.t('spot.hours', { h: String(hours), m: String(m).padStart(2, '0') });
  }

  const questions = $derived(
    (page.kpis ?? []).flatMap((id) => {
      const kpi = allKpis.find((k) => k.id === id);
      return kpi ? [{ kpi, leader: kpiLeader(id, payload, now) }] : [];
    }),
  );

  /** The favourites, else the first three resorts of the massif shown. */
  const starred = $derived.by(() => {
    const named = favorites.keys.flatMap((key) => {
      const place = parseFavoriteKey(key);
      const station = place && siteStations.find((s) => s.massifId === place.massifId && s.id === place.id);
      return station ? [station] : [];
    });
    const ours = siteStations.filter((s) => !payload || s.massifId === payload.massif_id);
    return (named.length ? named : ours).slice(0, 3);
  });

  /** The toned bands of the Millésime, best first. */
  const bands = $derived(solos[0] ? bandRanges(solos[0].solo.kpi) : []);

  /** Reduced sizes of the format examples: two side by side, the compact one wide. */
  const FORMAT_SCALE: Record<string, number> = { full: 0.47, banner: 0.47, compact: 0.94 };

  // The swiping tile: one step every 2.6 s while its page is shown, back to
  // the first panel after the last; still with reduced motion.
  let swipeBox = $state<HTMLElement>();
  $effect(() => {
    if (page.visual !== 'tile_swipe' || !active || !swipeBox) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const box = swipeBox;
    const timer = setInterval(() => {
      const track = box.querySelector<HTMLElement>('.track');
      if (!track) return;
      const end = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
      track.scrollTo({ left: end ? 0 : track.scrollLeft + track.clientWidth, behavior: 'smooth' });
    }, 2600);
    return () => clearInterval(timer);
  });
</script>

{#snippet rankingTile(index: number, scale = 1)}
  {@const deck = decks[index]}
  {#if deck}
    {@const TileComponent = TILE_COMPONENTS[deck.tile.format ?? 'compact']}
    {#if TileComponent}
      <div class="fit {deck.tile.format}" style="--s: {fitted(scale)}">
        <div class="scaled">
          <TileComponent tile={deck.tile} kpis={deck.kpis} panels={deck.panels} start={deck.start} onopen={noop} />
        </div>
      </div>
    {/if}
  {:else}
    <div class="blank {allTiles.find((t) => t.id === tileIds[index])?.format ?? 'compact'}" style="--s: {fitted(scale)}"></div>
  {/if}
{/snippet}

{#snippet soloTile(index: number)}
  {@const found = solos[index]}
  {#if found}
    <div class="solo"><TileSolo solo={found.solo} station={found.station} onopen={noop} /></div>
  {:else}
    <div class="blank compact" style="--s: 1"></div>
  {/if}
{/snippet}

<div class="visual {page.visual}" bind:clientWidth={room}>
  {#if page.visual === 'logo'}
    <div class="logo"><AppLogo scale={1.9} /></div>
  {:else if page.visual === 'kpi_questions'}
    <ul class="rows">
      {#each questions as { kpi, leader } (kpi.id)}
        <li class="row">
          <span class="row-icon"><Icon name={iconOf(kpi.id)} size={20} /></span>
          <span class="row-name">{i18n.pick(kpi.name)}</span>
          {#if leader}
            <span class="row-value">
              <strong>{itemLabel(leader.view, leader.item, i18n.locale)}</strong>
              {#if leader.item.reliability}<ReliabilityDots level={leader.item.reliability} size={6} />{/if}
            </span>
          {/if}
        </li>
      {/each}
    </ul>
  {:else if page.visual === 'ranking_tile'}
    {@render rankingTile(0)}
  {:else if page.visual === 'spot_hero'}
    {#if spot?.hero}
      <div class="stack">
        {#if spot.alerts.length}
          <AlertCapsule
            items={spot.alerts.map((a) => ({
              family: a.family,
              level: a.level,
              count: a.rows.length,
            }))}
            label={i18n.t('alerts.title')}
            onopen={noop}
          />
        {/if}
        <TileSpotHero
          hero={spot.hero}
          eyebrow={i18n.t(spot.day === 'today' ? 'spot.heroToday' : 'spot.heroTomorrow')}
          why={i18n.t('docs.spotWhy')}
          drive={driveText(spot.hero.card.minutes)}
          {iconOf}
          dangers={dangersOf(spot.alerts, spot.hero.card.stationId)}
        />
      </div>
    {:else}
      <div class="blank full" style="--s: 1"></div>
    {/if}
  {:else if page.visual === 'alert_squares'}
    {#if spot?.alerts.length}
      <div class="alerts">
        <AlertCapsule
          items={spot.alerts.map((a) => ({
              family: a.family,
              level: a.level,
              count: a.rows.length,
            }))}
          label={i18n.t('alerts.title')}
          onopen={noop}
        />
        <ul class="legend">
          <li><span class="swatch" data-alert="danger"></span>{i18n.t('alerts.level.danger')}</li>
          <li><span class="swatch" data-alert="warning"></span>{i18n.t('alerts.level.warning')}</li>
          <li><span class="swatch" data-alert="none"></span>{i18n.t('alerts.level.none')}</li>
        </ul>
      </div>
    {/if}
  {:else if page.visual === 'station_tiles'}
    <div class="stack">
      {#each tileIds as id, index (id)}{@render soloTile(index)}{/each}
    </div>
  {:else if page.visual === 'millesime'}
    <div class="stack">
      {@render soloTile(0)}
      {#if bands.length}
        <ul class="bands">
          {#each bands as range (range.band.max ?? 'top')}
            <li data-band={range.band.tone}>
              <span class="band-span">{range.low === undefined ? `≤ ${range.high}` : `${range.low}–${range.high}`}</span>
              <BadgeMedal label={i18n.pick(range.band.label)} />
            </li>
          {/each}
        </ul>
      {/if}
    </div>
  {:else if page.visual === 'tile_swipe'}
    <div class="swipe" bind:this={swipeBox}>
      {@render rankingTile(0)}
      <span class="finger" aria-hidden="true"></span>
    </div>
  {:else if page.visual === 'favorites'}
    <div class="favorites">
      <span class="big-star"><Icon name="star" size={64} /></span>
      <ul class="names">
        {#each starred as station (station.massifId + station.id)}
          <li>{station.shortName ?? station.name ?? station.id} <BadgeFavorite size={16} silent /></li>
        {/each}
      </ul>
    </div>
  {:else if page.visual === 'install' && page.screen}
    <DocInstall screen={page.screen} />
  {:else if page.visual === 'privacy'}
    <ol class="signs grid">
      {#each ['shield', 'device', 'pin', 'stats'] as icon, index (icon)}
        <li><span class="number">{index + 1}</span><Icon name={icon} size={36} /></li>
      {/each}
    </ol>
  {:else if page.visual === 'tile_kinds'}
    <div class="stack">
      {#each tileIds as id, index (id)}
        {@const scope = allTiles.find((t) => t.id === id)?.scope ?? 'ranking'}
        <figure class="named">
          {#if scope === 'station'}{@render soloTile(index)}{:else}{@render rankingTile(index)}{/if}
          <figcaption>{i18n.t(scope === 'station' ? 'docs.kindStation' : 'docs.kindRanking')}</figcaption>
        </figure>
      {/each}
    </div>
  {:else if page.visual === 'tile_formats'}
    <div class="formats">
      {#each tileIds as id, index (id)}
        {@const found = allTiles.find((t) => t.id === id)?.format}
        {@const format = found === 'full' || found === 'banner' ? found : 'compact'}
        <figure class="named {format}">
          {@render rankingTile(index, FORMAT_SCALE[format] ?? 0.47)}
          <figcaption>{i18n.t(`docs.format.${format}`)}</figcaption>
        </figure>
      {/each}
    </div>
  {:else if page.visual === 'ranking_list'}
    {@const panel = decks[0]?.panels[decks[0].start]}
    {#if panel}
      <ol class="ranking">
        {#each panel.view.items.slice(0, 5) as item, index (item.stationId)}
          <TileRankingRow rank={index + 1} {item} view={panel.view} />
        {/each}
      </ol>
    {/if}
  {:else if page.visual === 'solo_facts'}
    {@const found = solos[0]}
    <div class="stack">
      {@render soloTile(0)}
      {#if found}
        {@const panel = found.solo.panels[0]}
        {#if panel?.item}
          <dl class="facts">
            <div>
              <dt>{i18n.t('docs.factValue')}</dt>
              <dd>{itemLabel(panel.view, panel.item, i18n.locale)}</dd>
            </div>
            <div>
              <dt>{i18n.t('docs.factReliability')}</dt>
              <dd>{#if panel.item.reliability}<ReliabilityDots level={panel.item.reliability} size={8} />{/if}</dd>
            </div>
            <div>
              <dt>{i18n.t('docs.factRank')}</dt>
              <dd>{panel.rank ?? '–'} / {panel.count}</dd>
            </div>
          </dl>
        {/if}
      {/if}
    </div>
  {:else if page.visual === 'tile_front'}
    <DocTileParts part="front" />
  {:else if page.visual === 'tile_back'}
    <DocTileParts part="back" marks={false} />
  {:else if page.visual === 'time_badges'}
    <DocTileParts part="badges" />
  {:else if page.visual === 'certified'}
    <DocTileParts part="certified" />
  {:else if page.visual === 'tile_signs'}
    <ol class="signs">
      <li><span class="number">1</span><span class="sign"><ReliabilityDots level="high" size={8} /><ReliabilityDots level="low" size={8} /></span></li>
      <li><span class="number">2</span><span class="sign stale"><Icon name="clock" size={24} /></span></li>
      <li><span class="number">3</span><span class="sign"><span class="live">{i18n.t('webcam.live')}</span></span></li>
      <li>
        <span class="number">4</span>
        <span class="sign" data-band="silver"><BadgeMedal label={bands[0] ? i18n.pick(bands[0].band.label) : 'Cru'} /></span>
      </li>
      <li><span class="number">5</span><span class="sign"><BadgeFavorite size={24} silent /></span></li>
      <li><span class="number">6</span><span class="sign"><BadgeCertified size={26} /></span></li>
    </ol>
  {/if}
</div>

<style>
  .visual {
    width: 100%;
    height: 100%;
    display: grid;
    place-items: center;
    overflow: hidden;
  }

  .stack {
    width: 100%;
    display: grid;
    gap: 12px;
  }

  .logo {
    display: grid;
    place-items: center;
  }

  /* A tile drawn at its own size (358 px wide), reduced by --s. */
  .fit {
    width: calc(358px * var(--s));
    height: calc(var(--fit-h) * var(--s));
    max-width: 100%;
    overflow: hidden;
    --fit-h: var(--tile-compact-h);
  }

  .fit.full,
  .fit.banner,
  .blank.full,
  .blank.banner {
    --fit-h: var(--tile-front-h);
  }

  .scaled {
    width: 358px;
    transform: scale(var(--s));
    transform-origin: top left;
  }

  .blank {
    width: min(100%, calc(358px * var(--s)));
    height: calc(var(--fit-h, var(--tile-compact-h)) * var(--s));
    border-radius: var(--radius-l);
    background: var(--surface-2, var(--track));
    opacity: 0.5;
  }

  .solo {
    width: 100%;
  }

  .rows,
  .names,
  .signs,
  .legend,
  .bands,
  .ranking {
    list-style: none;
    margin: 0;
    padding: 0;
    width: 100%;
  }

  .rows {
    display: grid;
    gap: 2px;
  }

  .row {
    display: flex;
    align-items: center;
    gap: 12px;
    padding: 14px 4px;
    border-bottom: 1px solid var(--glass-border);
  }

  .row-icon {
    display: grid;
    place-items: center;
    width: 36px;
    height: 36px;
    border-radius: 50%;
    background: var(--pill-bg);
    color: var(--brand);
  }

  .row-name {
    flex: 1;
    min-width: 0;
    font-weight: 650;
  }

  .row-value {
    display: grid;
    justify-items: end;
    gap: 4px;
    font-size: 1.0625rem;
  }

  .alerts {
    width: 100%;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 20px;
  }

  .legend {
    display: grid;
    gap: 10px;
    font-size: 0.875rem;
    color: var(--ink-soft);
  }

  .legend li {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  /* Rounds, like the capsule's; no alert: the faint icon colour, as a ring. */
  .swatch {
    width: 14px;
    height: 14px;
    box-sizing: border-box;
    border-radius: 999px;
    background: var(--alert-bg);
  }

  .swatch[data-alert='none'] {
    border: 2px solid var(--ink-faint);
    background: none;
  }

  .swatch[data-alert='warning'] {
    --alert-bg: var(--alert-warning-bg);
  }

  .swatch[data-alert='danger'] {
    --alert-bg: var(--alert-danger-bg);
  }

  .bands {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 8px 12px;
  }

  .bands li {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 0.8125rem;
    color: var(--ink-soft);
  }

  .band-span {
    font-variant-numeric: tabular-nums;
  }

  .swipe {
    position: relative;
    width: 100%;
    display: grid;
    place-items: center;
  }

  .finger {
    position: absolute;
    right: 18%;
    bottom: 28%;
    width: 32px;
    height: 32px;
    border-radius: 50%;
    background: color-mix(in srgb, var(--ink) 70%, transparent);
    box-shadow: 0 0 0 8px color-mix(in srgb, var(--ink) 15%, transparent);
    opacity: 0;
    animation: finger 2.6s ease-in-out infinite;
    pointer-events: none;
  }

  @keyframes finger {
    0%,
    10% {
      transform: translateX(0);
      opacity: 0;
    }

    16% {
      opacity: 0.85;
    }

    32% {
      transform: translateX(-110px);
      opacity: 0.85;
    }

    38%,
    100% {
      transform: translateX(-110px);
      opacity: 0;
    }
  }

  .favorites {
    display: grid;
    justify-items: center;
    gap: 20px;
  }

  .big-star {
    color: var(--favorite);
  }

  .big-star :global(svg) {
    fill: currentColor;
  }

  .names {
    display: grid;
    gap: 10px;
    justify-items: center;
    font-size: 1.125rem;
    font-weight: 650;
  }

  .names li {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .signs {
    display: grid;
    gap: 12px;
  }

  /* Six signs in two columns: they fit the small box above their six steps. */
  .tile_signs .signs {
    grid-template-columns: repeat(2, max-content);
    column-gap: 48px;
    row-gap: 16px;
  }

  .signs.grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }

  .signs li {
    display: flex;
    align-items: center;
    gap: 16px;
    color: var(--brand);
  }

  .signs.grid li {
    flex-direction: column;
    justify-content: center;
    gap: 8px;
    height: 96px;
    border-radius: var(--radius-l);
    background: var(--pill-bg);
  }

  .number {
    display: grid;
    place-items: center;
    flex: none;
    width: 26px;
    height: 26px;
    border-radius: 50%;
    background: var(--brand);
    color: var(--on-brand, #fff);
    font-size: 0.8125rem;
    font-weight: 700;
  }

  .sign {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 40px;
  }

  .stale {
    color: var(--stale-mark);
  }

  .live {
    padding: 3px 8px;
    border-radius: 6px;
    background: var(--live-bg);
    color: var(--on-live);
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

  .named {
    margin: 0;
    display: grid;
    gap: 6px;
    justify-items: center;
  }

  figcaption {
    font-size: 0.8125rem;
    font-weight: 600;
    color: var(--ink-soft);
  }

  .formats {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px 10px;
    justify-items: center;
  }

  .formats .named.compact {
    grid-column: 1 / -1;
  }

  .ranking {
    display: grid;
    gap: 4px;
  }

  .facts {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 8px;
    margin: 0;
  }

  .facts div {
    display: grid;
    gap: 6px;
    padding: 12px;
    border-radius: 16px;
    background: var(--pill-bg);
  }

  dt {
    font-size: 0.75rem;
    color: var(--ink-soft);
  }

  dd {
    margin: 0;
    font-weight: 700;
  }

  @media (prefers-reduced-motion: reduce) {
    .finger {
      animation: none;
    }
  }
</style>
