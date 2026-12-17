<!--
  Station search, opened by the magnifier of the header: a field and the
  matching resorts of every massif (lib/stationPage.ts `searchStations`:
  accents, case and hyphens ignored), each with its flag(s) and its zone,
  as real links to its station page (lib/routes.ts). Enter opens the first
  result. Same frame as the header popups (ChoicePopup.svelte): blurred,
  inert page behind (App.svelte), no scroll, Escape or the backdrop closes,
  focus back to the magnifier.
-->
<script lang="ts">
  import { prefersReducedMotion } from 'svelte/motion';
  import { fade, scale } from 'svelte/transition';
  import { type SiteStation, massifs, stationFlags } from '../lib/config';
  import { i18n } from '../lib/i18n/i18n.svelte';
  import { router } from '../lib/router.svelte';
  import type { Route } from '../lib/routes';
  import { lockScroll, unlockScroll } from '../lib/scrollLock';
  import { searchStations } from '../lib/stationPage';
  import CountryFlag from './CountryFlag.svelte';
  import Icon from './Icon.svelte';

  let { open, onclose, stations }: { open: boolean; onclose: () => void; stations: SiteStation[] } =
    $props();

  let query = $state('');
  let input = $state<HTMLInputElement>();
  const duration = $derived(prefersReducedMotion.current ? 0 : 180);
  const results = $derived(searchStations(query, stations, i18n.locale));
  const routeOf = (s: SiteStation): Route => ({ kind: 'station', massif: s.massifId, station: s.id });

  /** Zone (département, region) of a resort, else its massif. */
  function placeOf(station: SiteStation): string {
    const massif = massifs.find((m) => m.id === station.massifId);
    const zone = massif?.zones?.find((z) => z.id === station.zone);
    return i18n.pick(zone?.name ?? massif?.name ?? { fr: '', en: '', es: '' });
  }

  let opener: HTMLElement | null = null;

  // Before the DOM update: the page becomes inert and blurs the opener (CONTEXT.md §8).
  $effect.pre(() => {
    if (open) opener = document.activeElement as HTMLElement | null;
  });

  $effect(() => {
    if (!open) return;
    query = '';
    lockScroll();
    input?.focus();
    return () => {
      unlockScroll();
      const target = opener;
      requestAnimationFrame(() => target?.focus({ preventScroll: true }));
    };
  });

  function onkeydown(event: KeyboardEvent) {
    if (open && event.key === 'Escape') {
      event.preventDefault();
      onclose();
    }
  }

  function go(event: MouseEvent, station: SiteStation) {
    router.follow(event, routeOf(station));
    if (event.defaultPrevented) onclose();
  }

  function submit(event: SubmitEvent) {
    event.preventDefault();
    const first = results[0];
    if (!first) return;
    onclose();
    router.go(routeOf(first));
  }
</script>

<svelte:window {onkeydown} />

