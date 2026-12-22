<!--
  The Search view (`/search/`, the round button of the bottom bar, ⌘K / Ctrl K
  on a computer): one very large field that searches everything as you type
  (lib/search.ts: resorts, KPIs, settings, pages and their sections; case,
  accents and language ignored), results grouped by kind with the matched
  part marked. Empty, it lists the last ten results chosen (preference
  `recent`). The field asks the phone for its smallest keyboard: no
  autocorrection, capitals, spelling or suggestions bar.

  A result calls `onchoose(target)`; App.svelte goes to the right view and
  element (lib/search.ts `SearchTarget`).
-->
<script lang="ts">
  import { onMount } from 'svelte';
  import { docs, filters, kpis, massifs, pages, siteSkiAreas, siteStations } from '../lib/config';
  import { i18n } from '../lib/i18n/i18n.svelte';
  import type { MessageKey } from '../lib/i18n/core';
  import { readPref, writePref } from '../lib/prefs';
  import {
    type SearchEntry,
    type SearchKind,
    type SearchTarget,
    buildSearchIndex,
    pushRecent,
    readRecents,
    recentEntries,
    searchIndex,
  } from '../lib/search';
  import Icon from './Icon.svelte';

  let {
    onchoose,
    ontyping,
  }: {
    onchoose: (target: SearchTarget) => void;
    /** The field gained (true) or lost (false) the focus. */
    ontyping: (typing: boolean) => void;
  } = $props();

  const GROUPS: Record<SearchKind, MessageKey> = {
    station: 'search.group.station',
    kpi: 'search.group.kpi',
    setting: 'search.group.setting',
    page: 'search.group.page',
  };

  const uid = $props.id();
  const index = buildSearchIndex({ kpis, filters, stations: siteStations, massifs, pages, docs, skiAreas: siteSkiAreas });

  let query = $state('');
  let recents = $state(readRecents(readPref('recent')));
  let field = $state<HTMLInputElement>();

  const groups = $derived(searchIndex(index, query, i18n.locale));
  const count = $derived(groups.reduce((n, g) => n + g.hits.length, 0));
  const recent = $derived(recentEntries(index, recents));
  const empty = $derived(query.trim() === '');

  onMount(() => {
    field?.focus({ preventScroll: true });
    return () => ontyping(false);
  });

  function choose(entry: SearchEntry) {
    recents = pushRecent(recents, entry.key);
    writePref('recent', JSON.stringify(recents));
    field?.blur();
    onchoose(entry.target);
  }

  function clearRecents() {
    recents = [];
    writePref('recent', '[]');
    field?.focus();
  }

  function submit(event: SubmitEvent) {
    event.preventDefault();
    const first = groups[0]?.hits[0]?.entry;
    if (first) choose(first);
  }
</script>

