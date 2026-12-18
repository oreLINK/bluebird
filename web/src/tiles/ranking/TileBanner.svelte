<!--
  Tile format `banner`: a betting-app style card for one KPI, on a TileFlip.
  Front:
    1. Banner: the tile photo or an illustration (`visual`), with the "?"
       button, and in the top left corner, stacked: the time badge
       ("Demain | Matin", BadgeTime.svelte), then the LIVE webcam link
       (`webcam` rule), the Rewind badge or the "data from HH:MM" badge.
    2. Title, without the period (the description is on the back).
    3. The best stations as "odds buttons" (short name, percentage,
       reliability dots) with a probability bar below each. With the option
       `details`, tapping one shows its details.
    4. "See all" expands the rest of the ranking.
  Back: TileBack (what the KPI is, how it is computed, today's reliability).
  Every banner tile has the same collapsed size (--tile-* in base.css).
  Options (config/tiles.yaml):
    top:       number of odds buttons, 1–3 (default 3)
    show_odds: also show decimal odds 1/p (default false)
    details:   tapping a station shows its details (default false for now)
    scene:     illustration (snowfall, piste, offpiste, mountain); default from icon
  Tile fields: visual (scene | photo of the leading station), webcam (rule).
-->
<script lang="ts">
  import TileMedia from '../parts/TileMedia.svelte';
  import BadgeStale from '../parts/BadgeStale.svelte';
  import BadgeLive from '../parts/BadgeLive.svelte';
  import BadgeCertified from '../parts/BadgeCertified.svelte';
  import { i18n } from '../../lib/i18n/i18n.svelte';
  import { shortName } from '../../lib/kpiView';
  import TileFlip from '../parts/TileFlip.svelte';
  import TileBack from '../parts/TileBack.svelte';
  import TileOdds from './TileOdds.svelte';
  import TileRankingList from './TileRankingList.svelte';
  import type { TileProps } from '../registry';
  import BadgeRewind from '../parts/BadgeRewind.svelte';
  import BadgeTime from '../parts/BadgeTime.svelte';
  import { tileModel } from '../tileModel';

  let { tile, view, webcam = null, time = null }: TileProps = $props();

  const model = $derived(tileModel(tile, view));
  const title = $derived(i18n.pick(tile.title ?? view.kpi.name));
  /** The period in words, for screen readers (the time badge is hidden from them). */
  const period = $derived(time ? i18n.pick(time.label) : '');
  /** Longer titles ("Poudreuse sur piste") get a smaller font, on up to two lines. */
  const LONG_TITLE = 24;

  let selected = $state<string | null>(null);
  let showAll = $state(false);

  const toggle = (stationId: string) => {
    selected = selected === stationId ? null : stationId;
  };
</script>

<TileFlip labelledby="{tile.id}-title" theme={model.theme}>
  {#snippet front()}
    <header class="banner">
      <TileMedia scene={model.scene} skyline={model.skyline} photo={model.photo} />
      {#if time || webcam || model.badge || model.staleSince || view.kpi.certified}
        <span class="badge-slot">
          {#if time}<BadgeTime {time} onImage />{/if}
          {#if view.kpi.certified}<BadgeCertified size={22} onImage />{/if}
          {#if webcam}<BadgeLive live={webcam} station={shortName(view, webcam.stationId)} />{/if}
          {#if model.badge}
            <BadgeRewind label={i18n.pick(model.badge)} icon="rewind" />
          {:else if model.staleSince}
            <BadgeStale since={model.staleSince} timezone={view.timezone} />
          {/if}
        </span>
      {/if}
    </header>

    <div class="content">
      <div class="headline">
        <div class="title-row">
          <h2 id="{tile.id}-title" class:long={title.length > LONG_TITLE}>
            {title}{#if period}<span class="visually-hidden">{` ${period}`}</span>{/if}
          </h2>
        </div>
      </div>
      {#if model.items.length === 0}
        <p class="empty">{i18n.t(model.emptyMessage)}</p>
      {:else}
        <TileOdds
          tileId={tile.id}
          label={period ? `${title} ${period}` : title}
          top={model.top}
          {selected}
          onselect={toggle}
          {view}
          showOdds={model.showOdds}
          details={model.details}
        />
      {/if}
    </div>

    <div class="below">
      <TileRankingList
        tileId={tile.id}
        {view}
        top={model.top}
        rest={model.rest}
        {selected}
        onselect={toggle}
        {showAll}
        ontoggleall={() => (showAll = !showAll)}
        showOdds={model.showOdds}
        details={model.details}
        showWindow={!model.timeWindow}
      />
    </div>
  {/snippet}

  {#snippet back()}
    <TileBack {tile} {view} {time} photo={model.photo} />
  {/snippet}
</TileFlip>

<style>
  .banner {
    position: relative;
    height: var(--tile-banner-h);
    overflow: hidden;
  }

  /* top 17px: the time badge (1.375rem) is centred on the "?" button. */
  .badge-slot {
    position: absolute;
    top: 17px;
    left: 12px;
    right: 56px; /* clear of the "?" button */
    display: flex;
    flex-direction: column; /* time badge first, LIVE / Rewind / stale under it */
    align-items: flex-start;
    gap: 6px;
  }

  .content {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-content: center;
    gap: 12px;
    height: calc(var(--tile-front-h) - var(--tile-banner-h));
    padding: 14px 14px 0;
    overflow: hidden;
  }

  .headline {
    text-align: center;
  }

  h2 {
    overflow: hidden;
    font-family: var(--font-display);
    letter-spacing: var(--display-tracking);
    font-size: 1.5rem;
    font-weight: var(--display-weight);
    line-height: 1.1;
    white-space: nowrap;
    text-overflow: ellipsis;
    color: var(--tile-title, inherit);
  }

  h2.long {
    display: -webkit-box;
    font-size: 1.25rem;
    white-space: normal;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
  }

  .empty {
    text-align: center;
    font-size: 0.875rem;
    color: var(--ink-faint);
  }

  .below {
    display: grid;
    padding: 0 14px;
  }

  .below :global(.details) {
    margin-bottom: 12px;
  }

  /* Title row (the "certified" rosette sits in the corner badges). */
  .title-row {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-width: 0;
  }

  .title-row h2 {
    min-width: 0;
  }
</style>