{#if open}
  <div class="backdrop" transition:fade={{ duration }} onclick={onclose} aria-hidden="true"></div>
  <div
    class="popup"
    role="dialog"
    aria-modal="true"
    aria-labelledby="station-search-title"
    transition:scale={{ start: 0.96, duration, opacity: 0 }}
  >
    <header class="head">
      <h2 id="station-search-title"><Icon name="search" size={18} />{i18n.t('search.title')}</h2>
      <button type="button" class="close" aria-label={i18n.t('search.close')} onclick={onclose}>
        <Icon name="close" size={20} />
      </button>
    </header>
    <form role="search" onsubmit={submit}>
      <label class="field">
        <span class="visually-hidden">{i18n.t('search.label')}</span>
        <Icon name="search" size={18} />
        <input
          bind:this={input}
          bind:value={query}
          type="search"
          enterkeyhint="go"
          autocomplete="off"
          spellcheck="false"
          placeholder={i18n.t('search.placeholder')}
          aria-controls="station-search-results"
        />
      </label>
    </form>
    <p class="visually-hidden" role="status">{i18n.t('search.count', { count: results.length })}</p>
    {#if results.length === 0}
      <p class="empty">{i18n.t('search.empty')}</p>
    {:else}
      <ul id="station-search-results">
        {#each results as station (`${station.massifId}/${station.id}`)}
          <li>
            <a class="result" href={router.href(routeOf(station))} onclick={(event) => go(event, station)}>
              <span class="flags">
                {#each stationFlags(station) as country (country)}<CountryFlag {country} width={22} />{/each}
              </span>
              <span class="names">
                <span class="name">{station.shortName}</span>
                <span class="place">{placeOf(station)}</span>
              </span>
              <Icon name="chevron-right" size={18} class="go" />
            </a>
          </li>
        {/each}
      </ul>
    {/if}
  </div>
{/if}

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    z-index: 40;
    background: var(--scrim);
    -webkit-backdrop-filter: blur(14px) saturate(120%);
    backdrop-filter: blur(14px) saturate(120%);
  }

  .popup {
    position: fixed;
    top: calc(env(safe-area-inset-top) + 62px);
    left: 50%;
    z-index: 41;
    display: grid;
    grid-template-rows: auto auto minmax(0, 1fr);
    gap: 12px;
    width: min(420px, calc(100vw - 2 * var(--gutter)));
    max-height: calc(100dvh - env(safe-area-inset-top) - 84px);
    padding: 14px;
    box-sizing: border-box;
    border-radius: var(--radius-l);
    border: 1px solid var(--line);
    background: var(--surface);
    box-shadow: 0 18px 40px -18px rgba(4, 14, 32, 0.55);
    transform: translateX(-50%);
    transform-origin: top center;
  }

  .head {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }

  h2 {
    display: flex;
    align-items: center;
    gap: 8px;
    margin: 0;
    font-family: var(--font-display);
    letter-spacing: var(--display-tracking);
    font-size: 1.5rem;
    font-weight: var(--display-weight);
    color: var(--brand);
  }

  .close {
    display: grid;
    place-items: center;
    width: 44px;
    height: 44px;
    border-radius: var(--radius-s);
    border: 1px solid var(--line);
    background: var(--surface);
    color: var(--ink);
    cursor: pointer;
  }

  .field {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 3rem;
    padding: 0 14px;
    border-radius: var(--radius-m);
    border: 1px solid var(--line);
    background: var(--surface-2);
    color: var(--ink-soft);
  }

  .field:focus-within {
    outline: 3px solid var(--focus);
    outline-offset: 2px;
  }

  input {
    flex: 1;
    min-width: 0;
    border: 0;
    outline: 0;
    background: none;
    color: var(--ink);
    font: inherit;
    /* 16px at least: iOS zooms into smaller fields. */
    font-size: 1rem;
  }

  input::placeholder {
    color: var(--ink-faint);
  }

  ul {
    display: grid;
    gap: 6px;
    margin: 0;
    padding: 0 2px 2px;
    overflow-y: auto;
    overscroll-behavior: contain;
    list-style: none;
  }

  .result {
    display: flex;
    align-items: center;
    gap: 12px;
    min-height: 3.25rem;
    padding: 6px 12px;
    border-radius: var(--radius-m);
    border: 1px solid var(--line);
    background: var(--surface-2);
    color: var(--ink);
    text-decoration: none;
  }

  .result:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: 2px;
  }

  .flags {
    display: flex;
    gap: 4px;
  }

  .names {
    display: grid;
    flex: 1;
    min-width: 0;
  }

  .name {
    font-weight: 650;
  }

  .place {
    font-size: 0.8125rem;
    color: var(--ink-soft);
  }

  .result :global(.go) {
    flex: none;
    color: var(--ink-faint);
  }

  .empty {
    padding: 8px 4px;
    color: var(--ink-soft);
  }

  @media (prefers-reduced-transparency: reduce) {
    .backdrop {
      background: var(--scrim-solid);
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
    }
  }
</style>
