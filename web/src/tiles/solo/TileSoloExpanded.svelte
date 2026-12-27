<!--
  Expanded `solo` tile (TILES.md §2): opened by a tap on a solo tile of the
  station page, in the window shared with the ranking tiles
  (parts/TileExpanded.svelte: the tile grows into it and back, "?" and ×).
  Header: the tile's effect, larger, full width, the place ("Pyrénées ›
  Cauterets") at the top, then the name of the KPI, the value and its
  sentence at the bottom; it swipes through the periods like the tile
  (parts/tileTrack.svelte.ts, parts/TileArrows.svelte: when a day has several
  panels, the top half jumps days, the bottom half goes through every
  slot). Below, for the period shown: its time badge and exact date, the
  description of the KPI, then a grid of facts: the value (a scale level
  with the gauge of the scale), the likely range (8 chances in 10) or the
  scenarios giving the condition, reliability, and the rank of the resort
  among those of its massif (shown here only); a scale's official advice;
  the parts of a value made of weighted parts (tile option `breakdown`: the
  five pillars of the Millésime, a bar each out of 10 with its weight, then
  the cap that lowered the rating).
  The whole forecast chart (tiles/solo/charts/) is not shown for now.
  The "?" button shows the explanation of the KPI (TileBack.svelte).
-->
<script lang="ts">
  import BadgeCertified from '../parts/BadgeCertified.svelte';
  import BadgeStale from '../parts/BadgeStale.svelte';
  import BadgeTime from '../parts/BadgeTime.svelte';
  import TileOfficialNote from '../parts/TileOfficialNote.svelte';
  import { officialIssue } from '../../lib/official';
  import ReliabilityDots from '../parts/ReliabilityDots.svelte';
  import TileBack from '../parts/TileBack.svelte';
  import TileExpanded from '../parts/TileExpanded.svelte';
  import Icon from '../../components/Icon.svelte';
  import { type SiteStation, massifs } from '../../lib/config';
  import { formatDriver, formatNumber } from '../../lib/format';
  import { i18n } from '../../lib/i18n/i18n.svelte';
  import { displayOf, itemLabel, itemNote } from '../../lib/kpiView';
  import { slotWhen } from '../../lib/periods';
  import {
    type SoloPanel,
    type SoloTile,
    breakdownOf,
    effectStrength,
    favourableScenarios,
    panelRange,
  } from '../../lib/stationPage';
  import TileArrows from '../parts/TileArrows.svelte';
  import TileSoloEffect from './TileSoloEffect.svelte';
  import TileValue from '../parts/TileValue.svelte';
  import BadgeMedal from '../parts/BadgeMedal.svelte';
  import { isStageKind, paintsSky } from './tileSoloScene';
  import { clearInks, inkTile } from './tileSoloInk';
  import { TileTrack } from '../parts/tileTrack.svelte';

  let {
    solo,
    start,
    from,
    station,
    onclose,
  }: {
    solo: SoloTile;
    /** Panel shown first. */
    start: number;
    /** Box of the tile it grows from (and shrinks back into). */
    from: DOMRect | null;
    station: SiteStation;
    onclose: () => void;
  } = $props();

  const track = new TileTrack(() => solo.panels);
  const uid = $props.id();

  const panel = $derived(solo.panels[Math.min(track.index, solo.panels.length - 1)]);
  const item = $derived(panel?.item);
  const title = $derived(i18n.pick(solo.tile.title ?? solo.kpi.name));
  const massif = $derived(massifs.find((m) => m.id === station.massifId));
  const display = $derived(displayOf(solo.kpi));
  const isScale = $derived(display.kind === 'scale');
  /** Steps of a scale KPI (the gauge) and its top level ("/5"). */
  const steps = $derived(display.steps ?? []);
  const top = $derived(Math.max(0, ...steps.map((s) => s.value)));
  const effectKind = $derived(typeof solo.tile.options?.effect === 'string' ? solo.tile.options.effect : 'none');
  const strength = $derived(effectStrength(effectKind, panel?.band));
  const painted = $derived(!isScale && paintsSky(effectKind) && strength !== null);
  const advice = $derived(item?.step?.advice);
  const when = $derived(panel ? slotWhen(panel.slot, panel.view.timezone, i18n.locale, i18n.t) : '');
  const range = $derived(panelRange(solo.kpi, item));
  const scenarios = $derived(favourableScenarios(solo.kpi, item));
  const breakdown = $derived(breakdownOf(solo.tile, solo.kpi, item));
  const valueDecimals = $derived(solo.kpi.value?.decimals ?? 0);
  /** Facts of the grid: an odd count lets the last one take the whole row. */
  const factCount = $derived(1 + (range || scenarios ? 1 : 0) + (item?.reliability ? 1 : 0) + (panel?.rank ? 1 : 0));

  /* The ink of each text over a painted scene (tileSoloInk.ts), as on the tile. */
  let hero = $state<HTMLElement>();
  let fx = $state<ReturnType<typeof TileSoloEffect>>();
  const HERO_PARTS = { panel: ['.kpi', '.value', '.rated', '.verdict'], tile: ['.edge'] };
  function ink() {
    const el = hero;
    const effect = fx;
    if (!el) return;
    if (!painted || !effect) return clearInks(el);
    inkTile(el, track.el?.children[track.index] ?? null, (part) => effect.backdrop(part), HERO_PARTS);
  }
  $effect(() => {
    if (!painted && hero) clearInks(hero);
  });

  function valueOf(p: SoloPanel): string {
    if (p.noData) return i18n.t('tile.noRanking');
    return p.item ? itemLabel(p.view, p.item, i18n.locale) : i18n.t('solo.noValue');
  }

  /** The panel shown, for screen readers (the headers of the others are hidden). */
  const spoken = $derived(
    panel
      ? i18n.t('solo.panel', {
          title,
          period: i18n.pick(panel.time.label),
          value: item?.step
            ? `${i18n.t('solo.ofScale', { value: valueOf(panel), max: String(top) })} ${i18n.pick(item.step.label)}`
            : valueOf(panel),
          verdict: panel.verdict ? i18n.pick(panel.verdict) : '',
        })
      : '',
  );

  const valueTitle = $derived(
    isScale
      ? i18n.t('zoom.level')
      : display.kind === 'value'
        ? i18n.t('zoom.median')
        : display.kind === 'levels'
          ? i18n.t('zoom.answer')
          : i18n.t('zoom.chance'),
  );

  /** "1 à 6 cm"; a single value when both ends round alike ("0 cm"). */
  const rangeText = $derived.by(() => {
    if (!range) return '';
    const decimals = solo.kpi.value?.decimals ?? 0;
    const low = formatNumber(range.low, i18n.locale, decimals);
    const high = formatDriver(range.high, i18n.locale, solo.kpi.value?.unit, decimals) ?? '';
    return low === formatNumber(range.high, i18n.locale, decimals) ? high : i18n.t('zoom.range', { low, high });
  });

  // The opening panel, at once, before the first measure.
  let placed = false;
  $effect(() => {
    const el = track.el;
    if (!el) return;
    if (!placed) {
      placed = true;
      el.scrollLeft = start * el.clientWidth;
    }
    return track.observe();
  });

