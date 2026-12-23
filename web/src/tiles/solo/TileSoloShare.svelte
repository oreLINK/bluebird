<!--
  Share button of a solo tile (TILES.md §2), bottom right, just left of the
  swipe arrow: the share icon alone, opening a Liquid Glass menu
  above it (a native popover: top layer, a tap outside or Escape closes
  it, focus back on the button) with the two formats of the image, Post
  (4:5, messages and feeds) and Story (9:16, full screen).
  Choosing one draws the image of the panel shown on the device
  (tiles/tileSoloShareRender.ts), in the language and appearance of the site, then
  opens the system share sheet with it (Web Share API with files). Where
  files cannot be shared the image is downloaded. A browser that refuses
  the share sheet once the image is ready (the tap is too old) gets a
  second button, "Partager", that opens it at once.
-->
<script lang="ts">
  import Icon from '../../components/Icon.svelte';
  import { type SiteStation, massifs } from '../../lib/config';
  import { formatShortDate } from '../../lib/format';
  import { i18n } from '../../lib/i18n/i18n.svelte';
  import type { MessageKey } from '../../lib/i18n/core';
  import { itemLabel, itemNote } from '../../lib/kpiView';
  import { issueParts, officialIssue, withIssue } from '../../lib/official';
  import { TONE_ICONS, slotDates } from '../../lib/periods';
  import {
    SHARE_FORMATS,
    type ShareFormat,
    menuPosition,
    shareFileName,
    siteAddress,
    sourceLines,
    splitValue,
  } from '../../lib/shareImage';
  import type { SoloPanel, SoloTile } from '../../lib/stationPage';
  import { dayPhase } from '../../lib/timeOfDay';
  import { type ShareContent, renderShare } from './tileSoloShareRender';

  let {
    solo,
    panel,
    station,
    host,
    effectKind,
    strength,
    top,
  }: {
    solo: SoloTile;
    panel: SoloPanel;
    station: SiteStation;
    /** The tile: the image reads its tokens (appearance, scale level). */
    host: HTMLElement | undefined;
    effectKind: string;
    strength: number | null;
    /** Top level of a scale ("/5"). */
    top: number;
  } = $props();

  const uid = $props.id();
  const menuId = `share-${uid}`;

  let button = $state<HTMLButtonElement>();
  let menu = $state<HTMLElement>();
  let open = $state(false);
  let busy = $state(false);
  let message = $state('');
  /** An image ready to share again by hand (the browser refused the first share). */
  let ready = $state<{ file: File; data: ShareData } | null>(null);

  const LABELS: Record<ShareFormat, { name: MessageKey; hint: MessageKey; icon: string }> = {
    post: { name: 'share.post', hint: 'share.postHint', icon: 'frame-post' },
    story: { name: 'share.story', hint: 'share.storyHint', icon: 'frame-story' },
  };
  const DOTS = { low: 1, medium: 2, high: 3 } as const;

  const title = $derived(i18n.pick(solo.tile.title ?? solo.kpi.name));

  function content(format: ShareFormat): ShareContent {
    const item = panel.item;
    const label = item ? itemLabel(panel.view, item, i18n.locale) : '';
    const step = item?.step;
    const time = panel.time;
    const dates = slotDates(panel.slot, panel.view.timezone);
    const night = time.when === 'tonight';
    const moment =
      time.moment && time.tone
        ? { text: i18n.pick(time.moment), tone: time.tone, icon: TONE_ICONS[time.tone] }
        : night
          ? { text: i18n.pick(time.day), tone: 'night', icon: TONE_ICONS.night }
          : null;
    const level = item?.reliability;
    const reliability = level
      ? i18n.t('share.reliability', { level: i18n.t(`reliability.${level}`) })
      : '';
    const massif = massifs.find((m) => m.id === station.massifId);
    return {
      format,
      station: station.shortName ?? station.name ?? station.id,
      massif: massif ? i18n.pick(massif.name) : '',
      title,
      icon: solo.tile.icon,
      certified: Boolean(solo.kpi.certified),
      value: step ? { number: label, unit: `/${top}` } : splitValue(label),
      step: step ? i18n.pick(step.label) : null,
      band: item?.tone && !step ? { tone: item.tone, name: itemNote(item, i18n.locale) } : null,
      verdict: panel.verdict ? i18n.pick(panel.verdict) : '',
      day: { text: formatShortDate(dates.date, i18n.locale), when: time.when },
      moment,
      reliability: level
        ? { dots: DOTS[level], text: reliability.charAt(0).toLocaleUpperCase(i18n.locale) + reliability.slice(1) }
        : null,
      address: siteAddress(location.origin, import.meta.env.BASE_URL),
      sources: withIssue(
        sourceLines(panel.view.sources).map((names) => i18n.t('share.sources', { names })),
        issueStamp(),
      ),
      effect: { kind: effectKind, strength },
      scale: Boolean(step),
      phase: dayPhase(new Date(), panel.view.timezone),
    };
  }

  /** "publié le Jeu. 14 janv. à 16:00" for a certified KPI with an issue driver (lib/official.ts). */
  function issueStamp(): string | null {
    const issued = officialIssue(solo.kpi, [panel.item?.entry]);
    return issued ? i18n.t('share.issued', issueParts(issued, i18n.locale, panel.view.timezone)) : null;
  }

  function shareText(): string {
    const item = panel.item;
    const label = item ? itemLabel(panel.view, item, i18n.locale) : '';
    const value = item?.step ? `${label}/${top} ${i18n.pick(item.step.label)}` : label;
    return i18n.t('share.text', {
      title,
      station: station.shortName ?? station.name ?? station.id,
      period: i18n.pick(panel.time.label),
      value,
    });
  }

  function download(file: File) {
    const url = URL.createObjectURL(file);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.name;
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }

  function close() {
    if (menu?.matches(':popover-open')) menu.hidePopover();
  }

  /** Opens the share sheet; `false` when the browser refused it without the user. */
  async function send(data: ShareData): Promise<boolean> {
    try {
      await navigator.share(data);
      close();
      return true;
    } catch (error) {
      const name = error instanceof DOMException ? error.name : '';
      if (name === 'AbortError') {
        close();
        return true;
      }
      if (name === 'NotAllowedError') return false;
      throw error;
    }
  }

  async function choose(format: ShareFormat) {
    if (!host || busy) return;
    busy = true;
    ready = null;
    message = i18n.t('share.making');
    try {
      const blob = await renderShare(host, content(format));
      const item = panel;
      const file = new File([blob], shareFileName(station.id, solo.kpi.id, item.key, format), {
        type: 'image/png',
      });
      // Closed meanwhile: the user changed their mind.
      if (!menu?.matches(':popover-open')) return;
      const data: ShareData = { files: [file], title, text: shareText(), url: location.href };
      if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
        message = '';
        if (!(await send(data))) {
          ready = { file, data };
          message = i18n.t('share.ready');
        }
      } else {
        download(file);
        message = i18n.t('share.downloaded');
      }
    } catch {
      message = i18n.t('share.failed');
    } finally {
      busy = false;
    }
  }

  async function sendReady() {
    const shared = ready;
    if (!shared) return;
    try {
      if (!(await send(shared.data))) {
        download(shared.file);
        message = i18n.t('share.downloaded');
      }
      ready = null;
    } catch {
      download(shared.file);
      message = i18n.t('share.downloaded');
      ready = null;
    }
  }

  /** Places the menu above the button (below when there is no room), inside the window. */
  function place() {
    if (!button || !menu) return;
    // Layout size: the opening animation scales the menu's box.
    const at = menuPosition(
      button.getBoundingClientRect(),
      { width: menu.offsetWidth || 236, height: menu.offsetHeight || 170 },
      { width: window.innerWidth, height: window.innerHeight },
    );
    menu.style.left = `${at.left}px`;
    menu.style.top = `${at.top}px`;
    // The menu grows out of the button and folds back into it.
    const b = button.getBoundingClientRect();
    menu.style.setProperty('--origin', `${b.left + b.width / 2 - at.left}px ${b.top + b.height / 2 - at.top}px`);
  }

  $effect(() => {
    const el = menu;
    if (!el) return;
    const before = (event: Event) => {
      open = (event as ToggleEvent).newState === 'open';
      if (!open) return;
      message = '';
      ready = null;
      place();
    };
    const toggled = (event: Event) => {
      if ((event as ToggleEvent).newState !== 'open') return;
      place();
      el.querySelector<HTMLButtonElement>('.option')?.focus();
      window.addEventListener('scroll', close, { passive: true, once: true });
      window.addEventListener('resize', close, { once: true });
    };
    el.addEventListener('beforetoggle', before);
    el.addEventListener('toggle', toggled);
    return () => {
      el.removeEventListener('beforetoggle', before);
      el.removeEventListener('toggle', toggled);
      window.removeEventListener('scroll', close);
      window.removeEventListener('resize', close);
    };
  });
