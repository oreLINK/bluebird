<!--
  Built-in page block `audience_choice` (config/pages.yaml, privacy page): the
  right to object to the audience measurement. One toggle button, pressed when
  visits are not counted on this device: it writes the preference `count` =
  `off` (lib/analytics.ts `COUNT_PREF`), read by App's counter at each view,
  or removes it. Deleting the local data (block `local_data`) removes it too.
-->
<script lang="ts">
  import { COUNT_OFF, COUNT_PREF, countAllowed } from '../lib/analytics';
  import { i18n } from '../lib/i18n/i18n.svelte';
  import { readPref, removePref, writePref } from '../lib/prefs';

  let refused = $state(!countAllowed(readPref(COUNT_PREF)));

  function toggle() {
    if (refused) removePref(COUNT_PREF);
    else writePref(COUNT_PREF, COUNT_OFF);
    refused = !countAllowed(readPref(COUNT_PREF));
  }
</script>

<div class="audience-choice">
  <p class="state" role="status">
    {i18n.t(refused ? 'audience.refused' : 'audience.counted')}
  </p>
  <button type="button" class="toggle" aria-pressed={refused} onclick={toggle}>
    <span class="box" aria-hidden="true">
      {#if refused}
        <svg viewBox="0 0 16 16" width="14" height="14"><path d="M3.5 8.5l3 3 6-7" /></svg>
      {/if}
    </span>
    {i18n.t('audience.refuse')}
  </button>
</div>

<style>
  .audience-choice {
    display: grid;
    justify-items: start;
    gap: 10px;
  }

  .state {
    font-size: 0.9375rem;
    line-height: 1.55;
    color: var(--ink-soft);
  }

  .toggle {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    min-height: 2.75rem;
    padding: 8px 18px 8px 14px;
    border-radius: var(--radius-m);
    border: 1px solid var(--line);
    background: var(--surface);
    color: var(--ink);
    font-size: 0.9375rem;
    font-weight: 600;
    text-align: left;
    cursor: pointer;
  }

  .toggle[aria-pressed='true'] {
    border-color: var(--brand);
  }

  .box {
    display: grid;
    place-items: center;
    flex: none;
    width: 20px;
    height: 20px;
    border-radius: 6px;
    border: 1.5px solid var(--ink-soft);
  }

  .toggle[aria-pressed='true'] .box {
    border-color: var(--brand);
    background: var(--brand);
  }

  svg {
    fill: none;
    stroke: var(--on-brand);
    stroke-width: 2;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
