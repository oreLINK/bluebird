<!--
  Expanded ranking tile (TILES.md §2): opened by a tap on a ranking tile
  (TileRanking.svelte, any format) in the window shared with the solo tiles
  (parts/TileExpanded.svelte: the tile grows into it and back, "?" and ×).
  Header: the tile's image (photo of the leading station or illustration)
  under a shade, the chosen place at the top ("Pyrénées › Hautes-Pyrénées"),
  then for each period the title, the leader's value, name and
  reliability, and the KPI's sentence for that value when it has one; it
  swipes through the periods like the tile (parts/tileTrack.svelte.ts,
  parts/TileArrows.svelte). Below, for the period shown: its time badge
  beside its exact date (the only time badge of the window), then the whole ranking of the chosen place (TileRankingRow.svelte, links
  to the station pages). "?" shows the explanation of the KPI
  (TileBack.svelte).
-->
<script lang="ts">
  import Icon from '../../components/Icon.svelte';
  import BadgeCertified from '../parts/BadgeCertified.svelte';
  import BadgeMedal from '../parts/BadgeMedal.svelte';
  import BadgeRewind from '../parts/BadgeRewind.svelte';
  import BadgeStale from '../parts/BadgeStale.svelte';
  import BadgeTime from '../parts/BadgeTime.svelte';
  import TileOfficialNote from '../parts/TileOfficialNote.svelte';
  import { officialIssue } from '../../lib/official';
  import ReliabilityDots from '../parts/ReliabilityDots.svelte';
  import TileArrows from '../parts/TileArrows.svelte';
  import TileBack from '../parts/TileBack.svelte';
  import TileExpanded from '../parts/TileExpanded.svelte';
  import TileMedia from '../parts/TileMedia.svelte';
  import TileValue from '../parts/TileValue.svelte';
  import { TileTrack } from '../parts/tileTrack.svelte';
  import type { Localized } from '../../lib/generated/massifs';
  import { sameInAll } from '../../lib/i18n/core';
  import { i18n } from '../../lib/i18n/i18n.svelte';
  import BadgeFavorite from '../parts/BadgeFavorite.svelte';
  import { favorites } from '../../lib/favorites.svelte';
  import { type RankItem, displayOf, itemLabel, itemNote, scaleMax, shortName, stationCount } from '../../lib/kpiView';
  import { slotWhen } from '../../lib/periods';
  import { splitValue } from '../../lib/shareImage';
  import { verdictOf } from '../../lib/stationPage';
  import type { RankingPanel } from '../registry';
  import { tileModel } from '../tileModel';
  import TileRankingRow from './TileRankingRow.svelte';
  import TileMarquee from '../parts/TileMarquee.svelte';
  import type { Kpi, Tile } from '../../lib/config';

  let {
    tile,
    panels,
    start,
    from,
    place,
    onclose,
  }: {
    tile: Tile;
    kpis: Kpi[];
    panels: RankingPanel[];
    /** Panel shown first. */
    start: number;
    /** Box of the tile it grows from (and shrinks back into). */
    from: DOMRect | null;
    /** The chosen place, level by level (massif first). */
    place: Localized[];
    onclose: () => void;
  } = $props();

  const track = new TileTrack(() => panels);
  const uid = $props.id();

  const panel = $derived(panels[Math.min(track.index, panels.length - 1)]);
  const view = $derived(panel?.view);
  /** The image and the theme of the tile it opened from. */
  const opening = $derived(panels[Math.min(start, panels.length - 1)]);
  const first = $derived(opening ? tileModel(tile, opening.view) : undefined);
  const model = $derived(view ? tileModel(tile, view) : undefined);
  const title = $derived(i18n.pick(tile.title ?? view?.kpi.name ?? sameInAll('')));
  const top = $derived(view ? scaleMax(displayOf(view.kpi)) : 0);
  const when = $derived(
    view?.kind === 'live' && view.slot ? slotWhen(view.slot, view.timezone, i18n.locale, i18n.t) : '',
  );

  const valueOf = (p: RankingPanel, item: RankItem) => itemLabel(p.view, item, i18n.locale);

  /** The leader of the panel shown, for screen readers (the headers of the others are hidden). */
  const spoken = $derived.by(() => {
    if (!panel) return '';
    const leader = panel.view.items[0];
    const period = panel.time ? ` ${i18n.pick(panel.time.label)}` : '';
    if (!leader) return `${title}${period}. ${i18n.t(model?.emptyMessage ?? 'tile.noRanking')}`;
    const verdict = verdictOf(panel.view.kpi, leader);
    return i18n.t('ranking.leader', {
      title: `${title}${period}`,
      station: shortName(panel.view, leader.stationId),
      value: valueOf(panel, leader),
      verdict: verdict ? i18n.pick(verdict) : '',
    });
  });

  // The opening panel, at once, before the first measure.
  let placed = false;
  $effect(() => {
    const el = track.el;
    if (!el) return;
    if (!placed) {
      placed = true;
      el.scrollLeft = start * el.clientWidth;
    }
    return track.observe();
  });
