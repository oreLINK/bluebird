<!--
  The alerts window (lib/alerts.ts), opened by a tap on an alert square, in
  the window of the expanded tiles (parts/TileExpanded.svelte, grown out of
  the square). Its heading, the day (a time badge) and what it covers, then
  summary chips ("2 dangers · 3 avertissements"), one card per family at a
  warning or a danger (worst first: its sentence, `say` of the family), then
  the families with no alert in a compact list. The tapped family is outlined
  and scrolled into view.

  Spot page (`spot`): the tapped family alone (its name as the heading, no
  summary chips): its card, at any level, lists the resorts concerned,
  worst first, each a button opening that resort's station page on the
  family's tile (`ongo(stationId, familyId)`); none: "Aucune station
  concernée". Station page (`station`): a card shows the
  value on a gauge between the thresholds ("par La Mongie" for a ski area),
  says when a danger was lowered for a low reliability, and "Aller à la
  tuile" closes the window and scrolls to the tile (`ontile(familyId)`);
  a family with no alert does the same.
-->
<script lang="ts">
  import Icon from '../../components/Icon.svelte';
  import {
    ALERT_LEVEL_IDS,
    type AlertLevel,
    type FamilyAlert,
    type FamilyAlerts,
    type StationAlert,
    alertGauge,
    alertScaleMax,
    levelCounts,
  } from '../../lib/alerts';
  import { formatDriver, formatPercent } from '../../lib/format';
  import type { AlertFamily } from '../../lib/generated/layout';
  import { i18n } from '../../lib/i18n/i18n.svelte';
  import { displayOf, itemLabel } from '../../lib/kpiView';
  import { periodsFile } from '../../lib/periods';
  import type { SpotDay } from '../../lib/spot';
  import TileExpanded from '../parts/TileExpanded.svelte';

  type Props = {
    from: DOMRect | null;
    day: SpotDay;
    /** The family tapped: outlined and scrolled into view. */
    focus: string;
    /** What the window covers ("Stations à moins de 3 h de Toulouse", "Aujourd'hui"). */
    scope: string;
    /** Short name of a resort (rows, "par …"). */
    nameOf: (stationId: string) => string;
    onclose: () => void;
  } & (
    | { spot: FamilyAlerts[]; ongo: (stationId: string, familyId: string) => void; station?: never }
    | {
        station: { name: string; alerts: FamilyAlert[]; tileOf: (kpiId: string) => string | undefined };
        ontile: (familyId: string) => void;
        spot?: never;
      }
  );

  let props: Props = $props();
  const uid = $props.id();
  let expanded = $state<TileExpanded>();

  interface Card {
    family: AlertFamily;
    level: AlertLevel;
    rows: StationAlert[];
    alert: StationAlert | null;
  }

  const cards = $derived<Card[]>(
    props.spot
      ? props.spot.map((f) => ({ family: f.family, level: f.level, rows: f.rows, alert: null }))
      : props.station.alerts.map((f) => ({ family: f.family, level: f.level, rows: [], alert: f.alert })),
  );
  /** Spot page: the tapped family alone, as one card whatever its level. */
  const single = $derived(!!props.spot);
  const chosen = $derived(cards.filter((c) => c.family.id === props.focus));
  const raised = $derived(
    single ? chosen : cards.filter((c) => c.level > 0).sort((a, b) => b.level - a.level),
  );
  const calm = $derived(single ? [] : cards.filter((c) => c.level === 0));
  const counts = $derived(levelCounts(cards));
  const dayLabel = $derived(i18n.pick(periodsFile.badge_days?.[props.day === 'today' ? 0 : 1]?.label) || '');
  const title = $derived(
    props.station
      ? i18n.t('alerts.titleOf', { place: props.station.name })
      : i18n.pick(chosen[0]?.family.name) || i18n.t('alerts.title'),
  );

  /** "4/5", "48 km/h", "Oui", "62 %", "−22 °C". */
  function valueOf(alert: StationAlert): string {
    const label = itemLabel(alert.view, alert.item, i18n.locale);
    const max = alertScaleMax(alert.kpi);
    return max ? `${label}/${max}` : label;
  }

  function tickLabel(alert: StationAlert, value: number, step?: number): string {
    const display = displayOf(alert.kpi);
    if (display.kind === 'scale') return String(value);
    if (display.kind === 'levels') {
      const levels = [...(display.levels ?? [])].sort((a, b) => a.min - b.min);
      return i18n.pick(levels.find((l) => l.min === step)?.label) || '';
    }
    if (display.kind === 'percent') return formatPercent(value, i18n.locale);
    return formatDriver(value, i18n.locale, alert.kpi.value?.unit, alert.kpi.value?.decimals ?? 0) ?? '';
  }

  const levelText = (level: AlertLevel) => i18n.t(`alerts.level.${ALERT_LEVEL_IDS[level]}`);
  const say = (family: AlertFamily, level: AlertLevel) => i18n.pick(family.say[ALERT_LEVEL_IDS[level]]);

  function concerned(n: number): string {
    return i18n.t(n === 1 ? 'alerts.concernedOne' : 'alerts.concernedMany', { n: String(n) });
  }

  // The tapped family in view once the window has grown.
  let list = $state<HTMLElement>();
  $effect(() => {
    if (single) return;
    const el = list?.querySelector<HTMLElement>(`[data-family="${props.focus}"]`);
    if (!el) return;
    const timer = setTimeout(() => el.scrollIntoView({ block: 'nearest' }), 480);
    return () => clearTimeout(timer);
  });

  function go(stationId: string, familyId: string) {
    if (props.spot) props.ongo(stationId, familyId);
  }

  /** The family whose tile to reach once the window has shrunk back. */
  let pending: string | null = null;

  function toTile(familyId: string) {
    if (!props.station) return;
    pending = familyId;
    expanded?.close();
  }

  function closed() {
    const familyId = pending;
    props.onclose();
    if (familyId && props.station) props.ontile(familyId);
  }
