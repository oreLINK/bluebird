<!--
  The alerts window (lib/alerts.ts), opened by a tap on a family of the
  alert capsule (AlertCapsule.svelte), in the window of the expanded tiles
  (parts/TileExpanded.svelte, grown out of the round). The tapped family
  alone: its name as the heading, the day (a time badge) and what it covers
  (the resorts within reach, or the resort), then one card at any level:
  its icon, what it concerns, the level, its sentence (`say` of the family).

  Spot page (`spot`): the number of resorts concerned and their rows, worst
  first, each a button opening that resort's station page on the family's
  tile (`ongo(stationId, familyId)`); none: "Aucune station concernée".
  Station page (`station`): the resort's value on a gauge between the
  thresholds, a note when a danger was lowered for a low reliability, and
  "Aller à la tuile", which closes the window and scrolls to the tile
  (`ontile(familyId)`). A ski area (its `rows`) reads like the Spot page:
  the number of its stations concerned and their rows (`ongo`), then
  "Aller à la tuile" for the area's tile.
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
    alertValue,
  } from '../../lib/alerts';
  import { formatDriver, formatPercent } from '../../lib/format';
  import type { AlertFamily } from '../../lib/generated/layout';
  import { i18n } from '../../lib/i18n/i18n.svelte';
  import { displayOf } from '../../lib/kpiView';
  import { periodsFile } from '../../lib/periods';
  import type { SpotDay } from '../../lib/spot';
  import TileExpanded from '../parts/TileExpanded.svelte';

  type Props = {
    from: DOMRect | null;
    day: SpotDay;
    /** The family tapped: the only one shown. */
    focus: string;
    /** What the window covers ("Stations à moins de 3 h de Toulouse", the resort's name). */
    scope: string;
    /** Short name of a resort (rows). */
    nameOf: (stationId: string) => string;
    /** A row tapped: that resort's page, on the family's tile. */
    ongo: (stationId: string, familyId: string) => void;
    onclose: () => void;
  } & (
    | { spot: FamilyAlerts[]; station?: never }
    | {
        station: { alerts: FamilyAlert[]; tileOf: (kpiId: string) => string | undefined };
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
    /** Several resorts (the Spot page, a ski area): those concerned, worst first. */
    rows: StationAlert[] | null;
    /** One resort: its alert, on a gauge. */
    alert: StationAlert | null;
  }

  const card = $derived.by<Card | null>(() => {
    if (props.spot) {
      const f = props.spot.find((x) => x.family.id === props.focus);
      return f ? { family: f.family, level: f.level, rows: f.rows, alert: null } : null;
    }
    const f = props.station.alerts.find((x) => x.family.id === props.focus);
    if (!f) return null;
    return f.rows
      ? { family: f.family, level: f.level, rows: f.rows, alert: null }
      : { family: f.family, level: f.level, rows: null, alert: f.alert };
  });
  const dayLabel = $derived(i18n.pick(periodsFile.badge_days?.[props.day === 'today' ? 0 : 1]?.label) || '');
  const title = $derived(card ? i18n.pick(card.family.name) : i18n.t('alerts.title'));

  const valueOf = (alert: StationAlert) => alertValue(alert, i18n.locale);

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
    if (n === 0) return i18n.t('alerts.noneConcerned');
    return i18n.t(n === 1 ? 'alerts.concernedOne' : 'alerts.concernedMany', { n: String(n) });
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
  <div class="alerts">
    <h2 id="{uid}-title" class="title" data-fade>{title}</h2>
    <p class="meta" data-fade>
      <span class="ticket" data-when={props.day}>{dayLabel}</span>
      <span>{props.scope}</span>
    </p>

    {#if card}
      <section class="card" aria-labelledby="{uid}-title">
        <div class="head">
          <span class="badge" data-alert={ALERT_LEVEL_IDS[card.level]} aria-hidden="true">
            <Icon name={card.family.icon} size={20} />
          </span>
          <span class="names">
            {#if card.rows}
              <strong>{concerned(card.rows.length)}</strong>
            {:else}
              <strong>{card.alert ? valueOf(card.alert) : i18n.t('alerts.noData')}</strong>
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
        {/if}

        {#if card.rows?.length}
          <ul class="rows">
            {#each card.rows as row (row.item.stationId)}
              <li>
                <button type="button" class="row" onclick={() => props.ongo(row.item.stationId, card.family.id)}>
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

        {#if props.station && (card.alert || card.rows) && props.station.tileOf(card.family.kpi)}
          <button type="button" class="more" onclick={() => toTile(card.family.id)}>
            {i18n.t('alerts.toTile', { tile: props.station.tileOf(card.family.kpi) ?? '' })}
            <Icon name="chevron-right" size={16} />
          </button>
        {/if}
      </section>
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

  .dot {
    flex: none;
    width: 10px;
    height: 10px;
    border-radius: 50%;
    background: var(--alert-bg);
  }

  .card {
    margin: 14px 0 0;
    padding: 14px;
    border-radius: 20px;
    background: var(--surface-2);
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

  .names {
    flex: 1;
    min-width: 0;
  }

  /* The count of resorts (Spot, a ski area) or the resort's value (station). */
  .names strong {
    display: block;
    font-size: 0.9375rem;
    font-weight: 700;
    line-height: 1.3;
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

  .row > :global(svg) {
    flex: none;
    color: var(--ink-faint);
  }

  .more:focus-visible,
  .row:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: 2px;
  }
</style>
