<!--
  The reach of the Spot page in one glass pill ("Toulouse · ≤ 3 h") and one
  menu (AppMenu.svelte) in two parts: "Point de départ" ("Autour de moi",
  the device's position asked on demand and kept in memory only, then the
  cities of config/layout.yaml `spot.origins`), then the longest drive as a
  grid of `spot.radius_options` (1 h to 8 h, preference `drive`). The menu
  stays open while choosing; "Voir N stations" folds it back.
-->
<script lang="ts">
  import { layout } from '../lib/config';
  import { i18n } from '../lib/i18n/i18n.svelte';
  import AppMenu from './AppMenu.svelte';
  import AppMenuOption from './AppMenuOption.svelte';
  import Icon from './Icon.svelte';

  let {
    origin,
    placeName,
    locating = false,
    minutes,
    options,
    text,
    count,
    onorigin,
    onradius,
  }: {
    /** The starting point: an origin id or `here`. */
    origin: string;
    /** Its name. */
    placeName: string;
    locating?: boolean;
    /** The longest drive chosen (minutes). */
    minutes: number;
    /** The choices (minutes, increasing); none: no drive part. */
    options: readonly number[];
    /** A drive written out ("3 h", "1 h 30"). */
    text: (minutes: number) => string;
    /** Resorts within reach with these choices. */
    count: number;
    /** Called with an origin id or `here`. */
    onorigin: (id: string) => void;
    onradius: (minutes: number) => void;
  } = $props();

  const uid = $props.id();
  const origins = layout.spot?.origins ?? [];
  const shown = $derived(locating ? i18n.t('spot.locating') : placeName);
  const time = $derived(text(minutes));
</script>

<AppMenu
  label={i18n.t('spot.reachOpen', { place: placeName, time })}
  heading={i18n.t('spot.place')}
  size="medium"
  width={300}
>
  {#snippet pill()}
    <Icon name="pin" size={17} class="reach-pin" />
    <span class="reach-text">{shown}</span>
    <span class="reach-time" aria-hidden="true">· {i18n.t('spot.radiusShort', { time })}</span>
  {/snippet}
  {#snippet children()}
    <AppMenuOption
      name={i18n.t('spot.here')}
      hint={i18n.t(locating ? 'spot.locating' : 'spot.hereHint')}
      pressed={origin === 'here'}
      busy={locating}
      onclick={() => onorigin('here')}
    >
      {#snippet lead()}<Icon name="locate" size={18} />{/snippet}
    </AppMenuOption>
    <p class="part">{i18n.t('spot.cities')}</p>
    {#each origins as o (o.id)}
      <AppMenuOption
        name={i18n.pick(o.name)}
        pressed={origin === o.id}
        dense
        onclick={() => {
          if (o.id !== origin) onorigin(o.id);
        }}
      />
    {/each}
    {#if options.length}
      <p class="part" id="{uid}-drive">{i18n.t('spot.radiusHeading')}</p>
      <div class="times" role="group" aria-labelledby="{uid}-drive">
        {#each options as option (option)}
          <button
            type="button"
            class="time"
            aria-pressed={option === minutes}
            aria-label={i18n.t('spot.radius', { time: text(option) })}
            onclick={() => {
              if (option !== minutes) onradius(option);
            }}
          >
            {text(option)}
          </button>
        {/each}
      </div>
    {/if}
  {/snippet}
  {#snippet foot(close)}
    <button type="button" class="done" onclick={close}>
      {i18n.t(count === 1 ? 'spot.showOne' : 'spot.showMany', { n: String(count) })}
    </button>
  {/snippet}
</AppMenu>

<style>
  .reach-text {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .reach-time {
    flex: none;
    color: var(--ink-soft);
  }

  :global(.reach-pin) {
    flex: none;
    color: var(--brand);
  }

  .part {
    margin: 6px 0 0;
    padding: 10px 12px 6px;
    border-top: 1px solid var(--line);
    font-size: 0.8125rem;
    font-weight: 600;
    color: var(--ink-soft);
  }

  .times {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    gap: 6px;
    padding: 2px 4px 6px;
  }

  .time {
    min-height: 2.75rem;
    border: 1px solid var(--line);
    border-radius: 12px;
    background: var(--menu-row);
    color: var(--ink);
    font: inherit;
    font-size: 0.875rem;
    font-weight: 700;
    cursor: pointer;
  }

  .time[aria-pressed='true'] {
    border-color: transparent;
    background: var(--brand);
    color: var(--on-brand);
  }

  .done {
    margin: 6px 4px 2px;
    min-height: 2.75rem;
    border: 0;
    border-radius: 999px;
    background: var(--brand);
    color: var(--on-brand);
    font: inherit;
    font-size: 0.9375rem;
    font-weight: 700;
    cursor: pointer;
  }

  .time:focus-visible,
  .done:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: 2px;
  }
</style>
