<!--
  A ranking tile (scope `ranking`, TILES.md §2), in the design of the solo
  tiles: the three formats share this component (TileFull, TileBanner and
  TileCompact render it with their format).
  Head: the title on the left (its icon, a styled title on `full`, the
  certified rosette), on the right the time badge of the period shown, then
  the LIVE webcam link or the Rewind badge; values of an earlier refresh
  put an orange clock left of the time badge (the time is in the expanded
  tile).
  Below, the periods of the KPI still to come ("panels", one per period:
  lib/periods.ts `TileDeck`) slide sideways like the solo tiles (CSS scroll
  snap, parts/tileTrack.svelte.ts): thin arrows on the edges, and when a
  day has several panels the top half jumps days (double arrows) while the
  bottom half goes through every panel (parts/TileArrows.svelte).
  Each panel is a podium: the leader's value large with its name and
  reliability dots, then the second and the third on small rows. The
  whole panel is one button: a tap opens the expanded tile
  (TileRankingExpanded.svelte) on that period, with the whole ranking and
  the "?" explanation.
    full     the image (photo of the leading station or illustration,
             TileMedia) fills the card behind everything, white text over a
             shade; the second and the third on glass rows.
    banner   the image is a band at the top (`--tile-banner-h`) holding the
             head and the leader; the second and the third below on the card.
    compact  no image, half as tall (`--tile-compact-h`, the height of a
             solo tile); a `scale` KPI fills it with the leader's level.
  The image and the colour theme come from the period the tile opens on,
  so they stay put while swiping.
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import { fade } from 'svelte/transition';
  import Icon from '../../components/Icon.svelte';
  import BadgeCertified from '../parts/BadgeCertified.svelte';
  import BadgeLive from '../parts/BadgeLive.svelte';
  import BadgeRewind from '../parts/BadgeRewind.svelte';
  import BadgeStale from '../parts/BadgeStale.svelte';
  import BadgeTime from '../parts/BadgeTime.svelte';
  import ReliabilityDots from '../parts/ReliabilityDots.svelte';
  import TileArrows from '../parts/TileArrows.svelte';
  import TileMedia from '../parts/TileMedia.svelte';
  import { TileTrack } from '../parts/tileTrack.svelte';
  import { sameInAll } from '../../lib/i18n/core';
  import { i18n } from '../../lib/i18n/i18n.svelte';
  import BadgeFavorite from '../parts/BadgeFavorite.svelte';
  import { favorites } from '../../lib/favorites.svelte';
  import { type RankItem, displayOf, fullName, itemLabel, itemNote, scaleMax, shortName } from '../../lib/kpiView';
  import { splitValue } from '../../lib/shareImage';
  import { motion } from '../../lib/transitions';
  import type { RankingPanel, TileProps } from '../registry';
  import { itemSummary } from '../summary';
  import { PODIUM, tileModel } from '../tileModel';
  import TileTitleStyled from './TileTitleStyled.svelte';
  import TileValue from '../parts/TileValue.svelte';
  import TileMarquee from '../parts/TileMarquee.svelte';

  let { format, tile, panels, start = 0, onopen }: TileProps & { format: 'full' | 'banner' | 'compact' } = $props();

  const track = new TileTrack(() => panels);
  let card = $state<HTMLElement>();

  const panel = $derived(panels[Math.min(track.index, panels.length - 1)]);
  const view = $derived(panel?.view);
  const model = $derived(view ? tileModel(tile, view) : undefined);
  /** The image and the theme: from the period the tile opens on. */
  const opening = $derived(panels[Math.min(start, panels.length - 1)]);
  const first = $derived(opening ? tileModel(tile, opening.view) : undefined);
  /** A styled title (`title_style`): editorial on `full`, emblem and edge on `banner`. */
  const styled = $derived(format !== 'compact' && !!tile.title_style);
  const title = $derived(i18n.pick(tile.title ?? view?.kpi.name ?? sameInAll('')));
  const display = $derived(view ? displayOf(view.kpi) : undefined);
  const top = $derived(display ? scaleMax(display) : 0);
  const onImage = $derived(format !== 'compact');
  /** A compact tile of a `scale` KPI takes the colour of its leader's level, like a solo tile. */
  const tone = $derived(format === 'compact' ? model?.top[0]?.step?.tone : undefined);
  /** Longer titles get a smaller font, still on one line. */
  const LONG_TITLE = 22;

  // The panel the page chose, at once; again when the filters choose another one.
  let placed: number | undefined;
  $effect(() => {
    const el = track.el;
    const at = start;
    if (!el) return;
    if (placed !== at) {
      placed = at;
      untrack(() => track.show(at));
    }
    return track.observe();
  });

  function open(i: number) {
    if (card) onopen(i, card.getBoundingClientRect());
  }

  /** The podium of a panel, for screen readers. */
  function label(p: RankingPanel): string {
    const podium = p.view.items
      .slice(0, PODIUM)
      .map((item, i) => itemSummary(p.view, item, i + 1, fullName(p.view, item.stationId), i18n))
      .join('. ');
    const name = p.time ? `${title} ${i18n.pick(p.time.label)}` : title;
    return `${i18n.t('ranking.panel', { title: name, podium: podium || i18n.t(tileModel(tile, p.view).emptyMessage) })} ${i18n.t('ranking.open')}`;
  }

  const parts = (p: RankingPanel, item: RankItem) => splitValue(itemLabel(p.view, item, i18n.locale));
