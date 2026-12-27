<!--
  The place of the KPI view: the place pill of the header's floating row
  (pin, the massif shown) and its menu (AppMenu.svelte): the massifs
  (placeGroups of lib/geoLevels.ts: under a continent heading from two
  continents with massifs), each with the flags of its resorts' countries
  after its name (massifCountries: the most resorts first) and its number
  of resorts, the one shown checked; one tap chooses it and folds the menu back. The place stops at
  the massif: ski areas and resorts are in the rankings and their pages.
-->
<script lang="ts">
  import { continents, massifs, siteStations } from '../lib/config';
  import { placeGroups } from '../lib/geoLevels';
  import { i18n } from '../lib/i18n/i18n.svelte';
  import AppMenu from './AppMenu.svelte';
  import AppMenuOption from './AppMenuOption.svelte';
  import FlagCountry from './FlagCountry.svelte';
  import Icon from './Icon.svelte';

  let {
    massifId,
    onchoose,
  }: {
    /** The massif shown. */
    massifId: string;
    /** Called with the massif chosen. */
    onchoose: (massifId: string) => void;
  } = $props();

  const groups = $derived(placeGroups(massifs, siteStations, continents, massifId));
  const shown = $derived(massifs.find((m) => m.id === massifId));
  const shownName = $derived(shown ? i18n.pick(shown.name) : '');
  const countLabel = (n: number) => (n === 1 ? i18n.t('place.one') : i18n.t('ranking.count', { count: String(n) }));
</script>

<AppMenu label={i18n.t('place.open', { place: shownName })} heading={i18n.t('place.heading')}>
  {#snippet pill()}
    <Icon name="pin" size={16} class="place-pin" />
    <span class="place-text">{shownName}</span>
  {/snippet}
  {#snippet children(close)}
    {#each groups as group (group.continent?.id ?? '')}
      {#if group.continent}<p class="continent">{i18n.pick(group.continent.name)}</p>{/if}
      {#each group.massifs as option (option.id)}
        <AppMenuOption
          name={i18n.pick(option.name)}
          hint={countLabel(option.count)}
          pressed={option.chosen}
          onclick={() => {
            if (option.id !== massifId) onchoose(option.id);
            close();
          }}
        >
          {#snippet badges()}
            <span class="flags">
              {#each option.countries as country (country)}<FlagCountry {country} width={18} />{/each}
            </span>
          {/snippet}
        </AppMenuOption>
      {/each}
    {/each}
  {/snippet}
  {#snippet foot()}
    <p class="soon">{i18n.t('place.soon')}</p>
  {/snippet}
</AppMenu>

<style>
  .place-text {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  :global(.place-pin) {
    flex: none;
    color: var(--prob-high);
  }

  .flags {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 4px;
  }

  .continent {
    margin: 0;
    padding: 10px 12px 6px;
    font-size: 0.8125rem;
    font-weight: 600;
    color: var(--ink-soft);
  }

  .soon {
    margin: 4px 0 0;
    padding: 8px 12px 6px;
    border-top: 1px solid var(--line);
    font-size: 0.8125rem;
    line-height: 1.4;
    color: var(--ink-soft);
  }
</style>
