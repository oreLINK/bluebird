<!--
  Styled title of a ranking tile (tile `title_style`, lib/titleStyles.ts,
  TILES.md §3), in the site's font (Sora): no font to wait for. The text
  stays plain text of the tile's <h2> (screen readers, translation, search);
  emblems are hidden from assistive technologies.

  `full`: the editorial title. A small capital line, then the strong word
  large (Sora 800): danger_sign splits the title with `splitSignTitle`
  ("RISQUE D'" with a small yellow danger sign, then "Avalanche");
  sunrise shows its one word in a warm gradient ("Bluebird").
  `banner`: the standard title led by the style's emblem (the danger sign,
  a rising sun); the tile draws the edge under its image band (the "liseré",
  TileRanking.svelte).
-->
<script lang="ts">
  import { type StyleId, splitSignTitle } from '../../lib/titleStyles';

  let { style, text, format }: { style: StyleId; text: string; format: 'full' | 'banner' } = $props();

  const lines = $derived(splitSignTitle(text));
</script>

{#snippet emblem(size: number)}
  {#if style === 'danger_sign'}
    <svg class="emblem" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path class="sign" d="M12 2.6 22.4 20.8H1.6Z" />
      <path class="mark" d="M12 9.2v5.6M12 17.4v.3" />
    </svg>
  {:else}
    <svg class="emblem" width={size} height={size} viewBox="0 0 24 24" aria-hidden="true">
      <path class="rays" d="M12 4.5v2.2M5 8.2l1.5 1.5M19 8.2l-1.5 1.5M2.5 18.5h19" />
      <path class="sun" d="M6.2 18.5a5.8 5.8 0 0 1 11.6 0Z" />
    </svg>
  {/if}
{/snippet}

{#if format === 'full'}
  <span class="editorial {style}">
    {#if style === 'danger_sign' && lines[0]}
      <span class="eyebrow">{@render emblem(15)}<span>{lines[0]}</span></span><span class="word">{lines[1]}</span>
    {:else}
      <span class="word">{text}</span>
    {/if}
  </span>
{:else}
  <span class="edged">{@render emblem(19)}<span class="name">{text}</span></span>
{/if}

<style>
  .editorial {
    display: grid;
    justify-items: start;
    gap: 1px;
    min-width: 0;
  }

  .eyebrow {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 0.14em;
    line-height: 1.3;
    text-transform: uppercase;
  }

  .word {
    display: block;
    max-width: 100%;
    overflow: hidden;
    font-size: 2.125rem;
    font-weight: 800;
    letter-spacing: -0.02em;
    line-height: 1.05;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .word::first-letter {
    text-transform: uppercase;
  }

  /* sunrise: the word warms from white to the gold of a sunrise. */
  .sunrise .word {
    padding-bottom: 0.08em;
    background: linear-gradient(90deg, var(--on-image) 0%, var(--title-sunrise-1) 60%, var(--title-sunrise-2) 100%);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    text-shadow: none;
    filter: drop-shadow(0 2px 6px var(--title-sunrise-shade));
  }

  .edged {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    min-width: 0;
  }

  .name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .emblem {
    flex: none;
  }

  .sign {
    fill: var(--title-sign-bg);
    stroke: var(--title-sign-ink);
    stroke-width: 1.6;
    stroke-linejoin: round;
  }

  .mark {
    fill: none;
    stroke: var(--title-sign-ink);
    stroke-width: 2.4;
    stroke-linecap: round;
  }

  .sun {
    fill: var(--title-sun-glow);
  }

  .rays {
    fill: none;
    stroke: var(--title-sun-glow);
    stroke-width: 2;
    stroke-linecap: round;
  }
</style>
