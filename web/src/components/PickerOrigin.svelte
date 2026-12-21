<!--
  The starting point of the Spot page: a glass pill (pin, the city or
  "Autour de moi") and its menu (AppMenu.svelte). "Autour de moi" comes
  first (the device's position, asked on demand, kept in memory only),
  then the cities of config/layout.yaml `spot.origins`, the chosen one
  checked; one tap chooses and folds the menu back.
-->
<script lang="ts">
  import { layout } from '../lib/config';
  import { i18n } from '../lib/i18n/i18n.svelte';
  import AppMenu from './AppMenu.svelte';
  import AppMenuOption from './AppMenuOption.svelte';
  import Icon from './Icon.svelte';

  let {
    chosen,
    placeName,
    locating = false,
    onchoose,
  }: {
    /** The starting point: an origin id or `here`. */
    chosen: string;
    /** Its name. */
    placeName: string;
    locating?: boolean;
    /** Called with an origin id or `here`. */
    onchoose: (id: string) => void;
  } = $props();

  const origins = layout.spot?.origins ?? [];
  const shown = $derived(locating ? i18n.t('spot.locating') : placeName);
</script>

<AppMenu label="{i18n.t('spot.place')} : {placeName}" heading={i18n.t('spot.place')} size="medium" width={288}>
  {#snippet pill()}
    <Icon name="pin" size={17} class="origin-pin" />
    <span class="origin-text">{shown}</span>
  {/snippet}
  {#snippet children(close)}
    <AppMenuOption
      name={i18n.t('spot.here')}
      hint={i18n.t(locating ? 'spot.locating' : 'spot.hereHint')}
      pressed={chosen === 'here'}
      busy={locating}
      onclick={() => {
        onchoose('here');
        close();
      }}
    >
      {#snippet lead()}<Icon name="locate" size={18} />{/snippet}
    </AppMenuOption>
    <p class="cities">{i18n.t('spot.cities')}</p>
    {#each origins as origin (origin.id)}
      <AppMenuOption
        name={i18n.pick(origin.name)}
        pressed={chosen === origin.id}
        onclick={() => {
          if (origin.id !== chosen) onchoose(origin.id);
          close();
        }}
      />
    {/each}
  {/snippet}
</AppMenu>

<style>
  .origin-text {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  :global(.origin-pin) {
    flex: none;
    color: var(--brand);
  }

  .cities {
    margin: 6px 0 0;
    padding: 10px 12px 6px;
    border-top: 1px solid var(--line);
    font-size: 0.8125rem;
    font-weight: 600;
    color: var(--ink-soft);
  }
</style>
