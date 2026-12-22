<!--
  Drawn examples of the tile parts, visuals of the docs (DocVisual.svelte,
  visuals `tile_front`, `tile_back`, `time_badges`, `certified`):
    front   an example ranking tile (banner format: podium of the period,
            edge arrow) with numbered marks;
    back    an example explanation (the "?" of an expanded tile, TileBack),
            one numbered mark per section;
    badges  every time badge: the days alone, then each moment of today
            with its hours (lib/periods.ts `timeLegend`, from periods.yaml);
    certified  the rosette of certified tiles beside its label, then the
            official scale of the first certified KPI with a `scale` display
            (number in the colour of the level, its name), as on its tiles.
  The marks are explained by the numbered `steps` of the doc page
  (config/pages.yaml; pipeline/tests/test_config.py counts them). Static: nothing here is interactive, the drawings are images for
  screen readers (one label), the badge list is a real list.
-->
<script lang="ts">
  import { kpis, massifs, tiles } from '../lib/config';
  import { i18n } from '../lib/i18n/i18n.svelte';
  import type { MessageKey } from '../lib/i18n/core';
  import { tileTitle, timeLegend } from '../lib/periods';
  import BadgeTime from '../tiles/parts/BadgeTime.svelte';
  import TileArt from '../tiles/parts/TileArt.svelte';
  import BadgeCertified from '../tiles/parts/BadgeCertified.svelte';
  import ReliabilityDots from '../tiles/parts/ReliabilityDots.svelte';
  import Icon from '../components/Icon.svelte';

  let { part, marks = true }: { part: 'front' | 'back' | 'badges' | 'certified'; marks?: boolean } = $props();

  const legend = timeLegend();
  /** The example: the snow tile, this morning. */
  const exampleTime = legend.moments[0]?.time ?? legend.days[0]?.time;
  const exampleTile = tiles.find((t) => t.id === 'snowfall_today') ?? tiles[0];
  const exampleKpis = kpis.filter((k) => exampleTile?.kpis?.includes(k.id));
  const title = $derived(exampleTile ? i18n.pick(tileTitle(exampleTile, exampleKpis)) : '');
  const kpi = exampleKpis[0];
  /** The example podium: the leader, then the second and the third. */
  const [leader, ...others]: [string, string, 'high' | 'medium' | 'low'][] = [
    ['Cauterets', '18', 'high'],
    ['Gourette', '14', 'medium'],
    ['Peyragudes', '9', 'medium'],
  ];
  /** The certified example: the first certified KPI with an official scale (avalanche danger). */
  const certifiedKpi = kpis.find((k) => k.enabled !== false && k.certified && k.display?.kind === 'scale');
  const certifiedSteps = certifiedKpi?.display?.steps ?? [];
  const BACK_SECTIONS: MessageKey[] = [
    'back.what',
    'back.when',
    'tile.window',
    'back.method',
    'back.reliability',
    'back.updateTitle',
    'footer.sources',
    'back.photo',
  ];
</script>