</script>

<button
  type="button"
  class="share"
  class:open
  bind:this={button}
  popovertarget={menuId}
  aria-label={i18n.t('share.button', { title })}
>
  <Icon name="share" size={17} />
</button>

<div class="menu" id={menuId} popover="auto" bind:this={menu} aria-labelledby="{menuId}-heading">
  <p class="heading" id="{menuId}-heading">{i18n.t('share.menu')}</p>
  {#each SHARE_FORMATS as format (format)}
    <button type="button" class="option" disabled={busy} onclick={() => choose(format)}>
      <span class="frame"><Icon name={LABELS[format].icon} size={26} /></span>
      <span class="labels">
        <span class="name">{i18n.t(LABELS[format].name)}</span>
        <span class="hint">{i18n.t(LABELS[format].hint)}</span>
      </span>
    </button>
  {/each}
  {#if ready}
    <button type="button" class="option send" onclick={sendReady}>
      <span class="frame"><Icon name="share" size={20} /></span>
      <span class="name">{i18n.t('share.send')}</span>
    </button>
  {/if}
  <p class="status" role="status">{message}</p>
</div>

<style>
  /* The share icon alone, bottom right, just left of the arrow column
     (arrows: 24px wide at right: 2px); a 32px tap target. */
  .share {
    position: absolute;
    right: 26px;
    bottom: 6px;
    z-index: 3;
    display: grid;
    place-items: center;
    width: 32px;
    height: 32px;
    padding: 0;
    border: 0;
    border-radius: 50%;
    background: none;
    color: inherit;
    opacity: 0.75;
    cursor: pointer;
    transition: opacity 0.2s ease;
  }

  .share:hover,
  .share:focus-visible,
  .share.open {
    opacity: 1;
  }

  .share:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: 0;
  }

  /* The menu: Liquid Glass in the top layer. The tile's colours and text
     shadow never reach it (it is still inside the tile in the DOM). */
  .menu {
    position: fixed;
    inset: auto;
    width: 236px;
    margin: 0;
    padding: 8px;
    box-sizing: border-box;
    border-radius: var(--radius-l);
    border: 1px solid var(--glass-edge);
    background: var(--menu-glass);
    box-shadow:
      inset 0 1px 0 var(--glass-hi),
      var(--menu-shadow);
    -webkit-backdrop-filter: blur(24px) saturate(180%);
    backdrop-filter: blur(24px) saturate(180%);
    color: var(--ink);
    font-family: var(--font-sans);
    font-size: 1rem;
    text-shadow: none;
    /* Closed (and where the opening starts): folded into the button. */
    opacity: 0;
    transform: scale(0.35);
    transform-origin: var(--origin, 100% 100%);
    /* Closing: a quick fold back into the button. */
    transition:
      opacity 0.16s ease-in,
      transform 0.2s cubic-bezier(0.5, 0, 0.75, 0.3),
      display 0.2s allow-discrete,
      overlay 0.2s allow-discrete;
  }

  /* Opening: the glass grows out of the button on a soft spring (a slight
     overshoot, then it settles), the way Liquid Glass menus morph from
     their control; the rows follow a beat later. */
  .menu:popover-open {
    display: grid;
    gap: 2px;
    opacity: 1;
    transform: none;
    transition:
      opacity 0.18s ease-out,
      transform 0.5s linear(0, 0.077, 0.253, 0.462, 0.661, 0.826, 0.947, 1.025, 1.068, 1.083, 1.08, 1.067, 1.05, 1.033, 1.018, 1.007, 0.999, 0.995, 0.993, 0.994, 0.997, 1),
      display 0.5s allow-discrete,
      overlay 0.5s allow-discrete;
  }

  @starting-style {
    .menu:popover-open {
      opacity: 0;
      transform: scale(0.35);
    }
  }

  .menu > * {
    transition:
      opacity 0.1s ease-in,
      transform 0.2s ease-in;
  }

  .menu:popover-open > * {
    opacity: 1;
    transform: none;
    transition:
      opacity 0.22s ease-out 0.08s,
      transform 0.42s linear(0, 0.077, 0.253, 0.462, 0.661, 0.826, 0.947, 1.025, 1.068, 1.083, 1.08, 1.067, 1.05, 1.033, 1.018, 1.007, 0.999, 0.995, 0.993, 0.994, 0.997, 1) 0.08s;
  }

  .menu:popover-open > :nth-child(3) {
    transition-delay: 0.12s;
  }

  @starting-style {
    .menu:popover-open > * {
      opacity: 0;
      transform: translateY(6px) scale(0.97);
    }
  }

  .heading {
    margin: 0;
    padding: 6px 12px;
    font-size: 0.78rem;
    font-weight: 600;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--ink-soft);
  }

  .option {
    display: flex;
    align-items: center;
    gap: 12px;
    width: 100%;
    min-height: 3rem;
    padding: 8px 12px;
    border: 0;
    border-radius: 16px;
    background: none;
    color: inherit;
    font: inherit;
    text-align: left;
    cursor: pointer;
  }

  .option:hover,
  .option:focus-visible {
    background: var(--menu-row);
  }

  .option:focus-visible {
    outline: 3px solid var(--focus);
    outline-offset: -3px;
  }

  .option:disabled {
    cursor: progress;
    opacity: 0.6;
  }

  .frame {
    display: grid;
    place-items: center;
    width: 30px;
    flex: none;
  }

  .labels {
    display: grid;
    gap: 1px;
  }

  .name {
    font-weight: 600;
  }

  .hint {
    font-size: 0.8rem;
    color: var(--ink-soft);
  }

  .status:empty {
    display: none;
  }

  .status {
    margin: 0;
    padding: 4px 12px 6px;
    font-size: 0.85rem;
    color: var(--ink-soft);
  }

  @supports not ((backdrop-filter: blur(1px)) or (-webkit-backdrop-filter: blur(1px))) {
    .menu {
      background: var(--surface);
    }
  }

  @media (prefers-reduced-transparency: reduce) {
    .menu {
      background: var(--surface);
      -webkit-backdrop-filter: none;
      backdrop-filter: none;
    }
  }

  /* Reduced motion: a plain fade, no growth. */
  @media (prefers-reduced-motion: reduce) {
    .share,
    .menu > *,
    .menu:popover-open > * {
      transition: none;
    }

    .menu,
    .menu:popover-open {
      transform: none;
      transition:
        opacity 0.12s linear,
        display 0.12s allow-discrete,
        overlay 0.12s allow-discrete;
    }

    @starting-style {
      .menu:popover-open,
      .menu:popover-open > * {
        transform: none;
      }
    }
  }
</style>