</script>

<TileExpanded bind:this={expanded} from={props.from} labelledby="{uid}-title" onclose={closed}>
  <div class="alerts" bind:this={list}>
    <h2 id="{uid}-title" class="title" data-fade>{title}</h2>
    <p class="meta" data-fade>
      <span class="ticket" data-when={props.day}>{dayLabel}</span>
      <span>{props.scope}</span>
    </p>

    {#if !single}
    <ul class="summary" data-fade aria-label={i18n.t('alerts.summary')}>
      {#each [2, 1, 0] as const as level (level)}
        {#if counts[level]}
          <li>
            <span class="dot" data-alert={ALERT_LEVEL_IDS[level]} aria-hidden="true"></span>
            {i18n.t(`alerts.count.${ALERT_LEVEL_IDS[level]}.${counts[level] === 1 ? 'one' : 'many'}`, {
              n: String(counts[level]),
            })}
          </li>
        {/if}
      {/each}
    </ul>
    {/if}

    {#each raised as card (card.family.id)}
      <section
        class="card"
        class:single
        class:focus={!single && card.family.id === props.focus}
        data-family={card.family.id}
        aria-labelledby={single ? `${uid}-title` : `${uid}-${card.family.id}`}
      >
        <div class="head">
          <span class="badge" data-alert={ALERT_LEVEL_IDS[card.level]} aria-hidden="true">
            <Icon name={card.family.icon} size={20} />
          </span>
          <span class="names">
            <!-- Spot page: the family's name is the window's heading. -->
            {#if !single}<h3 id="{uid}-{card.family.id}">{i18n.pick(card.family.name)}</h3>{/if}
            {#if card.alert}
              <small>
                {valueOf(card.alert)}{#if card.alert.via}{` · ${i18n.t('alerts.via', { name: props.nameOf(card.alert.via) })}`}{/if}
              </small>
            {:else}
              <small>{card.rows.length ? concerned(card.rows.length) : i18n.t('alerts.noneConcerned')}</small>
            {/if}
          </span>
          <span class="chip" data-alert={ALERT_LEVEL_IDS[card.level]}>{levelText(card.level)}</span>
        </div>
        <p class="say">{say(card.family, card.level)}</p>

        {#if card.alert}
          {@const alert = card.alert}
          {@const gauge = alertGauge(alert)}
          <div class="gauge" aria-hidden="true">
            <div class="bar">
              {#each gauge.segments as segment, i (i)}
                <span data-alert={ALERT_LEVEL_IDS[segment.level]} style:flex-grow={segment.share}></span>
              {/each}
            </div>
            <span class="mark" style:left="{gauge.at * 100}%">{valueOf(alert)}</span>
            <span class="pin" style:left="{gauge.at * 100}%"></span>
          </div>
          <div class="ticks" aria-hidden="true">
            {#each gauge.ticks as tick, i (i)}
              <span style:left="{tick.at * 100}%">{tickLabel(alert, tick.value, tick.step)}</span>
            {/each}
          </div>
          <p class="visually-hidden">
            {i18n.t('alerts.thresholds', {
              warning: tickLabel(alert, card.family.warning, card.family.warning),
              danger: tickLabel(alert, card.family.danger, card.family.danger),
            })}
          </p>
          {#if alert.lowered}
            <p class="lowered">{i18n.t('alerts.lowered')}</p>
          {/if}
          {#if props.station?.tileOf(card.family.kpi)}
            <button type="button" class="more" onclick={() => toTile(card.family.id)}>
              {i18n.t('alerts.toTile', { tile: props.station.tileOf(card.family.kpi) ?? '' })}
              <Icon name="chevron-right" size={16} />
            </button>
          {/if}
        {:else if card.rows.length}
          <ul class="rows">
            {#each card.rows as row (row.item.stationId)}
              <li>
                <button type="button" class="row" onclick={() => go(row.item.stationId, card.family.id)}>
                  <span class="dot" data-alert={ALERT_LEVEL_IDS[row.level]} aria-hidden="true"></span>
                  <span class="row-name">
                    {props.nameOf(row.item.stationId)}
                    {#if row.lowered}<small>{i18n.t('alerts.loweredShort')}</small>{/if}
                  </span>
                  <span class="row-value">{valueOf(row)}</span>
                  <span class="visually-hidden">{`, ${levelText(row.level)}. ${i18n.t('alerts.open')}`}</span>
                  <Icon name="chevron-right" size={16} />
                </button>
              </li>
            {/each}
          </ul>
        {/if}
      </section>
    {/each}

    {#if calm.length}
      <h3 class="calm-head">{i18n.t('alerts.level.none')}</h3>
      <ul class="calm">
        {#each calm as card (card.family.id)}
          <li class:focus={card.family.id === props.focus} data-family={card.family.id}>
            {#if props.station && card.alert && props.station.tileOf(card.family.kpi)}
              <button type="button" class="calm-row" onclick={() => toTile(card.family.id)}>
                <span class="badge small" data-alert="none" aria-hidden="true">
                  <Icon name={card.family.icon} size={16} />
                </span>
                <b>{i18n.pick(card.family.name)}</b>
                <span class="calm-value">{valueOf(card.alert)}</span>
                <Icon name="chevron-right" size={16} />
              </button>
            {:else}
              <div class="calm-row">
                <span class="badge small" data-alert="none" aria-hidden="true">
                  <Icon name={card.family.icon} size={16} />
                </span>
                <b>{i18n.pick(card.family.name)}</b>
                <span class="calm-value">
                  {props.station ? (card.alert ? valueOf(card.alert) : i18n.t('alerts.noData')) : i18n.t('alerts.noneConcerned')}
                </span>
              </div>
            {/if}
          </li>
        {/each}
      </ul>
    {/if}
  </div>
</TileExpanded>

<style>
  .alerts {
    /* Room on the right for the × of the window. */
    padding: 18px 16px 28px;
  }

  .title {
    margin: 4px 60px 0 2px;
    font-family: var(--font-display);
    font-size: 1.375rem;
    font-weight: var(--display-weight);
    letter-spacing: var(--display-tracking);
    line-height: 1.2;
  }

  .meta {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    margin: 8px 0 0 2px;
    color: var(--ink-soft);
    font-size: 0.8125rem;
    font-weight: 500;
  }

  /* The day as the day cell of a time badge (BadgeTime.svelte). */
  .ticket {
    display: inline-flex;
    align-items: center;
    height: 1.375rem;
    padding: 0 6px;
    border-radius: 5px;
    background: var(--when-today);
    color: var(--when-ink);
    font-size: 0.625rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    line-height: 1.3;
    text-transform: uppercase;
  }

  .ticket[data-when='tomorrow'] {
    background: var(--when-tomorrow);
  }

  .summary {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin: 14px 0 14px;
    padding: 0;
    list-style: none;
  }

  .summary li {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    height: 1.75rem;
    padding: 0 10px;
    border-radius: 999px;
    background: var(--surface-2);
    font-size: 0.75rem;
    font-weight: 600;
  }

  .dot {
    flex: none;
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: var(--alert-bg);
  }

  .card {
    margin: 0 0 10px;
    padding: 14px;
    border-radius: 20px;
    background: var(--surface-2);
    scroll-margin: 12px;
  }

  /* The only card (Spot page): under the heading, no summary between. */
  .card.single {
    margin-top: 14px;
  }

  /* Its count of resorts in place of the family's name. */
  .single .names small {
    color: var(--ink);
    font-size: 0.9375rem;
    font-weight: 700;
  }

  .focus {
    box-shadow: 0 0 0 2px var(--focus);
  }

  .head {
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .badge {
    display: grid;
    place-items: center;
    flex: none;
    width: 2.5rem;
    height: 2.5rem;
    border-radius: 12px;
    background: var(--alert-bg);
    color: var(--alert-ink);
  }

  .badge.small {
    width: 1.75rem;
    height: 1.75rem;
    border-radius: 9px;
  }

  .names {
    flex: 1;
    min-width: 0;
  }

  h3 {
    margin: 0;
    font-size: 1rem;
    font-weight: 700;
    line-height: 1.2;
  }

  .names small {
    display: block;
    margin-top: 2px;
    color: var(--ink-soft);
    font-size: 0.75rem;
  }

  .chip {
    flex: none;
    display: inline-grid;
    place-items: center;
    height: 1.375rem;
    padding: 0 8px;
    border-radius: 999px;
    background: var(--alert-bg);
    color: var(--alert-ink);
    font-size: 0.6875rem;
    font-weight: 700;
  }

  .say {
    margin: 10px 0 0;
    font-size: 0.875rem;
    font-weight: 500;
    line-height: 1.45;
  }

  /* The value placed between the thresholds. */
  .gauge {
    position: relative;
    margin: 36px 2px 2px;
  }

  .bar {
    display: flex;
    gap: 2px;
    height: 8px;
    border-radius: 4px;
    overflow: hidden;
  }

  .bar span {
    flex-basis: 0;
    background: var(--alert-bg);
  }

  .mark {
    position: absolute;
    top: -30px;
    transform: translateX(-50%);
    padding: 2px 7px;
    border-radius: 6px;
    background: var(--ink);
    color: var(--surface);
    font-size: 0.75rem;
    font-weight: 700;
    line-height: 1.4;
    white-space: nowrap;
  }

  .mark::after {
    content: '';
    position: absolute;
    left: 50%;
    bottom: -4px;
    margin-left: -4px;
    border: 4px solid transparent;
    border-bottom: 0;
    border-top-color: var(--ink);
  }

  .pin {
    position: absolute;
    top: -3px;
    width: 4px;
    height: 14px;
    margin-left: -2px;
    border-radius: 2px;
    background: var(--ink);
    box-shadow: 0 0 0 2px var(--surface-2);
  }

  .ticks {
    position: relative;
    height: 1.125rem;
    margin: 4px 2px 0;
    color: var(--ink-faint);
    font-size: 0.6875rem;
  }

  .ticks span {
    position: absolute;
    transform: translateX(-50%);
    white-space: nowrap;
  }

  .lowered {
    margin: 8px 0 0;
    color: var(--ink-soft);
    font-size: 0.75rem;
  }

  .more {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    min-height: 2.75rem;
    margin-top: 6px;
    padding: 0;
    border: 0;
    background: none;
    color: var(--link);
    font: inherit;
    font-size: 0.8125rem;
    font-weight: 700;
    cursor: pointer;
  }

  .rows {
    display: grid;
    gap: 6px;
    margin: 12px 0 0;
    padding: 0;
    list-style: none;
  }

  .row {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    min-height: 2.75rem;
    padding: 8px 10px;
    border: 0;
    border-radius: 12px;
    background: var(--surface);
    color: var(--ink);
    font: inherit;
    text-align: left;
    cursor: pointer;
  }

  .row-name {
    flex: 1;
    min-width: 0;
    font-size: 0.875rem;
    font-weight: 600;
  }

  .row-name small {
    display: block;
    color: var(--ink-soft);
    font-size: 0.6875rem;
    font-weight: 500;
  }

  .row-value {
    flex: none;
    font-size: 0.8125rem;
    font-weight: 700;
  }

  .row > :global(svg),
  .calm-row > :global(svg) {
    flex: none;
    color: var(--ink-faint);
  }

  .calm-head {
    margin: 18px 2px 6px;
    color: var(--ink-soft);
    font-size: 0.8125rem;
    font-weight: 600;
  }

  .calm {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .calm li {
    border-top: 1px solid var(--line);
    border-radius: 10px;
  }

  .calm-row {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    min-height: 2.75rem;
    padding: 8px 2px;
    border: 0;
    background: none;
    color: var(--ink);
    font: inherit;
    text-align: left;
  }

  button.calm-row {
    cursor: pointer;
  }

  .calm-row b {
    flex: 1;
    font-size: 0.875rem;
  }

  .calm-value {
    color: var(--ink-soft);
    font-size: 0.8125rem;
  }

  .more:focus-visible,
  .row:focus-visible,
  .calm-row:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: 2px;
  }
</style>