</script>

{#snippet lead(p: RankingPanel, item: RankItem)}
  {@const value = parts(p, item)}
  <!-- The named band of a value (e.g. "premier cru"), under the value; not
       on compact tiles, whose height is fixed. A band with a `tone` turns
       the value into its metal and the name into a medal (TILES.md §9). -->
  {@const tier = format !== 'compact' && typeof item.note === 'object' ? itemNote(item, i18n.locale) : ''}
  <span class="lead" class:stacked={!!item.step && !tone}>
    {#if item.step}
      <span class="level" data-scale={tone ? undefined : item.step.tone}>
        <span class="tabular">{value.number}<small>/{top}</small></span>
        <span class="step">{i18n.pick(item.step.label)}</span>
      </span>
    {:else if tier}
      <span class="score" data-band={item.tone}>
        <span class="value tabular"
          >{#if item.tone}<TileValue label={itemLabel(p.view, item, i18n.locale)} />{:else}{value.number}{#if value.unit}<small>{` ${value.unit}`}</small>{/if}{/if}</span
        >
        <span class="tier">{tier}</span>
      </span>
    {:else}
      <span class="value tabular"
        >{#if item.tone}<TileValue label={itemLabel(p.view, item, i18n.locale)} />{:else}{value.number}{#if value.unit}<small>{` ${value.unit}`}</small>{/if}{/if}</span
      >
    {/if}
    <span class="who">
      <span class="who-name"
        ><span class="name"><TileMarquee text={shortName(p.view, item.stationId)} /></span
        >{#if favorites.has(p.view.massifId, item.stationId)}<BadgeFavorite size={15} />{/if}</span
      >
      {#if item.reliability}<ReliabilityDots level={item.reliability} size={7} />{/if}
    </span>
  </span>
{/snippet}

{#snippet rows(p: RankingPanel, items: RankItem[])}
  <span class="rows">
    {#each items as item, i (item.stationId)}
      <span class="row">
        <span class="rank tabular">{i + 2}</span>
        {#if item.step}<span class="chip tabular" data-scale={item.step.tone}>{parts(p, item).number}</span>{/if}
        <span class="name"><TileMarquee text={shortName(p.view, item.stationId)} /></span>
        {#if favorites.has(p.view.massifId, item.stationId)}<BadgeFavorite size={13} />{/if}
        {#if item.reliability && format !== 'compact'}<ReliabilityDots level={item.reliability} size={6} />{/if}
        <span class="row-value tabular" class:level-name={!!item.step}>{#if item.step}{i18n.pick(item.step.label)}{:else if item.tone}<TileValue label={itemLabel(p.view, item, i18n.locale)} />{:else}{itemLabel(p.view, item, i18n.locale)}{/if}</span>
      </span>
    {/each}
  </span>
{/snippet}

<section
  class="card ranking {format}"
  bind:this={card}
  aria-labelledby="{tile.id}-title"
  data-tile-theme={first && first.theme !== 'default' ? first.theme : undefined}
>
  <div class="card-body" data-scale={tone}>
    {#if onImage && first}
      <div class="media" aria-hidden="true">
        <TileMedia scene={first.scene} skyline={first.skyline} photo={first.photo} />
        <div class="shade"></div>
        {#if format === 'banner' && tile.title_style}<div class="edge-line" data-style={tile.title_style}></div>{/if}
      </div>
    {/if}

    <div class="head">
      <h2
        id="{tile.id}-title"
        class:styled={styled}
        class:long={!styled && title.length > LONG_TITLE}
      >
        {#if styled && tile.title_style && format !== 'compact'}
          <TileTitleStyled style={tile.title_style} text={title} {format} />
        {:else}
          {#if tile.icon}<Icon name={tile.icon} size={18} />{/if}
          <span class="name">{title}</span>
        {/if}
        {#if view?.kpi.certified}<BadgeCertified size={16} {onImage} />{/if}
        {#if panel?.time}<span class="visually-hidden">{` ${i18n.pick(panel.time.label)}`}</span>{/if}
      </h2>
      {#if panel && (panel.time || panel.webcam || model?.badge || model?.staleSince)}
        <div class="badges">
          {#if panel.time}
            <span class="time-row">
              {#if model?.staleSince && view}<BadgeStale since={model.staleSince} timezone={view.timezone} iconOnly />{/if}
              <span class="when">
                {#key panel.key}
                  <span class="badge" in:fade={{ duration: motion(180) }}><BadgeTime time={panel.time} {onImage} /></span>
                {/key}
              </span>
            </span>
          {/if}
          {#if panel.webcam && view}<BadgeLive live={panel.webcam} station={shortName(view, panel.webcam.stationId)} />{/if}
          {#if model?.badge}
            <BadgeRewind label={i18n.pick(model.badge)} icon="rewind" />
          {:else if model?.staleSince && view && !panel.time}
            <BadgeStale since={model.staleSince} timezone={view.timezone} iconOnly />
          {/if}
        </div>
      {/if}
    </div>

    <div class="track" bind:this={track.el} onscroll={track.measure}>
      {#each panels as p, i (p.key)}
        {@const items = p.view.items.slice(0, PODIUM)}
        <button type="button" class="panel" class:void={!items[0]} aria-label={label(p)} onclick={() => open(i)}>
          {#if items[0]}
            {#if format === 'banner'}
              <span class="band">{@render lead(p, items[0])}</span>
            {:else}
              {@render lead(p, items[0])}
            {/if}
            {@render rows(p, items.slice(1))}
          {:else}
            <span class="empty">{i18n.t(tileModel(tile, p.view).emptyMessage)}</span>
          {/if}
        </button>
      {/each}
    </div>
    <TileArrows {track} ontap={() => open(track.index)} />
  </div>
</section>

<style>
  .card-body {
    display: grid;
    grid-template-rows: auto minmax(0, 1fr);
    height: var(--tile-front-h);
    color: var(--ink);
  }

  .compact .card-body {
    height: var(--tile-compact-h);
  }

  /* On an image: white text, marks in the text colour (TILES.md §9). */
  .full .card-body {
    color: var(--on-image);
  }

  .full .card-body,
  .banner .band {
    --dot-on: currentColor;
    --dot-off: color-mix(in srgb, currentColor 35%, transparent);
    text-shadow: var(--image-text-shadow);
  }

  /* A compact tile of a scale KPI: the colour of the leader's level fills it. */
  .card-body[data-scale] {
    background: var(--scale-solo-fill, var(--scale-bg));
    color: var(--scale-ink);
    --dot-on: currentColor;
    --dot-off: color-mix(in srgb, currentColor 30%, transparent);
  }

  .media {
    position: absolute;
    inset: 0;
    z-index: 0;
  }

  .banner .media {
    bottom: auto;
    height: var(--tile-banner-h);
  }

  /* The edge of a styled banner (the "liseré"): a 6px band at the foot of the
     image, hazard stripes for danger_sign, a dawn gradient for sunrise. */
  .edge-line {
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 6px;
  }

  .edge-line[data-style='danger_sign'] {
    background: repeating-linear-gradient(-45deg, var(--title-sign-bg) 0 10px, var(--title-sign-ink) 10px 20px);
  }

  .edge-line[data-style='sunrise'] {
    background: linear-gradient(90deg, var(--title-sunrise-2), var(--title-sunrise-1) 50%, var(--prob-high));
  }

  /* Darker at the top (the head) and the bottom (the values) of the image. */
  .shade {
    position: absolute;
    inset: 0;
    background: var(--image-shade);
  }

  /* ---- Head ---- */

  .head {
    position: relative;
    z-index: 3; /* above the day swipe layer of a split track */
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
    padding: 14px 16px 0 26px;
    pointer-events: none;
  }

  .banner .head {
    color: var(--on-image);
    text-shadow: var(--image-text-shadow);
  }

  .head :global(a) {
    pointer-events: auto;
  }

  h2 {
    display: flex;
    align-items: center;
    gap: 7px;
    min-width: 0;
    min-height: 1.375rem;
    margin: 0;
    font-family: var(--font-display);
    font-size: 1.0625rem;
    font-weight: var(--display-weight);
    letter-spacing: var(--display-tracking);
    line-height: 1.3;
  }

  h2 :global(svg) {
    flex: none;
  }

  h2.long {
    font-size: 0.9375rem;
  }

  /* A styled title (`title_style`): its emblem and gradient shadow draw beyond the line box. */
  h2.styled {
    overflow: visible;
  }

  .name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .badges {
    display: flex;
    flex: none;
    flex-direction: column;
    align-items: flex-end;
    gap: 6px;
    max-width: 62%;
    text-shadow: none;
  }

  /* The old data clock, then the time badge. */
  .time-row {
    display: flex;
    align-items: center;
    gap: 6px;
  }

  /* The old and new time badges share one cell while the new one fades in. */
  .when {
    display: grid;
  }

  .badge {
    grid-area: 1 / 1;
    display: flex;
    justify-content: flex-end;
  }

  /* ---- Panels ---- */

  .track {
    position: relative;
    z-index: 1;
    display: flex;
    min-height: 0;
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
    display: flex;
    flex: 0 0 100%;
    flex-direction: column;
    justify-content: flex-end;
    gap: 12px;
    min-width: 0;
    /* Room on both sides for the edge arrows. */
    padding: 6px 26px 18px;
    border: 0;
    background: none;
    color: inherit;
    font: inherit;
    text-align: left;
    scroll-snap-align: start;
    cursor: pointer;
  }

  .panel:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: -6px;
    border-radius: var(--radius-l);
  }

  /* The band's bottom part holds the leader; the card below, the others. */
  .banner .panel {
    display: grid;
    /* A button centres a content-sized grid column: give it the full width. */
    grid-template-columns: minmax(0, 1fr);
    grid-template-rows: minmax(0, 1fr) var(--tile-banner-rows-h);
    gap: 0;
    padding: 0;
  }

  .banner .band {
    align-self: end;
    padding: 0 26px 14px;
    color: var(--on-image);
  }

  .compact .panel {
    gap: 8px;
    padding: 4px 26px 12px;
  }

  .lead {
    display: flex;
    align-items: flex-end;
    gap: 12px;
    min-width: 0;
  }

  .compact .lead {
    align-items: center;
  }

  /* A level of a scale on an image: the level (number and name) on its own
     line, the resort and its reliability under it, never all on one line. */
  .lead.stacked {
    flex-direction: column;
    align-items: flex-start;
    gap: 8px;
  }

  .lead.stacked .who {
    display: flex;
    align-items: center;
    gap: 8px;
    max-width: 100%;
    padding-bottom: 0;
  }

  .value {
    font-family: var(--font-display);
    font-size: 3.5rem;
    font-weight: var(--display-weight);
    letter-spacing: var(--display-tracking);
    line-height: 1;
    white-space: nowrap;
  }

  .banner .value {
    font-size: 3.25rem;
  }

  .compact .value {
    font-size: 2.75rem;
  }

  .value small,
  .level small {
    font-size: 0.5em;
    letter-spacing: 0;
  }

  .who {
    display: grid;
    justify-items: start;
    gap: 5px;
    min-width: 0;
    padding-bottom: 0.3rem;
  }

  .compact .who {
    padding-bottom: 0;
  }

  .who-name {
    display: flex;
    align-items: center;
    gap: 5px;
    max-width: 100%;
    min-width: 0;
  }

  .who .name {
    max-width: 100%;
    font-size: 1.0625rem;
    font-weight: 700;
  }

  /* A value with its named band under it (7,7 /10, then PREMIER CRU). It
     never shrinks, like a plain value: a long name beside it scrolls
     instead of squeezing the value against the dots and cutting the band. */
  .score {
    display: grid;
    flex: none;
    justify-items: start;
    gap: 2px;
  }

  /* The resort stays level with the value, not with the band under it. */
  .score + .who {
    padding-bottom: calc(0.3rem + 0.75rem * 1.3 + 2px);
  }

  .score[data-band] {
    gap: 4px;
  }

  .score[data-band] + .who {
    padding-bottom: calc(0.3rem + 0.75rem * 1.3 + 10px);
  }

  /* The value in the metal of its band; gradient text takes a drop-shadow,
     never a text-shadow (CONTEXT.md §8). */
  .score[data-band] .value {
    background: var(--band-metal);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    filter: var(--band-metal-shadow);
    text-shadow: none;
  }

  .score[data-band] .tier {
    padding: 3px 10px;
    border: 1px solid var(--band-medal-edge);
    border-radius: 999px;
    background: var(--band-medal);
    box-shadow: var(--band-medal-shadow);
    color: var(--band-medal-ink);
    text-shadow: none;
  }

  /* Accents of capitals need line-height >= 1.3 (CONTEXT.md §8). */
  .tier {
    max-width: 100%;
    overflow: hidden;
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    line-height: 1.3;
    text-overflow: ellipsis;
    text-transform: uppercase;
    white-space: nowrap;
  }

  .compact .who .name {
    font-size: 0.9375rem;
  }

  /* A level of an official scale: its number and its name on the colour of
     the level, on one line. */
  .level {
    display: flex;
    align-items: baseline;
    gap: 0.45em;
    flex: none;
    padding: 0.35rem 0.6rem;
    border-radius: var(--radius-m);
    background: var(--scale-fill, var(--scale-bg));
    color: var(--scale-ink);
    font-family: var(--font-display);
    font-size: 2.25rem;
    font-weight: var(--display-weight);
    line-height: 1;
    text-shadow: none;
  }

  /* On a tile already in the colour of the level: the number alone. */
  .card-body[data-scale] .level {
    padding: 0;
    background: none;
    color: inherit;
    font-size: 2.75rem;
  }

  .step {
    font-family: var(--font-display);
    font-size: 0.4em;
    white-space: nowrap;
    font-weight: var(--display-weight);
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }

  .rows {
    display: grid;
    gap: 8px;
  }

  .row {
    display: flex;
    align-items: center;
    gap: 10px;
    min-width: 0;
  }

  .row .rank {
    flex: none;
    width: 0.875rem;
    font-weight: 700;
    opacity: 0.75;
  }

  .row .name {
    flex: 1;
    font-size: 0.9375rem;
    font-weight: 600;
  }

  .row-value {
    flex: none;
    font-family: var(--font-display);
    font-size: 1.1875rem;
    font-weight: var(--display-weight);
    letter-spacing: var(--display-tracking);
  }

  .row :global(.dots) {
    flex: none;
  }

  /* `full`: glass rows on the image. */
  .full .row {
    height: 2.625rem;
    padding: 0 14px;
    border: 1px solid var(--podium-glass-edge);
    border-radius: var(--radius-m);
    background: var(--podium-glass-bg);
    color: var(--podium-glass-ink);
    text-shadow: none;
    -webkit-backdrop-filter: blur(12px) saturate(1.4);
    backdrop-filter: blur(12px) saturate(1.4);
  }

  /* `banner`: plain rows on the card, a line between them. */
  .banner .rows {
    gap: 0;
    align-content: center;
    padding: 0 26px;
  }

  .banner .row {
    height: 3rem;
    border-bottom: 1px solid var(--line);
  }

  .banner .row:last-child {
    border-bottom: 0;
  }

  /* `compact`: two short lines. */
  .compact .rows {
    gap: 3px;
  }

  .compact .row {
    gap: 8px;
    font-size: 0.8125rem;
  }

  .compact .row .name {
    font-size: 0.8125rem;
    color: var(--ink-soft);
  }

  .compact .row-value {
    font-size: 0.875rem;
  }

  .card-body[data-scale] .row .name {
    color: inherit;
  }

  /* A level among the others: a small square in its colour. */
  .chip {
    display: grid;
    flex: none;
    place-items: center;
    width: 1.25rem;
    height: 1.25rem;
    border-radius: 6px;
    background: var(--scale-fill, var(--scale-bg));
    color: var(--scale-ink);
    font-size: 0.6875rem;
    font-weight: 800;
    box-shadow: 0 0 0 1px var(--glass-edge);
    text-shadow: none;
  }

  /* The name of a level, beside its square. */
  .row-value.level-name {
    font-size: 0.75rem;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }

  /* A period without data ("Pas de données pour cette période", a day past
     the bulletin): the message centred in the room under the head, faint.
     The card keeps its height, so a swipe between days never moves the page. */
  .panel.void,
  .banner .panel.void {
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0 26px 18px;
    text-align: center;
  }

  .empty {
    font-size: 0.9375rem;
    font-weight: 600;
    opacity: 0.6;
  }

  /* On a photo the faint ink would vanish: less faint, with the image shadow. */
  .full .empty,
  .banner .empty {
    opacity: 0.85;
    text-shadow: var(--image-text-shadow);
  }

  /* Arrows on the image are white; below the band of a `banner`, in ink. */
  .full :global(.edge),
  .banner :global(.edge) {
    color: var(--on-image);
  }

  .banner :global(.edge.split) {
    color: var(--ink);
  }

  @media (prefers-reduced-transparency: reduce) {
    .full .row {
      background: var(--podium-glass-solid);
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
    }
  }
</style>
