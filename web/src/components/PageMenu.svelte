<!--
  The Menu view (`/menu/`, tab Menu of AppNav): the settings, then the pages
  of config/pages.yaml (`menu.pages`, each opening its full-window sheet at
  `/<page id>/`; the service status page carries the state of the last
  refresh), then the link to the source code (`menu.repository`). Replaces
  the former footer and the appearance and language buttons of the header.

  Settings apply at once and are remembered (lib/theme.svelte.ts,
  lib/i18n/i18n.svelte.ts, preference `start` of lib/lastView.ts: where the
  site opens, the Spot page by default). The rows of appearance and language
  have the ids `menu-theme` and `menu-language`, which a search result
  spotlights (App.svelte).
-->
<script lang="ts">
  import { menu, menuLinks } from '../lib/config';
  import type { ServiceStatus } from '../lib/data';
  import { i18n } from '../lib/i18n/i18n.svelte';
  import { LOCALES, LOCALE_FLAGS, LOCALE_NAMES } from '../lib/i18n/core';
  import { router } from '../lib/router.svelte';
  import { START_PAGES, type StartPage, readStartPage } from '../lib/lastView';
  import { readPref, writePref } from '../lib/prefs';
  import { STATE_ICON, statusView } from '../lib/status';
  import { THEMES, THEME_ICONS } from '../lib/theme';
  import { theme } from '../lib/theme.svelte';
  import Flag from './Flag.svelte';
  import Icon from './Icon.svelte';

  let { status, massifId, now }: { status: ServiceStatus | null; massifId: string; now: number } = $props();

  /** The page showing diamond/status.json (config/pages.yaml): its row carries the state. */
  const STATUS_PAGE = 'status';
  const THEME_LABELS = { system: 'theme.system', light: 'theme.light', dark: 'theme.dark' } as const;
  const START_LABELS = { spot: 'menu.startSpot', kpi: 'menu.startKpi', last: 'menu.startLast' } as const;
  const START_ICONS = { spot: 'compass', kpi: 'podium', last: 'clock' } as const;

  let start = $state<StartPage>(readStartPage(readPref('start')));

  function chooseStart(choice: StartPage) {
    start = choice;
    writePref('start', choice);
  }

  const uid = $props.id();
  const serviceState = $derived(status ? statusView(status, massifId, now).state : 'down');
</script>

<main class="container view menu">
  <h1 class="view-title">{i18n.t('menu.title')}</h1>

  <section aria-labelledby="{uid}-settings">
    <h2 id="{uid}-settings" class="view-heading">{i18n.t('menu.settings')}</h2>
    <div class="view-list settings">
      <div id="menu-theme" class="setting">
        <span id="{uid}-theme" class="setting-name">{i18n.t('menu.appearance')}</span>
        <div class="segments" role="group" aria-labelledby="{uid}-theme">
          {#each THEMES as choice (choice)}
            <button
              type="button"
              class="segment"
              aria-pressed={theme.choice === choice}
              onclick={() => theme.set(choice)}
            >
              <Icon name={THEME_ICONS[choice]} size={18} />
              <span>{i18n.t(THEME_LABELS[choice])}</span>
            </button>
          {/each}
        </div>
      </div>
      <div id="menu-start" class="setting">
        <span id="{uid}-start" class="setting-name">{i18n.t('menu.start')}</span>
        <div class="segments" role="group" aria-labelledby="{uid}-start">
          {#each START_PAGES as choice (choice)}
            <button type="button" class="segment" aria-pressed={start === choice} onclick={() => chooseStart(choice)}>
              <Icon name={START_ICONS[choice]} size={18} />
              <span>{i18n.t(START_LABELS[choice])}</span>
            </button>
          {/each}
        </div>
      </div>
      <div id="menu-language" class="setting">
        <span id="{uid}-language" class="setting-name">{i18n.t('menu.language')}</span>
        <div class="segments" role="group" aria-labelledby="{uid}-language">
          {#each LOCALES as locale (locale)}
            <button
              type="button"
              class="segment"
              lang={locale}
              aria-pressed={i18n.locale === locale}
              onclick={() => i18n.setLocale(locale)}
            >
              <Flag country={LOCALE_FLAGS[locale]} width={20} />
              <span>{LOCALE_NAMES[locale]}</span>
            </button>
          {/each}
        </div>
      </div>
    </div>
  </section>

  <section aria-labelledby="{uid}-pages">
    <h2 id="{uid}-pages" class="view-heading">{i18n.t('menu.pages')}</h2>
    <ul class="view-list">
      {#each menuLinks as page (page.id)}
        <li>
          <a
            class="view-row"
            href={router.href({ kind: 'page', page: page.id })}
            onclick={(event) => router.follow(event, { kind: 'page', page: page.id })}
          >
            <span class="page-title">{i18n.pick(page.title)}</span>
            {#if page.id === STATUS_PAGE}
              <span class="state" data-state={serviceState}><Icon name={STATE_ICON[serviceState]} size={12} /></span>
              <span class="state-text">{i18n.t(`state.${serviceState}`)}</span>
            {/if}
            <Icon name="chevron-right" size={18} class="row-chevron" />
          </a>
        </li>
      {/each}
    </ul>
  </section>

  <a class="github" href={menu.repository} target="_blank" rel="noopener noreferrer">
    <Icon name="github" size={22} />
    {i18n.t('menu.github')}
  </a>
</main>

<style>
  .menu {
    max-width: 620px;
  }

  .settings {
    display: grid;
    gap: 16px;
    padding: 16px;
  }

  .setting {
    display: grid;
    gap: 8px;
    border-radius: var(--radius-m);
  }

  .setting-name {
    font-weight: 600;
  }

  .segments {
    display: grid;
    grid-template-columns: repeat(3, minmax(0, 1fr));
    gap: 4px;
    padding: 4px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--ink) 6%, transparent);
  }

  .segment {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    min-width: 0;
    height: 2.75rem;
    padding: 0 8px;
    border: 0;
    border-radius: 999px;
    background: none;
    color: var(--ink);
    font: inherit;
    font-size: 0.875rem;
    font-weight: 600;
    cursor: pointer;
    transition: background 0.2s ease;
  }

  .segment span:last-child {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .segment :global(svg),
  .segment :global(.flag) {
    flex: none;
  }

  .segment[aria-pressed='true'] {
    background: var(--brand);
    color: var(--on-brand);
  }

  .segment:focus-visible,
  .github:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: 2px;
  }

  .page-title {
    flex: 1;
    min-width: 0;
  }

  .state {
    display: inline-grid;
    place-items: center;
    flex: none;
    width: 18px;
    height: 18px;
    border-radius: 50%;
  }

  .state-text {
    color: var(--ink-soft);
    font-size: 0.8125rem;
  }

  .state[data-state='ok'] {
    background: var(--state-ok-bg);
    color: var(--state-ok-ink);
  }

  .state[data-state='partial'] {
    background: var(--state-partial-bg);
    color: var(--state-partial-ink);
  }

  .state[data-state='stale'] {
    background: var(--state-stale-bg);
    color: var(--state-stale-ink);
  }

  .state[data-state='down'] {
    background: var(--state-down-bg);
    color: var(--state-down-ink);
  }

  .view-row :global(.row-chevron) {
    flex: none;
    color: var(--ink-faint);
  }

  .github {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    min-height: 44px;
    color: var(--ink-soft);
    font-size: 0.875rem;
    text-decoration: none;
  }

  @media (hover: hover) {
    .github:hover {
      color: var(--ink);
    }
  }
</style>
