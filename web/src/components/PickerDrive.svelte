<!--
  The longest drive of the Spot page: a glass pill (clock, "≤ 3 h") and its
  menu (AppMenu.svelte) listing config/layout.yaml `spot.radius_options`,
  the chosen one checked; one tap chooses and folds the menu back.
-->
<script lang="ts">
  import { i18n } from '../lib/i18n/i18n.svelte';
  import AppMenu from './AppMenu.svelte';
  import AppMenuOption from './AppMenuOption.svelte';
  import Icon from './Icon.svelte';

  let {
    minutes,
    options,
    text,
    onchoose,
  }: {
    /** The longest drive chosen (minutes). */
    minutes: number;
    /** The choices (minutes, increasing). */
    options: readonly number[];
    /** A drive written out ("3 h", "1 h 30"). */
    text: (minutes: number) => string;
    onchoose: (minutes: number) => void;
  } = $props();

  const shown = $derived(text(minutes));
</script>

<AppMenu label={i18n.t('spot.radiusOpen', { time: shown })} heading={i18n.t('spot.radiusHeading')} size="medium" width={232}>
  {#snippet pill()}
    <Icon name="clock" size={16} class="drive-clock" />
    <span>{i18n.t('spot.radiusShort', { time: shown })}</span>
  {/snippet}
  {#snippet children(close)}
    {#each options as option (option)}
      <AppMenuOption
        name={i18n.t('spot.radius', { time: text(option) })}
        pressed={option === minutes}
        dense
        onclick={() => {
          if (option !== minutes) onchoose(option);
          close();
        }}
      />
    {/each}
  {/snippet}
</AppMenu>

<style>
  :global(.drive-clock) {
    flex: none;
    color: var(--brand);
  }
</style>
