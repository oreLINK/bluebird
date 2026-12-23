<!--
  The official notice of a `certified` KPI in the expanded tiles (solo and
  ranking), under the date of the period: when the official source was
  issued (`issued` from `officialIssue`, lib/official.ts; omitted when
  unknown), that only the official source is authoritative, and the link to
  it (`certified_source`, new tab). Same look as the "Certifié" box of
  TileBack. Never inside a panel button (invariant 16): it sits in the
  `.below` part of the expanded window.
-->
<script lang="ts">
  import Icon from '../../components/Icon.svelte';
  import type { Kpi } from '../../lib/config';
  import { i18n } from '../../lib/i18n/i18n.svelte';
  import { issueParts } from '../../lib/official';
  import BadgeCertified from './BadgeCertified.svelte';

  let { kpi, issued, timezone }: { kpi: Kpi; issued: string | null; timezone: string } = $props();

  const parts = $derived(issued ? issueParts(issued, i18n.locale, timezone) : null);
</script>

<aside class="official-note">
  <BadgeCertified size={24} />
  <div>
    <p>
      <strong>{parts ? i18n.t('official.issued', parts) : i18n.t('official.undated')}</strong>
      {i18n.t('official.prevails')}
    </p>
    {#if kpi.certified_source}
      <a class="official" href={kpi.certified_source.url} target="_blank" rel="noopener noreferrer">
        {i18n.pick(kpi.certified_source.label)}
        <Icon name="external" size={15} />
        <span class="visually-hidden">{i18n.t('back.newTab')}</span>
      </a>
    {/if}
  </div>
</aside>

<style>
  .official-note {
    display: flex;
    align-items: flex-start;
    gap: 10px;
    margin: 0;
    padding: 10px 12px;
    border-radius: var(--radius-m);
    background: color-mix(in srgb, var(--verified-bg) 10%, transparent);
    border: 1px solid color-mix(in srgb, var(--verified-bg) 35%, transparent);
    color: var(--ink-soft);
    font-size: 0.875rem;
    line-height: 1.45;
  }

  .official-note :global(svg) {
    flex: none;
  }

  p {
    margin: 0 0 8px;
  }

  strong {
    color: var(--ink);
  }

  /* The way to the source itself: a real link, opened in a new tab (as on TileBack). */
  .official {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-height: 2.25rem;
    padding: 6px 14px;
    border-radius: 999px;
    /* Brand pair: >= 4.5:1 in both modes (white on --verified-bg is not in dark). */
    background: var(--brand);
    color: var(--on-brand);
    font-weight: 700;
    text-decoration: none;
  }
</style>