{#snippet row(entry: SearchEntry, hit: [number, number] | null)}
  {@const label = i18n.pick(entry.label)}
  <button type="button" class="view-row result" onclick={() => choose(entry)}>
    <span class="icon"><Icon name={entry.icon} size={20} /></span>
    <span class="text">
      <span class="label">
        {#if hit}{label.slice(0, hit[0])}<mark>{label.slice(hit[0], hit[1])}</mark>{label.slice(hit[1])}{:else}{label}{/if}
      </span>
      <span class="sub">{i18n.pick(entry.sub)}</span>
    </span>
    <Icon name="chevron-right" size={18} class="row-chevron" />
  </button>
{/snippet}

<main class="container view search">
  <h1 class="view-title">{i18n.t('search.title')}</h1>

  <form role="search" onsubmit={submit}>
    <label class="field">
      <Icon name="search" size={26} />
      <span class="visually-hidden">{i18n.t('search.label')}</span>
      <input
        bind:this={field}
        bind:value={query}
        type="search"
        placeholder={i18n.t('search.placeholder')}
        autocomplete="off"
        autocorrect="off"
        autocapitalize="off"
        spellcheck="false"
        enterkeyhint="search"
        aria-describedby="{uid}-count"
        onfocus={() => ontyping(true)}
        onblur={() => ontyping(false)}
      />
      {#if !empty}
        <button
          type="button"
          class="clear"
          aria-label={i18n.t('search.clearRecent')}
          onclick={() => {
            query = '';
            field?.focus();
          }}><Icon name="close" size={20} /></button
        >
      {/if}
    </label>
  </form>
  <p id="{uid}-count" class="visually-hidden" role="status">
    {empty ? '' : i18n.t('search.count', { count })}
  </p>

  {#if empty}
    {#if recent.length}
      <section aria-labelledby="{uid}-recent">
        <div class="group-head">
          <h2 id="{uid}-recent" class="view-heading">{i18n.t('search.recent')}</h2>
          <button type="button" class="clear-recent" onclick={clearRecents}>{i18n.t('search.clearRecent')}</button>
        </div>
        <ul class="view-list">
          {#each recent as entry (entry.key)}
            <li>{@render row(entry, null)}</li>
          {/each}
        </ul>
      </section>
    {:else}
      <p class="hint">{i18n.t('search.hint')}</p>
    {/if}
  {:else if groups.length}
    {#each groups as group (group.kind)}
      <section aria-labelledby="{uid}-{group.kind}">
        <h2 id="{uid}-{group.kind}" class="view-heading">{i18n.t(GROUPS[group.kind])}</h2>
        <ul class="view-list">
          {#each group.hits as { entry, hit } (entry.key)}
            <li>{@render row(entry, hit)}</li>
          {/each}
        </ul>
      </section>
    {/each}
  {:else}
    <p class="hint">{i18n.t('search.empty', { query: query.trim() })}</p>
  {/if}
</main>

<style>
  .search {
    max-width: 760px;
  }

  .field {
    display: flex;
    align-items: center;
    gap: 12px;
    height: 4.25rem;
    padding: 0 10px 0 18px;
    border-radius: var(--radius-l);
    border: 1.5px solid var(--prob-high);
    background: var(--surface);
    box-shadow: 0 0 0 4px color-mix(in srgb, var(--prob-high) 18%, transparent);
    color: var(--prob-high);
  }

  .field :global(svg) {
    flex: none;
  }

  input {
    flex: 1;
    min-width: 0;
    height: 100%;
    border: 0;
    outline: none;
    background: none;
    color: var(--ink);
    font: inherit;
    font-size: 1.3125rem;
    font-weight: 600;
  }

  input::placeholder {
    color: var(--ink-faint);
    font-weight: 500;
  }

  /* The browser's own clear button: ours is bigger and themed. */
  input::-webkit-search-cancel-button {
    display: none;
  }

  .clear {
    display: grid;
    place-items: center;
    flex: none;
    width: 44px;
    height: 44px;
    border: 0;
    border-radius: 999px;
    background: none;
    color: var(--ink-soft);
    cursor: pointer;
  }

  .clear:focus-visible,
  .clear-recent:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: 2px;
  }

  .group-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
  }

  .clear-recent {
    min-height: 32px;
    margin-bottom: 6px;
    padding: 0 6px;
    border: 0;
    background: none;
    color: var(--link);
    font: inherit;
    font-size: 0.875rem;
    font-weight: 600;
    cursor: pointer;
  }

  .result {
    min-height: 58px;
  }

  .icon {
    display: grid;
    place-items: center;
    flex: none;
    width: 34px;
    height: 34px;
    border-radius: 11px;
    background: var(--pill-bg);
    color: var(--prob-high);
  }

  .text {
    display: grid;
    flex: 1;
    min-width: 0;
    gap: 1px;
  }

  .label,
  .sub {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .sub {
    color: var(--ink-soft);
    font-size: 0.8125rem;
  }

  mark {
    background: none;
    color: var(--link);
    font-weight: 700;
  }

  .result :global(.row-chevron) {
    flex: none;
    color: var(--ink-faint);
  }

  .hint {
    margin: 0;
    color: var(--ink-soft);
  }
</style>
