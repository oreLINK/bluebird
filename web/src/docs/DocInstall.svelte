<!--
  The phone screen of one step of the install doc (visual `install`,
  config/pages.yaml `docs[].platforms[].browsers[].pages[].screen`): a
  drawing of the browser, never a screenshot, so it stays true in every
  language and both modes. Over a sketch of the site, by `kind`:
    bar          the browser's toolbar at its `edge`, its `items` (`addr` is
                 the address field), the `target` ringed
    sheet        a menu rising from the bottom, its `rows`, the target ringed
    popup        the same menu under the top right corner (Android)
    ios_add      the iOS "Add to Home Screen" sheet, "Add" ringed, the
                 "Open as Web App" switch on
    android_add  an Android dialog (`title`, `button` ringed)
    home         a home screen with the Bluebird icon, ringed
  Decoration of the page's text (PageDoc makes the box inert); colours are
  the `--install-*` tokens, the ring pulses unless motion is reduced.

  <DocInstall screen={page.screen} />
-->
<script lang="ts">
  import { i18n } from '../lib/i18n/i18n.svelte';
  import type { InstallScreen } from '../lib/config';
  import AppLogoMark from '../components/AppLogoMark.svelte';

  let { screen }: { screen: InstallScreen } = $props();

  type IconName = NonNullable<InstallScreen['target']>;

  /** Stroke paths of the browser controls and menu items, on a 24 px grid. */
  const PATHS: Record<Exclude<IconName, 'addr'>, string> = {
    back: 'M15 5l-7 7 7 7',
    more: 'M5 12h.01M12 12h.01M19 12h.01',
    kebab: 'M12 5h.01M12 12h.01M12 19h.01',
    menu: 'M4 7h16M4 12h16M4 17h16',
    share: 'M12 3v12M8 7l4-4 4 4M7 11H5v10h14V11h-2',
    tabs: 'M4 7h13v13H4zM8 4h12v12',
    home: 'M4 11l8-7 8 7v9H4z',
    add: 'M7.5 3.5h9a4 4 0 0 1 4 4v9a4 4 0 0 1-4 4h-9a4 4 0 0 1-4-4v-9a4 4 0 0 1 4-4zM12 8v8M8 12h8',
    star: 'M12 3.5l2.6 5.3 5.9.9-4.2 4.1 1 5.8L12 16.9l-5.3 2.7 1-5.8-4.2-4.1 5.9-.9z',
    copy: 'M8 8h12v12H8zM16 8V4H4v12h4',
    book: 'M3.5 5.5H10a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H3.5zM20.5 5.5H14a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h6.5z',
    install:
      'M8.5 2.5h7A2.5 2.5 0 0 1 18 5v14a2.5 2.5 0 0 1-2.5 2.5h-7A2.5 2.5 0 0 1 6 19V5a2.5 2.5 0 0 1 2.5-2.5zM12 7v7M9 11l3 3 3-3',
  };
  /** The dots of ··· and ⋮ are zero-length strokes: they need a thick round cap. */
  const DOTS = new Set(['more', 'kebab']);
  const APPS = [1, 2, 3, 4, 5, 6, 1, 2, 3, 4, 6];

  const top = $derived(screen.kind === 'popup' || (screen.kind === 'bar' && screen.edge === 'top'));
</script>

