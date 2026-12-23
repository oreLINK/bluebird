<!--
  A card of a Spot page row (components/PageSpot.svelte): one resort, its
  photo behind everything under a shade (`--spot-shade`), its rank (none
  when its big rank number covers its corner, `ranked`) and driving time on
  top, then its name, the row's KPI, the value (in the metal of its band
  and with its medal for a toned band, the Millésime), the sentence of the
  value (`verdicts`, two lines at most) and the reliability dots. The
  families of its alerts at a danger (`dangers`) are red rounds under the
  driving time. The whole card is a link to the resort's page (lib/spot.ts
  `SpotCard`, TILES.md "Spot cards").
-->
<script lang="ts">
  import Icon from '../../components/Icon.svelte';
  import { massifs, placeRoute } from '../../lib/config';
  import type { Kpi } from '../../lib/generated/kpis';
  import { i18n } from '../../lib/i18n/i18n.svelte';
  import { itemLabel, itemNote, shortName } from '../../lib/kpiView';
  import { favorites } from '../../lib/favorites.svelte';
  import BadgeFavorite from '../parts/BadgeFavorite.svelte';
  import { tilePhoto } from '../../lib/photos';
  import { router } from '../../lib/router.svelte';
  import type { AlertFamily } from '../../lib/generated/layout';
  import type { SpotCard } from '../../lib/spot';
  import AlertIcons from '../alerts/AlertIcons.svelte';
  import ReliabilityDots from '../parts/ReliabilityDots.svelte';
  import TileMedia from '../parts/TileMedia.svelte';
  import TileValue from '../parts/TileValue.svelte';
  import TileMarquee from '../parts/TileMarquee.svelte';

  let {
    card,
    kpi,
    icon,
    drive,
    dangers = [],
    beyond = false,
    ranked = false,
  }: {
    card: SpotCard;
    kpi: Kpi;
    /** Icon of the row (config/layout.yaml `spot.sections`). */
    icon: string;
    /** The driving time, written out ("2 h 20"). */
    drive: string;
    /** The alert families of the resort at a danger (lib/alerts.ts `dangersOf`). */
    dangers?: readonly AlertFamily[];
    /** Further than the longest drive chosen (a favourite): the drive chip in orange. */
    beyond?: boolean;
    /** Under a big rank number (a top row, TileSpotRank.svelte): no rank chip. */
    ranked?: boolean;
  } = $props();

  const favorite = $derived(favorites.has(card.massifId, card.stationId));

  const route = $derived(placeRoute(card.massifId, card.stationId));
  const photo = $derived(tilePhoto('leader', card.massifId, card.stationId));
  const skyline = $derived(massifs.find((m) => m.id === card.massifId)?.skyline ?? []);
  const name = $derived(shortName(card.view, card.stationId));
  const value = $derived(itemLabel(card.view, card.item, i18n.locale));
  const medal = $derived(card.item.tone ? itemNote(card.item, i18n.locale) : '');
  const label = $derived(
    i18n.t('spot.card', {
      rank: String(card.rank),
      name,
      kpi: i18n.pick(kpi.name),
      value: medal ? `${value} (${medal})` : value,
      drive: i18n.t('spot.drive', { time: drive }),
    }) +
      (beyond ? `, ${i18n.t('spot.beyond')}` : '') +
      (favorite ? `, ${i18n.t('favorites.mark')}` : '') +
      dangerText(dangers),
  );

  function dangerText(families: readonly AlertFamily[]): string {
    if (families.length === 0) return '';
    return ` ${i18n.t('alerts.dangers', { names: families.map((f) => i18n.pick(f.name)).join(', ') })}`;
  }
</script>

