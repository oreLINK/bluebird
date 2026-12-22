<!--
  "Ton spot du jour", first on the Spot page (components/PageSpot.svelte):
  the resort with the best value of the hero's KPI within reach once the
  drive is counted (lib/spot.ts `spotHero`). Its photo fills the card under
  a shade; on it the eyebrow, the name, the value in the metal of its band
  with its medal, the sentence, chips explaining the choice (values of the
  `reasons` KPIs, the driving time), one line saying how it was chosen and
  "Voir la station". The whole card is a link to the resort's page.
-->
<script lang="ts">
  import Icon from '../../components/Icon.svelte';
  import { massifs, placeRoute } from '../../lib/config';
  import { i18n } from '../../lib/i18n/i18n.svelte';
  import { itemLabel, itemNote, shortName } from '../../lib/kpiView';
  import { favorites } from '../../lib/favorites.svelte';
  import BadgeFavorite from '../parts/BadgeFavorite.svelte';
  import { tilePhoto } from '../../lib/photos';
  import { router } from '../../lib/router.svelte';
  import type { AlertFamily } from '../../lib/generated/layout';
  import type { SpotHeroCard } from '../../lib/spot';
  import AlertIcons from '../alerts/AlertIcons.svelte';
  import TileMedia from '../parts/TileMedia.svelte';
  import TileValue from '../parts/TileValue.svelte';

  let {
    hero,
    eyebrow,
    why,
    drive,
    iconOf,
    dangers = [],
  }: {
    hero: SpotHeroCard;
    /** "Ton spot du jour" or "Ton spot de demain". */
    eyebrow: string;
    /** How the resort was chosen. */
    why: string;
    /** The driving time, written out. */
    drive: string;
    /** The icon of a KPI on the page (its row's). */
    iconOf: (kpiId: string) => string;
    /** The alert families of the resort at a danger (lib/alerts.ts `dangersOf`). */
    dangers?: readonly AlertFamily[];
  } = $props();

  const uid = $props.id();
  const card = $derived(hero.card);
  const route = $derived(placeRoute(card.massifId, card.stationId));
  const photo = $derived(tilePhoto('leader', card.massifId, card.stationId));
  const skyline = $derived(massifs.find((m) => m.id === card.massifId)?.skyline ?? []);
  const value = $derived(itemLabel(card.view, card.item, i18n.locale));
  const medal = $derived(card.item.tone ? itemNote(card.item, i18n.locale) : '');
</script>

<a
  class="hero"
  href={router.href(route)}
  onclick={(event) => router.follow(event, route)}
  aria-labelledby="{uid}-eyebrow {uid}-name {uid}-value {uid}-verdict {uid}-dangers"
