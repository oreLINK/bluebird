<!--
  A page of config/pages.yaml shown in a full-window sheet (AppSheet): one section per
  entry, with its paragraphs, its links and its built-in block:
    data_sources   attribution of every enabled source (config/sources.yaml)
    photo_credits  credit of every banner photo (assets/photos/credits.yaml)
    local_data     settings stored on the device, with a button to delete them
    tile_front, tile_back, time_badges, certified
                   examples of the page "Lire une tuile" (PageGuide.svelte)
    service_*      status of the last refresh (PageStatus.svelte)
  Open while the address names the page (`/<page id>/`, lib/router.svelte.ts).
-->
<script lang="ts">
  import { attributions, stationNames, type Page } from '../lib/config';
  import { i18n } from '../lib/i18n/i18n.svelte';
  import { photoCredits } from '../lib/photos';
  import { sheets } from '../lib/router.svelte';
  import PagePrivacyData from './PagePrivacyData.svelte';
  import PageStatus, { type ServiceBlock, type ServiceContext } from './PageStatus.svelte';
  import AppSheet from './AppSheet.svelte';
  import PageGuide from './PageGuide.svelte';

  let { page, service }: { page: Page; service: ServiceContext } = $props();

  /** `pyrenees/cauterets/cauterets_1` → the station name, else the file name. */
  const photoLabel = (key: string) =>
    stationNames.get(key.split('/').slice(0, 2).join('/')) ?? key.split('/').at(-1) ?? key;
</script>

<AppSheet
  id={page.id}
  title={i18n.pick(page.title)}
  open={sheets.current === page.id}
  onclose={() => sheets.close()}
>
  {#each page.sections as section (section.id)}
    <section aria-labelledby="{page.id}-{section.id}">
      <h3 id="{page.id}-{section.id}">{i18n.pick(section.title)}</h3>
      {#each section.paragraphs ?? [] as paragraph, index (index)}
        <p>{i18n.pick(paragraph)}</p>
      {/each}

      {#if section.block === 'data_sources'}
        <ul>
          {#each attributions as source (source.name + source.url)}
            <li>
              <a href={source.url} target="_blank" rel="noopener noreferrer">{source.name}</a>
              {#if source.license}<span class="muted">({source.license})</span>{/if}
            </li>
          {/each}
        </ul>
      {:else if section.block === 'photo_credits'}
        {#if photoCredits.length}
          <ul>
            {#each photoCredits as { key, credit } (key)}
              <li>
                <span>{photoLabel(key)}</span> ·
                {#if credit.url}
                  <a href={credit.url} target="_blank" rel="noopener noreferrer">{credit.author}</a>
                {:else}
                  {credit.author}
                {/if}
                {#if credit.license}<span class="muted">({credit.license})</span>{/if}
              </li>
            {/each}
          </ul>
        {:else}
          <p class="muted">{i18n.t('page.noPhotos')}</p>
        {/if}
      {:else if section.block === 'local_data'}
        <PagePrivacyData />
      {:else if section.block === 'tile_front'}
        <PageGuide part="front" />
      {:else if section.block === 'tile_back'}
        <PageGuide part="back" />
      {:else if section.block === 'time_badges'}
        <PageGuide part="badges" />
      {:else if section.block === 'certified'}
        <PageGuide part="certified" />
      {:else if section.block?.startsWith('service_')}
        <PageStatus block={section.block as ServiceBlock} context={service} />
      {/if}

      {#if section.links?.length}
        <ul class="links">
          {#each section.links as link (link.url)}
            <li>
              <a href={link.url} target="_blank" rel="noopener noreferrer">{i18n.pick(link.label)}</a>
            </li>
          {/each}
        </ul>
      {/if}
    </section>
  {/each}
</AppSheet>

<style>
  section {
    display: grid;
    gap: 8px;
    padding: 18px 0;
    border-bottom: 1px solid var(--glass-border);
  }

  section:last-child {
    border-bottom: 0;
  }

  h3 {
    font-size: 0.75rem;
    font-weight: 800;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--ink-faint);
  }

  p,
  li {
    font-size: 0.9375rem;
    line-height: 1.55;
    color: var(--ink);
  }

  ul {
    display: grid;
    gap: 4px;
    margin: 0;
    padding-left: 18px;
  }

  .links {
    list-style: none;
    padding: 0;
  }

  a {
    color: var(--link);
    font-weight: 650;
  }

  .muted {
    color: var(--ink-soft);
  }
</style>