<a class="spot" href={router.href(route)} onclick={(event) => router.follow(event, route)} aria-label={label}>
  <div class="media" aria-hidden="true">
    <TileMedia scene="mountain" {skyline} {photo} />
    <div class="shade"></div>
  </div>
  <div class="body" aria-hidden="true">
    <div class="top">
      {#if !ranked}<span class="rank">{card.rank}</span>{/if}
      <span class="side">
        <span class="chip" class:beyond><Icon name="car" size={14} />{drive}</span>
        <AlertIcons families={dangers} />
      </span>
    </div>
    <div class="bottom">
      <span class="name-line"><span class="name"><TileMarquee text={name} /></span>{#if favorite}<BadgeFavorite size={15} silent />{/if}</span>
      <span class="kpi"><Icon name={icon} size={14} />{i18n.pick(kpi.name)}</span>
      <span class="score" data-band={card.item.tone}>
        <span class="value"><TileValue label={value} /></span>
        {#if medal}<span class="medal">{medal}</span>{/if}
      </span>
      {#if card.verdict}<span class="verdict">{i18n.pick(card.verdict)}</span>{/if}
      {#if card.item.reliability}<ReliabilityDots level={card.item.reliability} />{/if}
    </div>
  </div>
</a>

<style>
  .spot {
    position: relative;
    display: block;
    height: var(--tile-spot-h);
    overflow: hidden;
    border: 1px solid var(--glass-edge);
    border-radius: var(--radius-l);
    background: var(--surface-2);
    color: var(--on-image);
    text-decoration: none;
    box-shadow: var(--nav-shadow);
    -webkit-tap-highlight-color: transparent;
    transition: transform 0.35s var(--ease-spring);
    /* Marks drawn on a photo use the text colour (CONTEXT.md §8 "Dots on a photo"). */
    --dot-on: currentColor;
    --dot-off: color-mix(in srgb, currentColor 35%, transparent);
  }

  .spot:active {
    transform: scale(0.98);
  }

  .spot:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: 3px;
  }

  .media,
  .shade {
    position: absolute;
    inset: 0;
  }

  .shade {
    background: var(--spot-shade);
  }

  .body {
    position: relative;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    height: 100%;
    padding: 12px 14px 14px;
    text-shadow: var(--image-text-shadow);
  }

  .top {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 8px;
  }

  .side {
    display: flex;
    margin-left: auto;
    flex-direction: column;
    align-items: flex-end;
    gap: 6px;
    min-width: 0;
  }

  .rank,
  .chip {
    border: 1px solid var(--podium-glass-edge);
    background: var(--podium-glass-solid);
    text-shadow: none;
  }

  .rank {
    display: grid;
    place-items: center;
    width: 1.75rem;
    height: 1.75rem;
    border-radius: 999px;
    font-size: 0.8125rem;
    font-weight: 700;
  }

  .chip {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    height: 1.625rem;
    padding: 0 9px;
    border-radius: 999px;
    font-size: 0.75rem;
    font-weight: 600;
    white-space: nowrap;
  }

  .bottom {
    display: flex;
    flex-direction: column;
    gap: 4px;
    min-width: 0;
  }

  .name-line {
    display: flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
    --favorite-mark: var(--favorite-on-image);
  }

  .chip.beyond {
    color: var(--favorite-on-image);
  }

  .name {
    overflow: hidden;
    font-size: 1.0625rem;
    font-weight: 700;
    line-height: 1.25;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .kpi {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    min-width: 0;
    overflow: hidden;
    font-size: 0.75rem;
    font-weight: 600;
    opacity: 0.85;
    white-space: nowrap;
  }

  .score {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 2.5rem;
  }

  .value {
    font-family: var(--font-display);
    font-size: 2.125rem;
    font-weight: var(--display-weight);
    letter-spacing: var(--display-tracking);
    line-height: 1.05;
    white-space: nowrap;
    --value-unit-size: 0.36em;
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

  /* The band's name on a medal, the photo colours (TILES.md §9 "Medal tones"). */
  .medal {
    min-width: 0;
    overflow: hidden;
    padding: 3px 7px;
    border: 1px solid var(--band-medal-edge);
    border-radius: 999px;
    background: var(--band-medal);
    box-shadow: var(--band-medal-shadow);
    color: var(--band-medal-ink);
    font-size: 0.625rem;
    font-weight: 700;
    letter-spacing: 0.04em;
    line-height: 1.3;
    text-overflow: ellipsis;
    text-shadow: none;
    text-transform: uppercase;
    white-space: nowrap;
  }

  .verdict {
    display: -webkit-box;
    min-height: 2.6em;
    overflow: hidden;
    font-size: 0.8125rem;
    font-weight: 600;
    line-height: 1.3;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
    line-clamp: 2;
  }

  @media (prefers-reduced-motion: reduce) {
    .spot {
      transition: none;
    }
  }
</style>
