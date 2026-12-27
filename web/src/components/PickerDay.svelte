<!--
  The date menu (design M4): a pill filled with the day colour of the chosen
  day (--when-today, -tomorrow, -weekend, -later: the exact colour of the
  time badge's day cell, white text), a calendar icon and the badge's short
  label in capitals ("AUJ.", "DEM.", "SAM. 16"), opening a calendar (AppMenu.svelte: native
  popover, light dismiss, focus on the chosen day). The calendar shows two
  weeks, Monday first, holding the days of the horizon (`horizon_days` of
  config/periods.yaml; lib/dayCalendar.ts): a heading with the month
  ("Janvier – février 2027" across two months) and "7 jours de prévision",
  the weekday initials (Saturday and Sunday in bronze), then one button per
  day of the horizon with a bar in its day colour (--when-*), today ringed,
  the chosen day filled; a day already over is disabled, the days outside
  the horizon drawn faint. The arrow keys move between the days. The foot
  is a band of the same colour along the menu's bottom edge: the chosen day
  written once, in words, and a button back to today only when another day
  is chosen. A tap on another day turns the pill, the band and the cell to
  its colour (0.45 s), then folds the menu (CLOSE_AFTER_MS; at once with
  reduced motion). Used by the Spot page, the
  station page and the floating row of the KPI view
  (lib/dayChoice.svelte.ts keeps the day).
-->
<script lang="ts">
  import { massifs } from '../lib/config';
  import { calendarCells, calendarStep, calendarTitle, dayTint } from '../lib/dayCalendar';
  import { formatLongDate, weekdayInitials } from '../lib/format';
  import { i18n } from '../lib/i18n/i18n.svelte';
  import { type DayBadge, addDays, dayBadge, periodsFile, skiDayAt } from '../lib/periods';
  import { SPOT_DAYS, type SpotDay } from '../lib/spot';
  import { motion } from '../lib/transitions';
  import AppMenu from './AppMenu.svelte';
  import Icon from './Icon.svelte';

  let {
    value,
    refDay,
    available = SPOT_DAYS,
    size = 'small',
    onchange,
  }: {
    value: SpotDay;
    /** Ski day of offset 0 (YYYY-MM-DD); the visitor's ski day while the data loads. */
    refDay?: string;
    /** Days that can be chosen (a day already over is disabled). */
    available?: readonly SpotDay[];
    /** `small`: the header's floating row; `medium`: the Spot and station pages. */
    size?: 'small' | 'medium';
    onchange: (day: SpotDay) => void;
  } = $props();

  const ref = $derived(refDay ?? skiDayAt(Date.now(), massifs[0]?.timezone ?? 'UTC'));
  const cells = $derived(calendarCells(ref, SPOT_DAYS.length));
  const initials = $derived(weekdayInitials(i18n.locale));
  const title = $derived(calendarTitle(ref, SPOT_DAYS.length, i18n.locale));
  const capitalize = (text: string) => text.charAt(0).toLocaleUpperCase(i18n.locale) + text.slice(1);

  /** How long the new colour shows in the open menu before it folds. */
  const CLOSE_AFTER_MS = 320;

  const badgeOf = (offset: number): DayBadge | undefined => dayBadge(addDays(ref, offset), ref);

  /** "Demain, jeudi 14 janvier", "Samedi 16 janvier". */
  function nameOf(offset: number): string {
    const long = formatLongDate(addDays(ref, offset), i18n.locale);
    const named = periodsFile.badge_days?.[offset] ? periodsFile.days?.[offset] : undefined;
    return named ? i18n.t('day.named', { name: i18n.pick(named), date: long }) : capitalize(long);
  }

  const chosen = $derived(badgeOf(value));
  const tint = $derived(chosen ? dayTint(chosen.when) : undefined);

  let closing: ReturnType<typeof setTimeout> | undefined;

  function choose(day: SpotDay, close: () => void) {
    if (!available.includes(day)) return;
    clearTimeout(closing);
    if (day === value) return close();
    onchange(day);
    // Let the new colour reach the band and the pill before folding.
    const wait = motion(CLOSE_AFTER_MS);
    if (wait) closing = setTimeout(close, wait);
    else close();
  }

  $effect(() => () => clearTimeout(closing));

  function keydown(event: KeyboardEvent) {
    const from = (event.target as HTMLElement).closest<HTMLElement>('[data-offset]');
    if (!from) return;
    const offset = Number(from.dataset.offset);
    const next = calendarStep(offset, event.key, available);
    if (next === offset && !event.key.startsWith('Arrow')) return;
    event.preventDefault();
    from.parentElement?.querySelector<HTMLButtonElement>(`[data-offset="${next}"]`)?.focus();
  }
</script>

<AppMenu
  label={i18n.t('day.open', { day: nameOf(value) })}
  heading={i18n.t('day.heading')}
  width={340}
  {size}
  {tint}
>
  {#snippet pill()}
    <Icon name="calendar" size={16} class="day-icon" />
    {#if chosen}<span class="day-label">{i18n.pick(chosen.label)}</span>{/if}
  {/snippet}
  {#snippet head()}
    <div class="head">
      <p class="month">{title}</p>
      <p class="count">{i18n.t('day.forecast', { count: String(SPOT_DAYS.length) })}</p>
    </div>
  {/snippet}
  {#snippet children(close)}
    <!-- svelte-ignore a11y_no_static_element_interactions -->
    <div class="grid" onkeydown={keydown}>
      {#each initials as initial, i (i)}
        <span class="initial" class:weekend={i >= 5} aria-hidden="true">{initial}</span>
      {/each}
      {#each cells as cell (cell.iso)}
        {#if cell.offset === null}
          <span class="off" aria-hidden="true">{cell.date}</span>
        {:else}
          {@const offset = cell.offset}
          {@const over = !available.includes(offset)}
          <button
            type="button"
            class="option cell"
            class:today={offset === 0}
            class:weekend={cell.weekend}
            data-offset={offset}
            data-when={badgeOf(offset)?.when}
            aria-pressed={offset === value}
            aria-label={over ? i18n.t('day.over', { date: nameOf(offset) }) : nameOf(offset)}
            disabled={over}
            onclick={() => choose(offset, close)}
          >
            <span class="date tabular">{cell.date}</span>
            <i class="bar" aria-hidden="true"></i>
          </button>
        {/if}
      {/each}
    </div>
  {/snippet}
  {#snippet foot(close)}
    <div class="foot" data-when={chosen?.when}>
      <p class="name">{nameOf(value)}</p>
      {#if value !== 0 && available.includes(0)}
        <button type="button" class="back-today" onclick={() => choose(0, close)}>
          {i18n.t('spot.today')}
        </button>
      {/if}
    </div>
  {/snippet}
</AppMenu>

<style>
  :global(.day-icon) {
    flex: none;
  }

  /* The short label of the time badge's day cell, as on the tiles. */
  .day-label {
    font-size: 0.6875rem;
    font-weight: 700;
    letter-spacing: 0.06em;
    /* ≥ 1.3: accents of capitals (MAÑ.) stay whole. */
    line-height: 1.3;
    text-transform: uppercase;
    white-space: nowrap;
  }

  .head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    gap: 8px;
    padding: 6px 8px 8px;
  }

  .month {
    margin: 0;
    font-size: 1rem;
    font-weight: 700;
  }

  .count {
    margin: 0;
    font-size: 0.75rem;
    color: var(--ink-soft);
    white-space: nowrap;
  }

  .grid {
    display: grid;
    grid-template-columns: repeat(7, minmax(0, 1fr));
    gap: 4px;
    padding: 0 4px;
  }

  .initial {
    padding-bottom: 2px;
    text-align: center;
    font-size: 0.6875rem;
    font-weight: 700;
    color: var(--ink-soft);
  }

  .initial.weekend {
    color: var(--when-weekend-ink);
  }

  .off,
  .cell {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 4px;
    height: 2.875rem;
    font-size: 0.9375rem;
  }

  .off {
    font-weight: 500;
    color: var(--ink-faint);
    opacity: 0.6;
  }

  [data-when='today'] {
    --w: var(--when-today);
  }
  [data-when='tomorrow'] {
    --w: var(--when-tomorrow);
  }
  [data-when='weekend'] {
    --w: var(--when-weekend);
  }
  [data-when='later'] {
    --w: var(--when-later);
  }

  .cell {
    padding: 0;
    border: 1px solid var(--line);
    border-radius: 12px;
    background: color-mix(in srgb, var(--ink) 5%, transparent);
    color: var(--ink);
    font: inherit;
    font-size: 0.9375rem;
    font-weight: 600;
    cursor: pointer;
    transition:
      background-color 0.45s ease,
      border-color 0.45s ease,
      color 0.45s ease;
  }

  .cell.weekend {
    border-color: color-mix(in srgb, var(--when-weekend) 55%, var(--line));
  }

  .cell.today {
    border: 2px solid var(--focus);
  }

  .bar {
    width: 14px;
    height: 3px;
    border-radius: 2px;
    background: var(--w, var(--line));
    transition: background-color 0.45s ease;
  }

  .cell:hover:not(:disabled) {
    background: var(--menu-row);
  }

  .cell[aria-pressed='true'] {
    border-color: var(--w);
    background: var(--w);
    color: var(--when-ink);
  }

  .cell.today[aria-pressed='true'] {
    border-color: var(--focus);
  }

  .cell[aria-pressed='true'] .bar {
    background: var(--when-ink);
  }

  .cell:disabled {
    opacity: 0.4;
    cursor: default;
  }

  .cell:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: 2px;
  }

  /* A band in the day colour along the menu's bottom edge (the menu's
     padding is 8px; its rounded corners clip the band). */
  .foot {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 3.75rem;
    box-sizing: border-box;
    margin: 8px -8px -8px;
    padding: 10px 12px 10px 16px;
    background: var(--w);
    color: var(--when-ink);
    transition: background-color 0.45s ease;
  }

  .name {
    flex: 1;
    min-width: 0;
    margin: 0;
    overflow: hidden;
    font-size: 0.875rem;
    font-weight: 600;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .back-today {
    position: relative;
    flex: none;
    height: 2.25rem;
    padding: 0 12px;
    border: 1px solid color-mix(in srgb, var(--when-ink) 55%, transparent);
    border-radius: 999px;
    background: color-mix(in srgb, var(--when-ink) 12%, transparent);
    color: var(--when-ink);
    font: inherit;
    font-size: 0.8125rem;
    font-weight: 600;
    cursor: pointer;
  }

  /* A 44 px tap target around the 36 px button. */
  .back-today::after {
    content: '';
    position: absolute;
    inset: -4px 0;
  }

  .back-today:hover {
    background: color-mix(in srgb, var(--when-ink) 22%, transparent);
  }

  /* On the band the focus ring takes the band's ink. */
  .back-today:focus-visible {
    outline: 3px solid var(--when-ink);
    outline-offset: 2px;
  }

  @media (prefers-reduced-motion: reduce) {
    .cell,
    .bar,
    .foot {
      transition: none;
    }
  }
</style>