{#snippet icon(name: Exclude<IconName, 'addr'>)}
  <svg viewBox="0 0 24 24" aria-hidden="true" stroke-width={DOTS.has(name) ? 4.5 : 2}>
    <path d={PATHS[name]} />
  </svg>
{/snippet}

{#snippet badge(size: number)}
  <span class="app-icon" style="--size: {size}px"><AppLogoMark /></span>
{/snippet}

<div class="phone" class:top>
  <div class="site" aria-hidden="true">
    <span class="brand"><span class="mark"><AppLogoMark /></span>Bluebird</span>
    <span class="block tall"></span>
    <span class="pair"><span class="block"></span><span class="block"></span></span>
    <span class="block"></span>
  </div>

  {#if screen.kind === 'bar'}
    <div class="bar {screen.edge ?? 'bottom'}">
      {#each screen.items ?? [] as item, i (i)}
        {#if item === 'addr'}
          <span class="address">{i18n.t('docs.install.address')}</span>
        {:else}
          <span class="control" class:ring={item === screen.target}>{@render icon(item)}</span>
        {/if}
      {/each}
    </div>
  {:else if screen.kind === 'sheet' || screen.kind === 'popup'}
    <div class="dim"></div>
    <div class="menu {screen.kind}">
      {#if screen.kind === 'sheet'}<span class="grip"></span>{/if}
      {#each screen.rows ?? [] as row, i (i)}
        <span class="row" class:ring={row.target} class:on={row.target}>
          {@render icon(row.icon as Exclude<IconName, 'addr'>)}
          <span class="label">{i18n.pick(row.label)}</span>
        </span>
      {/each}
    </div>
  {:else if screen.kind === 'ios_add'}
    <div class="dim"></div>
    <div class="ios-sheet">
      <div class="ios-head">
        <span class="link">{i18n.t('docs.install.cancel')}</span>
        <strong>{i18n.t('docs.install.homeScreen')}</strong>
        <span class="link strong ring">{i18n.t('docs.install.add')}</span>
      </div>
      <div class="card app">
        {@render badge(40)}
        <span class="names"><strong>Bluebird</strong><span>{i18n.t('docs.install.tagline')}</span></span>
      </div>
      <div class="card switch-row">
        <span>{i18n.t('docs.install.webApp')}</span>
        <span class="switch"></span>
      </div>
    </div>
  {:else if screen.kind === 'android_add'}
    <div class="dim"></div>
    <div class="dialog">
      <strong>{screen.title ? i18n.pick(screen.title) : ''}</strong>
      <span class="app">{@render badge(34)}<span>Bluebird</span></span>
      <span class="buttons">
        <span class="link">{i18n.t('docs.install.cancel')}</span>
        <span class="link strong ring">{screen.button ? i18n.pick(screen.button) : ''}</span>
      </span>
    </div>
  {:else if screen.kind === 'home'}
    <div class="home">
      {#each APPS as app, i (i)}<span class="tile" style="background: var(--install-app-{app})"></span>{/each}
      <span class="ours">
        <span class="ring round">{@render badge(36)}</span>
        <span class="name">Bluebird</span>
      </span>
    </div>
  {/if}
</div>

<style>
  .phone {
    position: relative;
    width: 200px;
    height: 322px;
    box-sizing: border-box;
    overflow: hidden;
    border: 7px solid var(--install-frame);
    border-radius: 34px;
    background: var(--install-screen);
    color: var(--install-ink);
    font-size: 11px;
    line-height: 1.3;
    text-align: start;
  }

  .site {
    position: absolute;
    inset: 0 0 auto;
    display: grid;
    gap: 8px;
    padding: 12px;
  }

  .top .site {
    top: 46px;
  }

  .brand {
    display: flex;
    align-items: center;
    gap: 6px;
    font-size: 13px;
    font-weight: 700;
  }

  .mark {
    width: 24px;
  }

  .mark :global(svg),
  .app-icon :global(svg) {
    display: block;
    width: 100%;
    height: auto;
  }

  .block {
    height: 46px;
    border-radius: 10px;
    background: var(--install-block-soft);
  }

  .block.tall {
    height: 72px;
    background: var(--install-block);
  }

  .pair {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 6px;
  }

  svg {
    display: block;
    width: 15px;
    height: 15px;
    flex: none;
    fill: none;
    stroke: currentColor;
    stroke-linecap: round;
    stroke-linejoin: round;
  }

  .bar {
    position: absolute;
    inset-inline: 0;
    display: flex;
    align-items: center;
    gap: 6px;
    height: 46px;
    box-sizing: border-box;
    padding: 0 8px;
    background: var(--install-bar);
  }

  .bar.bottom {
    bottom: 0;
    border-top: 1px solid var(--install-bar-line);
  }

  .bar.top {
    top: 0;
    border-bottom: 1px solid var(--install-bar-line);
  }

  .address {
    flex: 1;
    min-width: 0;
    height: 28px;
    display: grid;
    place-items: center;
    border-radius: 14px;
    background: var(--install-field);
    color: var(--install-ink-soft);
    font-size: 10px;
  }

  .control {
    flex: none;
    width: 28px;
    height: 28px;
    display: grid;
    place-items: center;
  }

  /* The control to tap: a ring that breathes. */
  .ring {
    border-radius: 10px;
    box-shadow:
      0 0 0 2px var(--install-ring),
      0 0 0 6px var(--install-ring-glow);
    animation: breathe 1.6s ease-in-out infinite;
  }

  .ring.round {
    border-radius: 12px;
  }

  @keyframes breathe {
    50% {
      box-shadow:
        0 0 0 2px var(--install-ring),
        0 0 0 9px transparent;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .ring {
      animation: none;
    }
  }

  .dim {
    position: absolute;
    inset: 0;
    background: var(--install-dim);
  }

  .menu {
    position: absolute;
    display: grid;
    gap: 2px;
    padding: 6px;
    box-sizing: border-box;
    background: var(--install-sheet);
    box-shadow: var(--install-shadow);
  }

  .menu.sheet {
    inset: auto 0 0;
    border-radius: 16px 16px 0 0;
  }

  .menu.popup {
    top: 40px;
    right: 6px;
    width: 160px;
    border-radius: 12px;
  }

  .grip {
    justify-self: center;
    width: 32px;
    height: 4px;
    margin: 2px 0 6px;
    border-radius: 2px;
    background: var(--install-bar-line);
  }

  .row {
    display: flex;
    align-items: center;
    gap: 10px;
    min-height: 34px;
    padding: 0 10px;
    color: var(--install-ink);
  }

  .row svg {
    color: var(--install-ink-soft);
  }

  .row.on {
    background: var(--install-row-on);
    font-weight: 700;
  }

  .label {
    min-width: 0;
  }

  .ios-sheet {
    position: absolute;
    inset: 16px 0 0;
    display: grid;
    align-content: start;
    gap: 10px;
    padding: 10px;
    border-radius: 16px 16px 0 0;
    background: var(--install-sheet-ios);
  }

  .ios-head {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 4px;
    font-size: 10px;
  }

  .link {
    padding: 3px 6px;
    color: var(--install-link);
  }

  .strong {
    font-weight: 700;
  }

  .card {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 10px;
    border-radius: 12px;
    background: var(--install-sheet);
  }

  .switch-row {
    justify-content: space-between;
  }

  .switch {
    position: relative;
    flex: none;
    width: 30px;
    height: 18px;
    border-radius: 9px;
    background: var(--install-switch);
  }

  .switch::after {
    content: '';
    position: absolute;
    top: 2px;
    right: 2px;
    width: 14px;
    height: 14px;
    border-radius: 50%;
    background: var(--install-sheet);
  }

  .names {
    display: grid;
    gap: 2px;
  }

  .names strong {
    font-size: 12px;
  }

  .names span {
    color: var(--install-ink-soft);
    font-size: 10px;
  }

  .app-icon {
    flex: none;
    display: grid;
    place-items: center;
    width: var(--size);
    height: var(--size);
    padding: 0 calc(var(--size) * 0.1);
    box-sizing: border-box;
    border-radius: calc(var(--size) * 0.26);
    background: var(--install-icon);
  }

  .dialog {
    position: absolute;
    inset: 90px 14px auto;
    display: grid;
    gap: 10px;
    padding: 14px;
    border-radius: 20px;
    background: var(--install-sheet);
  }

  .dialog strong {
    font-size: 12px;
  }

  .dialog .app {
    display: flex;
    align-items: center;
    gap: 10px;
    font-weight: 600;
  }

  .buttons {
    display: flex;
    justify-content: flex-end;
    gap: 6px;
  }

  .buttons .link {
    padding: 6px 9px;
    font-weight: 700;
  }

  .home {
    position: absolute;
    inset: 0;
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    grid-auto-rows: 54px;
    justify-items: center;
    gap: 8px;
    padding: 22px 12px;
    background: linear-gradient(160deg, var(--install-wall-1), var(--install-wall-2));
  }

  .tile {
    width: 34px;
    height: 34px;
    border-radius: 10px;
  }

  .ours {
    display: grid;
    justify-items: center;
    align-content: start;
    gap: 4px;
  }

  .ours .name {
    color: var(--install-sheet);
    font-size: 9px;
    font-weight: 600;
  }
</style>