</script>

<TileExpanded {from} labelledby="{uid}-title" {onclose}>
      <h2 id="{uid}-title" class="visually-hidden">{title}, {station.shortName ?? station.name ?? station.id}</h2>
      <p class="visually-hidden" aria-live="polite">{spoken}</p>

      <!-- Header: the effect, larger; the value of each period swipes like the tile's. -->
      <div
        class="hero"
        class:painted
        class:scale={isScale}
        data-scale={item?.step?.tone}
        data-band={isScale ? undefined : item?.tone}
        data-appearance={isStageKind(effectKind) ? 'dark' : undefined}
        bind:this={hero}
      >
        {#if !isScale}
          <TileSoloEffect kind={effectKind} {strength} bind:this={fx} onsettle={ink} />
        {/if}
        <p class="place" data-fade>
          {#if massif}<span>{i18n.pick(massif.name)}</span><Icon name="chevron-right" size={14} />{/if}
          <strong>{station.shortName ?? station.name ?? station.id}</strong>
        </p>
        {#if solo.panels.length === 0}
          <p class="empty" data-fade>{i18n.t('solo.noPeriod')}</p>
        {:else}
          <div class="track" bind:this={track.el} onscroll={track.measure}>
            {#each solo.panels as p, i (p.key)}
              <div class="panel" aria-hidden="true" inert={i !== track.index}>
                <span class="kpi" data-fade>
                  {#if solo.tile.icon}<Icon name={solo.tile.icon} size={18} />{/if}
                  <span class="name">{title}</span>
                  {#if solo.kpi.certified}<BadgeCertified size={16} />{/if}
                </span>
                {#if isScale && p.item?.step}
                  <span class="level" data-fade>
                    <span class="value tabular">{valueOf(p)}<small class="of">/{top}</small></span>
                    <span class="step-name">{i18n.pick(p.item.step.label)}</span>
                  </span>
                {:else if p.item?.tone}
                  <span class="rated" data-fade>
                    <span class="value tabular"><TileValue label={valueOf(p)} /></span>
                    <BadgeMedal label={itemNote(p.item, i18n.locale)} />
                  </span>
                {:else}
                  <span class="value tabular" class:none={!p.item} data-fade>{valueOf(p)}</span>
                {/if}
                {#if p.verdict}<span class="verdict" data-fade>{i18n.pick(p.verdict)}</span>{/if}
              </div>
            {/each}
          </div>
          <TileArrows {track} />
        {/if}
      </div>

      {#if panel}
        <div class="below" data-fade>
          <p class="when">
            <BadgeTime time={panel.time} />
            <span>{when}</span>
            {#if panel.view.stale}<BadgeStale since={panel.view.generatedAt} timezone={panel.view.timezone} />{/if}
          </p>
          {#if solo.kpi.certified}
            <TileOfficialNote
              kpi={solo.kpi}
              issued={officialIssue(solo.kpi, [item?.entry])}
              timezone={panel.view.timezone}
            />
          {/if}
          <p class="description">{i18n.pick(solo.kpi.description)}</p>

          <!-- Facts of the period shown. -->
          <dl class="facts" class:odd={factCount % 2 === 1}>
            <div class="fact" data-scale={item?.step?.tone}>
              <dt>{valueTitle}</dt>
              <dd class="big tabular">
                {item ? valueOf(panel) : i18n.t(panel.noData ? 'tile.noRanking' : 'solo.noValue')}{#if item?.step}<small class="of">/{top}</small>{/if}
              </dd>
              {#if item?.step}
                <dd class="gauge" aria-hidden="true">
                  {#each steps as s (s.value)}
                    <i data-scale={s.tone} class:current={s.value === item.step.value}></i>
                  {/each}
                </dd>
              {:else if item && itemNote(item, i18n.locale)}
                <dd class="sub">{itemNote(item, i18n.locale)}</dd>
              {/if}
            </div>
            {#if range}
              <div class="fact">
                <dt>{i18n.t('zoom.rangeTitle')}</dt>
                <dd class="big tabular">{rangeText}</dd>
                <dd class="sub">{i18n.t('zoom.rangeSub')}</dd>
              </div>
            {:else if scenarios}
              <div class="fact">
                <dt>{i18n.t('zoom.scenarios')}</dt>
                <dd class="big tabular">{i18n.t('zoom.scenariosValue', { count: scenarios.count, of: scenarios.of })}</dd>
                <dd class="sub">{i18n.t('zoom.scenariosSub')}</dd>
              </div>
            {/if}
            {#if item?.reliability}
              <div class="fact">
                <dt>{i18n.t('tile.reliability')}</dt>
                <dd class="big">{i18n.t(`reliability.${item.reliability}`)}</dd>
                <dd class="sub dots"><ReliabilityDots level={item.reliability} size={8} /></dd>
              </div>
            {/if}
            {#if panel.rank}
              <div class="fact">
                <dt>{i18n.t('zoom.rankTitle')}</dt>
                <dd class="big tabular" aria-label={i18n.t('zoom.rankLabel', { rank: panel.rank, count: panel.count })}>
                  {i18n.t('zoom.rank', { rank: panel.rank, count: panel.count })}
                </dd>
                {#if massif}<dd class="sub">{i18n.pick(massif.name)}</dd>{/if}
              </div>
            {/if}
          </dl>

          {#if advice}
            <p class="advice"><strong>{i18n.t('zoom.advice')}</strong> {i18n.pick(advice)}</p>
          {/if}

          {#if breakdown}
            <!-- The parts of the value (the pillars of the Millésime), then the cap. -->
            <section class="breakdown" aria-labelledby="{uid}-parts">
              <h3 id="{uid}-parts">{i18n.t('zoom.breakdown')}</h3>
              <ul>
                {#each breakdown.parts as part (part.driver)}
                  <li>
                    <span class="part-name">{i18n.pick(part.label)}</span>
                    <span class="part-value tabular">
                      {formatNumber(part.value, i18n.locale, part.decimals)}<small>/{formatNumber(breakdown.max, i18n.locale)}</small>
                    </span>
                    <span class="part-bar" aria-hidden="true"><i style="--p: {part.share}"></i></span>
                    {#if part.weight !== undefined}
                      <span class="part-weight">{i18n.t('zoom.weight', { weight: formatNumber(part.weight, i18n.locale) })}</span>
                    {/if}
                  </li>
                {/each}
              </ul>
              <!-- Then the total of the parts, the cap if one applied, the value shown. -->
              <dl class="sum">
                {#if breakdown.total !== undefined}
                  <div class="sum-row">
                    <dt>
                      <span>
                        {i18n.t('zoom.total')}
                        {#if breakdown.mean !== undefined && breakdown.floor !== undefined}
                          <small>{i18n.t('zoom.totalHint', {
                            mean: formatNumber(Math.round(breakdown.mean), i18n.locale),
                            max: formatNumber(breakdown.max, i18n.locale),
                            floor: formatNumber(breakdown.floor, i18n.locale),
                          })}</small>
                        {/if}
                      </span>
                    </dt>
                    <dd class="tabular">
                      {formatNumber(breakdown.total, i18n.locale, valueDecimals)}<small>/{formatNumber(breakdown.max, i18n.locale)}</small>
                    </dd>
                  </div>
                {/if}
                {#if breakdown.cap}
                  <div class="sum-row cap">
                    <dt>
                      <Icon name="alert" size={16} />
                      <span>
                        {i18n.t('zoom.cap')}
                        {#if breakdown.cap.reason}<small>{i18n.pick(breakdown.cap.reason)}</small>{/if}
                      </span>
                    </dt>
                    {#if breakdown.cap.value !== undefined}
                      <dd class="tabular">
                        {formatNumber(breakdown.cap.value, i18n.locale, valueDecimals)}<small>/{formatNumber(breakdown.max, i18n.locale)}</small>
                      </dd>
                    {/if}
                  </div>
                {/if}
                <div class="sum-row result" data-band={item?.tone || undefined}>
                  <dt>
                    <span>
                      {i18n.t('zoom.rating')}
                      <small>{i18n.t('zoom.ratingHint')}</small>
                    </span>
                  </dt>
                  <dd class="tabular">
                    <span class="metal">{formatNumber(breakdown.value, i18n.locale, valueDecimals)}</span><small>/{formatNumber(breakdown.max, i18n.locale)}</small>
                  </dd>
                </div>
              </dl>
            </section>
          {/if}
        </div>
      {/if}

  {#snippet explanation()}
    {#if panel}<TileBack tile={solo.tile} view={panel.view} time={panel.time} />{/if}
  {/snippet}
</TileExpanded>

<style>

  /* ---- Header ---- */

  .hero {
    position: relative;
    height: var(--tile-expanded-hero-h);
    overflow: hidden;
    color: var(--ink);
    transition:
      background 0.3s ease,
      color 0.3s ease;
  }

  .hero[data-scale] {
    background: var(--scale-solo-fill, var(--scale-bg));
    color: var(--scale-ink);
  }

  .painted {
    text-shadow: var(--solo-text-shadow);
  }

  .place {
    position: absolute;
    top: 16px;
    left: 16px;
    z-index: 4;
    display: inline-flex;
    align-items: center;
    gap: 4px;
    max-width: calc(100% - 140px); /* the two tool buttons */
    min-height: 2rem;
    padding: 0 12px;
    border-radius: 999px;
    background: var(--expanded-glass);
    -webkit-backdrop-filter: blur(12px) saturate(140%);
    backdrop-filter: blur(12px) saturate(140%);
    color: var(--ink);
    font-size: 0.8125rem;
    font-weight: 600;
    text-shadow: none;
    white-space: nowrap;
    overflow: hidden;
  }

  .place span {
    color: var(--ink-soft);
  }

  .place strong {
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .track {
    position: absolute;
    inset: 0;
    display: flex;
    overflow-x: auto;
    overflow-y: hidden;
    scroll-snap-type: x mandatory;
    overscroll-behavior-x: contain;
    scrollbar-width: none;
  }

  .track::-webkit-scrollbar {
    display: none;
  }

  .panel {
    display: grid;
    align-content: end;
    justify-items: start;
    row-gap: 6px;
    flex: 0 0 100%;
    min-width: 0;
    /* Room on both sides for the edge arrows. */
    padding: 64px 30px 22px;
    scroll-snap-align: start;
  }

  .kpi {
    display: flex;
    align-items: center;
    gap: 7px;
    max-width: 100%;
    font-family: var(--font-display);
    font-size: 1.125rem;
    font-weight: var(--display-weight);
    letter-spacing: var(--display-tracking);
    line-height: 1.3;
  }

  .kpi :global(svg) {
    flex: none;
  }

  .name {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .value {
    font-family: var(--font-display);
    /* Large, but clear of the snow stakes drawn on the right (STAKE). */
    font-size: 3.75rem;
    font-weight: var(--display-weight);
    letter-spacing: var(--display-tracking);
    line-height: 1;
    white-space: nowrap;
  }

  .value.none {
    font-size: 2rem;
    line-height: 1.6;
    opacity: 0.8;
  }

  .verdict {
    max-width: 34ch;
    font-size: 1.0625rem;
    font-weight: 600;
    line-height: 1.35;
  }

  .level,
  .rated {
    display: flex;
    align-items: center;
    gap: 14px;
    max-width: 100%;
  }

  .of {
    margin-left: 2px;
    font-size: 0.45em;
    letter-spacing: 0;
    opacity: 0.8;
  }

  .step-name {
    font-family: var(--font-display);
    font-size: 1.5rem;
    font-weight: var(--display-weight);
    letter-spacing: 0.02em;
    text-transform: uppercase;
  }

  .empty {
    position: absolute;
    inset: auto 0 0;
    padding: 0 30px 24px;
    color: var(--ink-soft);
  }

  /* ---- Below the header ---- */

  .below {
    display: grid;
    gap: 14px;
    padding: 16px 18px 24px;
  }

  .when {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 6px 10px;
    font-size: 0.9375rem;
    font-weight: 600;
    color: var(--ink);
  }

  .description {
    font-size: 0.9375rem;
    line-height: 1.45;
    color: var(--ink-soft);
  }

  .facts {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 10px;
    margin: 0;
  }

  .facts.odd .fact:last-child {
    grid-column: 1 / -1;
  }

  .fact {
    display: grid;
    align-content: start;
    gap: 4px;
    min-width: 0;
    padding: 14px;
    border-radius: var(--radius-m);
    background: var(--surface-2);
    color: var(--ink);
  }

  .fact[data-scale] {
    background: var(--scale-solo-fill, var(--scale-bg));
    color: var(--scale-ink);
  }

  dt {
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--ink-soft);
  }

  .fact[data-scale] dt {
    color: inherit;
    opacity: 0.85;
  }

  dd {
    margin: 0;
    min-width: 0;
  }

  .big {
    font-family: var(--font-display);
    font-size: 1.375rem;
    font-weight: var(--display-weight);
    letter-spacing: var(--display-tracking);
    line-height: 1.2;
  }

  .big::first-letter {
    text-transform: uppercase;
  }

  .sub {
    font-size: 0.8125rem;
    line-height: 1.35;
  }

  .dots {
    display: flex;
    padding-top: 2px;
  }

  /* The five levels of the scale in their colours, the current one raised
     (each swatch sets its own --scale-swatch: base.css). */
  .gauge {
    display: flex;
    align-items: flex-end;
    gap: 4px;
    width: fit-content;
    padding: 4px 0 2px;
  }

  .gauge i {
    display: block;
    width: 22px;
    height: 8px;
    border-radius: 3px;
    background: var(--scale-swatch);
    box-shadow: inset 0 0 0 1.5px color-mix(in srgb, currentColor 60%, transparent);
  }

  .gauge i.current {
    height: 14px;
    box-shadow: inset 0 0 0 2px currentColor;
  }

  .advice {
    padding: 14px;
    border-radius: var(--radius-m);
    background: var(--surface-2);
    font-size: 0.9375rem;
    line-height: 1.45;
  }

  /* A medal tone, as on the tile: the value in its metal on a wash of its chip. */
  .hero[data-band] {
    background-image: radial-gradient(130% 100% at 100% 0%, var(--band-chip) 0%, transparent 70%);
  }

  .hero[data-band] .value {
    background: var(--band-ink-metal);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    filter: var(--band-ink-shadow);
    text-shadow: none;
  }

  /* ---- Parts of the value (option `breakdown`) ---- */

  .breakdown {
    display: grid;
    gap: 10px;
    padding: 14px;
    border-radius: var(--radius-m);
    background: var(--surface-2);
    color: var(--ink);
  }

  .breakdown h3 {
    font-size: 0.75rem;
    font-weight: 600;
    color: var(--ink-soft);
  }

  .breakdown ul {
    display: grid;
    gap: 12px;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .breakdown li {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: baseline;
    gap: 4px 10px;
  }

  .part-name {
    overflow: hidden;
    font-size: 0.9375rem;
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .part-value {
    font-family: var(--font-display);
    font-size: 1.0625rem;
    font-weight: var(--display-weight);
    letter-spacing: var(--display-tracking);
  }

  .part-value small {
    font-size: 0.7em;
    color: var(--ink-soft);
  }

  /* The part out of its top, coloured like the ranking bars (--prob-*). */
  .part-bar {
    grid-column: 1 / -1;
    display: block;
    height: 6px;
    border-radius: 999px;
    background: var(--track);
    overflow: hidden;
  }

  .part-bar i {
    display: block;
    height: 100%;
    width: calc(var(--p) * 100%);
    border-radius: inherit;
    background: color-mix(in oklch, var(--prob-high) calc(var(--p) * 100%), var(--prob-low));
  }

  .part-weight {
    grid-column: 1 / -1;
    font-size: 0.75rem;
    color: var(--ink-soft);
  }

  /* Total, cap and value shown: rows under a line, the value shown last and larger. */
  .sum {
    display: grid;
    gap: 10px;
    margin: 0;
    padding-top: 12px;
    border-top: 1px solid var(--line);
  }

  .sum-row {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: baseline;
    gap: 10px;
  }

  .sum dt {
    display: flex;
    align-items: flex-start;
    gap: 8px;
    min-width: 0;
    font-size: 0.9375rem;
    font-weight: 600;
    color: var(--ink);
  }

  .sum dt span {
    display: grid;
  }

  .sum dt small {
    font-size: 0.8125rem;
    font-weight: 400;
    line-height: 1.4;
    color: var(--ink-soft);
  }

  .sum dt :global(svg) {
    flex: none;
    margin-top: 2px;
  }

  .sum dd {
    margin: 0;
    font-family: var(--font-display);
    font-size: 1.0625rem;
    font-weight: var(--display-weight);
    letter-spacing: var(--display-tracking);
  }

  .sum dd small {
    font-size: 0.7em;
    color: var(--ink-soft);
  }

  .result {
    padding-top: 10px;
    border-top: 1px solid var(--line);
  }

  .result dd {
    font-size: 1.5rem;
  }

  .result dd small {
    font-size: 0.45em;
  }

  /* The rating in the metal of its cru, as in the header. */
  .result[data-band] .metal {
    background: var(--band-ink-metal);
    -webkit-background-clip: text;
    background-clip: text;
    color: transparent;
    filter: var(--band-ink-shadow);
  }

  @media (prefers-reduced-motion: reduce) {
    .hero {
      transition: none;
    }
  }

  @media (prefers-reduced-transparency: reduce) {
    .place {
      background: var(--surface);
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
    }
  }
</style>
