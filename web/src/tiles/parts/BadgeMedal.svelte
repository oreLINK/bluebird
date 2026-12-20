<!--
  The name of a value band with a medal `tone` drawn as a medal (a Millésime
  cru: "PREMIER CRU"), beside the value of the solo tile and of its expanded
  header, as under the leader of the ranking tile. Its colours come from the
  parent's `data-band`: `--band-ink-medal*` where a tone sets them (the
  neutral medal on a plain light card), else `--band-medal*` (styles/base.css,
  TILES.md §9). It always sits on a plain card, never on a photo.
-->
<script lang="ts">
  let { label }: { label: string } = $props();
</script>

<span class="medal">{label}</span>

<style>
  /* Accents of capitals need line-height >= 1.3 (CONTEXT.md §8). */
  .medal {
    flex: 0 1 auto;
    min-width: 0;
    max-width: 100%;
    overflow: hidden;
    padding: 3px 10px;
    border: 1px solid var(--band-ink-medal-edge, var(--band-medal-edge));
    border-radius: 999px;
    background: var(--band-ink-medal, var(--band-medal));
    box-shadow: var(--band-medal-shadow);
    color: var(--band-ink-medal-ink, var(--band-medal-ink));
    font-size: 0.75rem;
    font-weight: 700;
    letter-spacing: 0.08em;
    line-height: 1.3;
    text-overflow: ellipsis;
    text-shadow: none;
    text-transform: uppercase;
    white-space: nowrap;
  }
</style>