{#if part === 'front'}
  <figure class="example" role="img" aria-label={i18n.t('guide.frontAlt')}>
    <div class="card front">
      <div class="banner">
        <div class="art"><TileArt scene="snowfall" skyline={massifs[0]?.skyline ?? []} /><div class="shade"></div></div>
        <div class="head">
          <span class="mark"><h4>{title}</h4><i class="pin">3</i></span>
          <div class="corner">
            {#if exampleTime}<span class="mark">
                <BadgeTime time={exampleTime} onImage /><i class="pin left">1</i>
              </span>{/if}
            <span class="mark">
              <span class="live"><span class="dot"></span><Icon name="webcam" size={13} />{i18n.t('webcam.live')}</span>
              <i class="pin left">2</i>
            </span>
          </div>
        </div>
        {#if leader}
          <div class="lead">
            <span class="mark"><span class="value">{leader[1]}<small>{' cm'}</small></span><i class="pin">4</i></span>
            <span class="mark who">
              <span class="name">{leader[0]}</span>
              <ReliabilityDots level={leader[2]} size={7} />
              <i class="pin">5</i>
            </span>
          </div>
        {/if}
        <span class="mark arrow"><Icon name="chevron-right" size={18} /><i class="pin left">7</i></span>
      </div>
      <span class="mark block rows">
        {#each others as [name, value, level], index (name)}
          <span class="row">
            <span class="rank">{index + 2}</span>
            <span class="name">{name}</span>
            <ReliabilityDots {level} size={6} />
            <span class="row-value">{value} cm</span>
          </span>
        {/each}
        <i class="pin">6</i>
      </span>
      <i class="pin corner-pin">8</i>
    </div>
  </figure>
{:else if part === 'back'}
  <figure class="example" class:no-marks={!marks} role="img" aria-label={i18n.t(marks ? 'guide.backAlt' : 'guide.backAltPlain')}>
    <div class="card back">
      <span class="mark close-mark"><span class="help solid">×</span><i class="pin left">9</i></span>
      <p class="eyebrow">{i18n.t('back.eyebrow')}</p>
      <h4 class="back-title">{kpi ? i18n.pick(kpi.name) : title}</h4>
      {#each BACK_SECTIONS as key, index (key)}
        <div class="back-section">
          <span class="mark"><h5>{i18n.t(key)}</h5><i class="pin">{index + 1}</i></span>
          {#if key === 'back.when' && exampleTime}
            <span class="row"><BadgeTime time={exampleTime} /><span class="line short"></span></span>
          {:else if key === 'back.reliability'}
            <span class="row"><ReliabilityDots level="high" size={9} /><strong>{i18n.t('reliability.high')}</strong></span>
          {:else}
            <span class="line"></span>
          {/if}
        </div>
      {/each}
    </div>
  </figure>
{:else if part === 'certified'}
  <div class="certified">
    <p class="certified-label"><BadgeCertified size={28} /><strong>{i18n.t('tile.certified')}</strong></p>
    {#if certifiedKpi && certifiedSteps.length}
      <p class="scale-name">{i18n.pick(certifiedKpi.name)}</p>
      <ol class="scale">
        {#each certifiedSteps as step (step.value)}
          <li>
            <span class="step-value" data-scale={step.tone}>{step.value}</span>
            <span class="step-label">{i18n.pick(step.label)}</span>
          </li>
        {/each}
      </ol>
    {/if}
  </div>
{:else}
  <div class="legend">
    <ul>
      {#each legend.days as item (item.time.when)}
        <li><BadgeTime time={item.time} /><span>{i18n.pick(item.name)}</span></li>
      {/each}
    </ul>
    <ul>
      {#each legend.moments as item (item.time.tone)}
        <li>
          <BadgeTime time={item.time} />
          <span>{i18n.pick(item.name)}</span>
          {#if item.hours}<span class="hours">{item.hours[0]} – {item.hours[1]}</span>{/if}
        </li>
      {/each}
    </ul>
  </div>
{/if}

<style>
  .no-marks .pin {
    display: none;
  }

  .example {
    margin: 4px 0;
  }

  .card {
    position: relative;
    max-width: 358px;
    border-radius: var(--radius-l);
    border: 1px solid var(--glass-edge);
    background: var(--card-bg, var(--surface));
    box-shadow: var(--shadow);
    overflow: visible;
  }

  /* The image band holds the head and the leader, as on a banner tile. */
  .banner {
    position: relative;
    display: grid;
    align-content: space-between;
    height: 11rem;
    padding: 14px 16px 14px 20px;
    border-radius: var(--radius-l) var(--radius-l) 0 0;
    color: var(--on-image);
    text-shadow: var(--image-text-shadow);
    --dot-on: currentColor;
    --dot-off: color-mix(in srgb, currentColor 35%, transparent);
  }

  .art,
  .shade {
    position: absolute;
    inset: 0;
  }

  .art {
    overflow: hidden;
    border-radius: inherit;
  }

  .shade {
    background: var(--image-shade);
  }

  .head,
  .lead {
    position: relative;
    display: flex;
    gap: 12px;
  }

  .head {
    align-items: flex-start;
    justify-content: space-between;
  }

  .lead {
    align-items: flex-end;
  }

  .corner {
    display: grid;
    justify-items: end;
    gap: 6px;
    text-shadow: none;
  }

  .live {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    height: 1.625rem;
    padding: 0 10px 0 8px;
    border-radius: 999px;
    background: var(--live-bg);
    color: var(--on-live);
    font-size: 0.6875rem;
    font-weight: 700;
    letter-spacing: 0.1em;
    text-transform: uppercase;
  }

  .live .dot {
    width: 7px;
    height: 7px;
    border-radius: 50%;
    background: currentColor;
  }

  .mark.close-mark {
    position: absolute;
    top: 10px;
    right: 10px;
  }

  h4,
  h5,
  p {
    margin: 0;
  }

  .help {
    display: grid;
    place-items: center;
    width: 2.25rem;
    height: 2.25rem;
    border-radius: 50%;
    font-weight: 700;
  }

  .help.solid {
    border: 1px solid var(--pill-border);
    background: var(--pill-bg);
    color: var(--pill-ink);
  }

  h4 {
    font-family: var(--font-display);
    font-size: 1.0625rem;
    font-weight: var(--display-weight);
    letter-spacing: var(--display-tracking);
  }

  .value {
    font-family: var(--font-display);
    font-size: 3rem;
    font-weight: var(--display-weight);
    letter-spacing: var(--display-tracking);
    line-height: 1;
  }

  .value small {
    font-size: 0.5em;
  }

  .who {
    display: grid;
    justify-items: start;
    gap: 5px;
    padding-bottom: 0.3rem;
  }

  .who .name {
    font-size: 1rem;
    font-weight: 700;
  }

  .mark.arrow {
    position: absolute;
    top: 50%;
    right: 4px;
    translate: 0 -50%;
  }

  .rows {
    margin: 0 16px 0 20px;
  }

  .row {
    display: flex;
    align-items: center;
    gap: 10px;
    height: 3rem;
    border-bottom: 1px solid var(--line);
    color: var(--ink);
  }

  .row:last-of-type {
    border-bottom: 0;
  }

  .rank {
    width: 0.875rem;
    font-weight: 700;
    opacity: 0.75;
  }

  .row .name {
    flex: 1;
    font-size: 0.9375rem;
    font-weight: 600;
  }

  .row-value {
    font-family: var(--font-display);
    font-size: 1.125rem;
    font-weight: var(--display-weight);
  }

  /* The whole tile is the button that opens it. */
  /* Beside the title, not over its last letter. */
  .head > .mark > .pin {
    top: -4px;
    right: -24px;
  }

  .pin.corner-pin {
    top: auto;
    right: -9px;
    bottom: -9px;
  }

  .back {
    display: grid;
    gap: 10px;
    padding: 16px 56px 18px 18px;
  }

  .eyebrow {
    font-size: 0.6875rem;
    font-weight: 800;
    letter-spacing: 0.1em;
    text-transform: uppercase;
    color: var(--prob-high);
  }

  .back-title {
    font-size: 1.375rem;
  }

  .back-section {
    display: grid;
    justify-items: start;
    gap: 6px;
    padding-top: 8px;
    border-top: 1px solid var(--line);
  }

  h5 {
    font-size: 0.6875rem;
    font-weight: 800;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--ink-faint);
  }

  .row {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--ink);
    font-size: 0.875rem;
  }

  .line {
    display: block;
    justify-self: stretch;
    width: 85%;
    height: 8px;
    border-radius: 4px;
    background: var(--track);
  }

  .line.short {
    width: 40%;
  }

  /* Numbered marks */
  .mark {
    position: relative;
    display: inline-flex;
    align-items: center;
    max-width: 100%;
  }

  .mark.block {
    display: grid;
  }

  .pin {
    position: absolute;
    top: -9px;
    right: -9px;
    z-index: 2;
    display: grid;
    place-items: center;
    width: 18px;
    height: 18px;
    border-radius: 50%;
    border: 2px solid var(--surface);
    background: var(--brand);
    color: var(--on-brand);
    font-size: 0.625rem;
    font-style: normal;
    font-weight: 800;
    line-height: 1;
  }

  /* Beside the section headings of the back, not over their last letter. */
  .back-section .pin {
    top: -3px;
    right: -24px;
  }

  .pin.left {
    right: auto;
    left: -12px;
  }

  /* Certified tiles: the rosette, then the official scale in its colours
     (the level tokens of styles/base.css [data-scale], as on the odds buttons). */
  .certified {
    display: grid;
    gap: 10px;
  }

  .certified-label {
    display: flex;
    align-items: center;
    gap: 10px;
    color: var(--ink);
    font-size: 0.9375rem;
  }

  .scale-name {
    font-size: 0.6875rem;
    font-weight: 800;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--ink-faint);
  }

  .scale {
    display: grid;
    grid-auto-columns: auto;
    grid-auto-flow: column;
    justify-content: space-between;
    gap: 6px;
    max-width: 358px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .scale li {
    display: grid;
    justify-items: center;
    gap: 4px;
    min-width: 0;
  }

  .step-value {
    display: grid;
    place-items: center;
    width: 2.25rem;
    height: 2.25rem;
    border-radius: 8px;
    border: 1px solid var(--scale-edge, color-mix(in srgb, var(--scale-bg) 70%, #000000));
    background: var(--scale-fill, var(--scale-bg));
    color: var(--scale-ink);
    font-family: var(--font-display);
    font-size: 1.125rem;
    font-weight: var(--display-weight);
    text-shadow: var(--scale-number-shadow, none);
  }

  /* Columns as wide as their label: a long one ("Considerable") is never cut. */
  .step-label {
    text-align: center;
    color: var(--ink-soft);
    font-size: 0.75rem;
    line-height: 1.3;
  }

  /* Badge legend */
  .legend {
    display: grid;
    gap: 14px;
  }

  .legend ul {
    display: grid;
    gap: 8px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .legend li {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 10px;
    font-size: 0.9375rem;
    color: var(--ink);
  }

  .hours {
    color: var(--ink-soft);
    font-variant-numeric: tabular-nums;
  }
</style>