>
  <div class="media" aria-hidden="true">
    <TileMedia scene="mountain" {skyline} {photo} />
    <div class="shade"></div>
  </div>
  <div class="body">
    <div class="head">
      <span class="eyebrow" id="{uid}-eyebrow"><Icon name="compass" size={14} />{eyebrow}</span>
      <AlertIcons families={dangers} />
      {#if dangers.length}
        <span class="visually-hidden" id="{uid}-dangers">
          {i18n.t('alerts.dangers', { names: dangers.map((f) => i18n.pick(f.name)).join(', ') })}
        </span>
      {/if}
    </div>
    <div class="main">
      <h2 class="name" id="{uid}-name">
        {shortName(card.view, card.stationId)}{#if favorites.has(card.massifId, card.stationId)}<BadgeFavorite size={20} />{/if}
      </h2>
      <p class="score" id="{uid}-value" data-band={card.item.tone}>
        <span class="visually-hidden">{`${i18n.pick(hero.kpi.name)} `}</span>
        <span class="value"><TileValue label={value} /></span>
        {#if medal}<span class="medal">{medal}</span>{/if}
      </p>
      {#if card.verdict}<p class="verdict" id="{uid}-verdict">{i18n.pick(card.verdict)}</p>{/if}
      <ul class="reasons">
        {#each hero.reasons as reason (reason.kpi.id)}
          <li>
            <Icon name={iconOf(reason.kpi.id)} size={14} />
            <span class="visually-hidden">{`${i18n.pick(reason.kpi.name)} `}</span>
            {itemLabel(reason.view, reason.item, i18n.locale)}
          </li>
        {/each}
        <li><Icon name="car" size={14} />{i18n.t('spot.drive', { time: drive })}</li>
      </ul>
    </div>
    <div class="foot">
      <span class="why">{why}</span>
      <span class="open" aria-hidden="true">{i18n.t('spot.open')}<Icon name="chevron-right" size={16} /></span>
    </div>
  </div>
</a>

<style>
  .hero {
    position: relative;
    display: block;
    min-height: var(--tile-spot-hero-h);
    overflow: hidden;
    border: 1px solid var(--glass-edge);
    border-radius: var(--radius-l);
    background: var(--surface-2);
    color: var(--on-image);
    text-decoration: none;
    box-shadow: var(--nav-shadow);
    -webkit-tap-highlight-color: transparent;
  }

  .hero:focus-visible {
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
    gap: 16px;
    min-height: var(--tile-spot-hero-h);
    padding: 16px 18px 18px;
    text-shadow: var(--image-text-shadow);
  }

  .eyebrow,
  .reasons li {
    border: 1px solid var(--podium-glass-edge);
    background: var(--podium-glass-solid);
    text-shadow: none;
  }

  /* The eyebrow, and the dangers of the resort on the right. */
  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 10px;
  }

  .eyebrow {
    display: inline-flex;
    align-self: flex-start;
    align-items: center;
    gap: 6px;
    height: 1.75rem;
    padding: 0 12px;
    border-radius: 999px;
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    line-height: 1.3;
    text-transform: uppercase;
  }

  /* Only the text keeps a reading width: the head and the foot reach the card's right edge. */
  .main {
    display: flex;
    flex-direction: column;
    gap: 8px;
    max-width: 40rem;
  }

  .main p {
    margin: 0;
  }

  .name {
    --favorite-mark: var(--favorite-on-image);
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin: 0;
    font-family: var(--font-display);
    font-size: 1.875rem;
    font-weight: var(--display-weight);
    letter-spacing: var(--display-tracking);
    line-height: 1.1;
    overflow-wrap: anywhere;
  }

  .score {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
  }

  .value {
    font-family: var(--font-display);
    font-size: 3.25rem;
    font-weight: var(--display-weight);
    letter-spacing: var(--display-tracking);
    line-height: 1;
    --value-unit-size: 0.3em;
  }

  .score[data-band] .value {
    background: var(--band-metal);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    filter: var(--band-metal-shadow);
    text-shadow: none;
  }

  .medal {
    padding: 4px 12px;
    border: 1px solid var(--band-medal-edge);
    border-radius: 999px;
    background: var(--band-medal);
    box-shadow: var(--band-medal-shadow);
    color: var(--band-medal-ink);
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    line-height: 1.3;
    text-shadow: none;
    text-transform: uppercase;
    white-space: nowrap;
  }

  .verdict {
    font-size: 0.9375rem;
    font-weight: 600;
    line-height: 1.35;
  }

  .reasons {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 4px 0 0;
    padding: 0;
    list-style: none;
  }

  .reasons li {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 1.875rem;
    padding: 0 11px;
    border-radius: 999px;
    font-size: 0.8125rem;
    font-weight: 600;
    white-space: nowrap;
  }

  .foot {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }

  .why {
    max-width: 22rem;
    font-size: 0.75rem;
    line-height: 1.4;
    opacity: 0.85;
  }

  /* Right-aligned, also when it wraps under the sentence (alone on its line). */
  .open {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    margin-left: auto;
    height: 2.5rem;
    padding: 0 12px 0 16px;
    border-radius: 999px;
    background: var(--spot-open-bg);
    color: var(--spot-open-ink);
    font-size: 0.875rem;
    font-weight: 700;
    text-shadow: none;
  }

  @media (min-width: 1024px) {
    .shade {
      background: var(--spot-shade-side), var(--spot-shade);
    }
  }
</style>