</script>

<TileExpanded {from} labelledby="{uid}-title" {onclose}>
  <div class="theme" data-tile-theme={first && first.theme !== 'default' ? first.theme : undefined}>
    <h2 id="{uid}-title" class="visually-hidden">{title}</h2>
    <p class="visually-hidden" aria-live="polite">{spoken}</p>

    <!-- Header: the image; the leader of each period swipes like the tile's. -->
    <div class="hero">
      {#if first}
        <div class="media" aria-hidden="true">
          <TileMedia scene={first.scene} skyline={first.skyline} photo={first.photo} />
          <div class="shade"></div>
        </div>
      {/if}
      {#if place.length > 0}
        <p class="place" data-fade>
          {#each place as name, i (i)}
            {#if i > 0}<Icon name="chevron-right" size={14} />{/if}
            {#if i === place.length - 1}<strong>{i18n.pick(name)}</strong>{:else}<span>{i18n.pick(name)}</span>{/if}
          {/each}
        </p>
      {/if}
      <div class="track" bind:this={track.el} onscroll={track.measure}>
        {#each panels as p, i (p.key)}
          {@const leader = p.view.items[0]}
          {@const verdict = verdictOf(p.view.kpi, leader)}
          <div class="panel" aria-hidden="true" inert={i !== track.index}>
            <span class="kpi" data-fade>
              {#if tile.icon}<Icon name={tile.icon} size={18} />{/if}
              <span class="name">{title}</span>
              {#if p.view.kpi.certified}<BadgeCertified size={16} onImage />{/if}
            </span>
            {#if leader}
              {@const value = splitValue(valueOf(p, leader))}
              <span class="lead" class:stacked={!!leader.step || !!leader.tone} data-fade>
                {#if leader.step}
                  <span class="level" data-scale={leader.step.tone}>
                    <span class="tabular">{value.number}<small>/{top}</small></span>
                    <span class="step">{i18n.pick(leader.step.label)}</span>
                  </span>
                {:else if leader.tone}
                  <!-- A band with a medal tone (Millésime): the value in its metal and
                       the band on its medal, as in the expanded solo tile. -->
                  <span class="rated" data-band={leader.tone}>
                    <span class="value tabular"><TileValue label={valueOf(p, leader)} /></span>
                    <BadgeMedal label={itemNote(leader, i18n.locale)} onImage />
                  </span>
                {:else}
                  <span class="value tabular">{value.number}{#if value.unit}<small>{` ${value.unit}`}</small>{/if}</span>
                {/if}
                <span class="who">
                  <span class="station"><TileMarquee text={shortName(p.view, leader.stationId)} /></span>
                  {#if favorites.has(p.view.massifId, leader.stationId)}<BadgeFavorite size={15} />{/if}
                  {#if leader.reliability}<ReliabilityDots level={leader.reliability} size={7} />{/if}
                </span>
              </span>
              {#if verdict}<span class="verdict" data-fade>{i18n.pick(verdict)}</span>{/if}
            {:else}
              <span class="empty" data-fade>{i18n.t(tileModel(tile, p.view).emptyMessage)}</span>
            {/if}
          </div>
        {/each}
      </div>
      <TileArrows {track} />
    </div>

    {#if panel && view}
      <div class="below" data-fade>
        {#if panel.time || model?.badge || model?.staleSince}
          <p class="when">
            {#if panel.time}<BadgeTime time={panel.time} />{/if}
            {#if when}<span>{when}</span>{/if}
            {#if model?.badge}
              <BadgeRewind label={i18n.pick(model.badge)} icon="rewind" />
            {:else if model?.staleSince}
              <BadgeStale since={model.staleSince} timezone={view.timezone} />
            {/if}
          </p>
        {/if}
        {#if view.kind === 'live' && view.kpi.certified}
          <TileOfficialNote
            kpi={view.kpi}
            issued={officialIssue(view.kpi, view.ranking)}
            timezone={view.timezone}
          />
        {/if}
        <h3 class="list-title">
          {i18n.t('ranking.all')}
          <span class="count">{i18n.t('ranking.count', { count: String(stationCount(view.items)) })}</span>
        </h3>
        {#if view.items.length > 0}
          <ol class="list">
            {#each view.items as item, i (item.stationId)}
              <TileRankingRow rank={i + 1} {item} {view} />
            {/each}
          </ol>
        {:else}
          <p class="none">{i18n.t(model?.emptyMessage ?? 'tile.noRanking')}</p>
        {/if}
      </div>
    {/if}
  </div>

  {#snippet explanation()}
    {#if view}<TileBack {tile} {view} time={panel?.time ?? null} photo={first?.photo ?? undefined} />{/if}
  {/snippet}
</TileExpanded>

<style>
  /* ---- Header ---- */

  .hero {
    position: relative;
    height: var(--tile-expanded-hero-h);
    overflow: hidden;
    color: var(--on-image);
    text-shadow: var(--image-text-shadow);
    --dot-on: currentColor;
    --dot-off: color-mix(in srgb, currentColor 35%, transparent);
  }

  .media {
    position: absolute;
    inset: 0;
  }

  .shade {
    position: absolute;
    inset: 0;
    background: var(--image-shade);
  }

  .place {
    position: absolute;
    top: 16px;
    left: 16px;
    z-index: 4;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    max-width: calc(100% - 140px); /* the two tool buttons */
    min-height: 2rem;
    padding: 0 12px;
    border-radius: 999px;
    background: var(--expanded-glass);
    -webkit-backdrop-filter: blur(12px) saturate(140%);
    backdrop-filter: blur(12px) saturate(140%);
    color: var(--ink);
    font-size: 0.8125rem;
    font-weight: 600;
    text-shadow: none;
    white-space: nowrap;
    overflow: hidden;
  }

  .place span {
    color: var(--ink-soft);
  }

  .place :global(svg) {
    flex: none;
  }

  .place strong {
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .track {
    position: absolute;
    inset: 0;
    display: flex;
    overflow-x: auto;
    overflow-y: hidden;
    scroll-snap-type: x mandatory;
    overscroll-behavior-x: contain;
    scrollbar-width: none;
  }

  .track::-webkit-scrollbar {
    display: none;
  }

  .panel {
    display: grid;
    align-content: end;
    justify-items: start;
    row-gap: 8px;
    flex: 0 0 100%;
    min-width: 0;
    /* Room on both sides for the edge arrows. */
    padding: 64px 30px 22px;
    scroll-snap-align: start;
  }

  .kpi {
    display: flex;
    align-items: center;
    gap: 7px;
    max-width: 100%;
    font-family: var(--font-display);
    font-size: 1.125rem;
    font-weight: var(--display-weight);
    letter-spacing: var(--display-tracking);
    line-height: 1.3;
  }

  .kpi :global(svg) {
    flex: none;
  }

  .name,
  .station {
    min-width: 0;
    max-width: 100%;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .lead {
    display: flex;
    align-items: flex-end;
    gap: 14px;
    min-width: 0;
    max-width: 100%;
  }

  .value {
    font-family: var(--font-display);
    font-size: 3.75rem;
    font-weight: var(--display-weight);
    letter-spacing: var(--display-tracking);
    line-height: 1;
    white-space: nowrap;
  }

  .value small,
  .level small {
    font-size: 0.5em;
    letter-spacing: 0;
  }

  /* A band with a `tone`: the value in its metal, as on the tile front,
     and its medal beside it. */
  .rated {
    display: flex;
    align-items: center;
    gap: 14px;
    max-width: 100%;
  }

  .rated .value {
    background: var(--band-metal);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    filter: var(--band-metal-shadow);
    text-shadow: none;
  }

  /* The level's number and name on one line, on its colour. */
  .level {
    display: flex;
    align-items: baseline;
    gap: 0.45em;
    flex: none;
    padding: 0.35rem 0.7rem;
    border-radius: var(--radius-m);
    background: var(--scale-fill, var(--scale-bg));
    color: var(--scale-ink);
    font-family: var(--font-display);
    font-size: 2.75rem;
    font-weight: var(--display-weight);
    line-height: 1;
    text-shadow: none;
  }

  .who {
    display: grid;
    justify-items: start;
    gap: 5px;
    min-width: 0;
    padding-bottom: 0.35rem;
  }

  /* A level of a scale: the level on its own line, the resort under it. */
  .lead.stacked {
    flex-direction: column;
    align-items: flex-start;
    gap: 10px;
  }

  .lead.stacked .who {
    display: flex;
    align-items: center;
    gap: 8px;
    max-width: 100%;
    padding-bottom: 0;
  }

  .station {
    font-size: 1.125rem;
    font-weight: 700;
  }

  .step {
    font-family: var(--font-display);
    font-size: 0.4em;
    white-space: nowrap;
    font-weight: var(--display-weight);
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .verdict {
    max-width: 34ch;
    font-size: 1rem;
    font-weight: 600;
    line-height: 1.35;
  }

  .empty {
    font-size: 1rem;
    font-weight: 600;
    opacity: 0.9;
  }

  .hero :global(.edge) {
    color: var(--on-image);
  }

  /* ---- Below the header ---- */

  .below {
    display: grid;
    gap: 12px;
    padding: 16px 18px 24px;
  }

  .when {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 10px;
    font-size: 0.9375rem;
    font-weight: 600;
    color: var(--ink);
  }

  .list-title {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 10px;
    margin: 4px 0 0;
    font-family: var(--font-display);
    font-size: 1.0625rem;
    font-weight: var(--display-weight);
    letter-spacing: var(--display-tracking);
    color: var(--ink);
  }

  .count {
    font-family: var(--font-sans);
    font-size: 0.8125rem;
    font-weight: 600;
    letter-spacing: 0;
    color: var(--ink-soft);
  }

  .list {
    display: grid;
    gap: 4px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .none {
    color: var(--ink-soft);
  }

  @media (prefers-reduced-transparency: reduce) {
    .place {
      background: var(--surface);
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
    }
  }
</style>
