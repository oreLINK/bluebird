<!--
  Animated background of a `solo` tile (option `effect`, TILES.md §2),
  between its background and its text, in the manner of a weather app: a
  scene whose strength follows the band of the value shown (`strength`,
  lib/stationPage.ts `effectStrength`; null without a value).
    - snow: irregular flakes turning as they fall, on three depths plus a
      few big blurred ones close to the eye, in a gusty wind, from a few
      flurries to a slanted snowstorm, under an overcast sky with drifting
      clouds and a low haze that thicken with the snow; nothing for 0 cm;
    - sun: a painted sky, all on the canvas: gloomy grey under a deck of
      dark-based clouds, then the sun piercing big cumulus with beams, then
      sunny spells between a few white clouds, then full sun in a deep blue
      sky (corona, spikes, lens flare); snowy ridges along the bottom, lost
      in the haze when grey, sparkling with glints in full sun;
    - wind: a windsock on a summit, following the speed shown (hanging,
      filling stripe by stripe from the hoop, straight out and whipping),
      under clouds racing to the left, greyer with the wind, streaks of
      wind and snow blown off the crest;
    - cold: a window pane without a frame, colder and colder: clear glass
      and its reflection, fog and the first frost ferns in the corners,
      ferns growing in from every edge, then a frozen, sparkling pane; the
      frost grows or melts in about two seconds;
    - stake, summit_stake: a red and white snow stake buried by the snow
      on the ground, following the depth shown (whole without snow, its tip
      alone at the top band), realistic snow (crust, grain, wind ripples,
      scour and shadow, spindrift, glints; rocks and dry grass through a
      thin cover), a few flakes; at the summit a crest behind, a stronger
      wind and the stake rimed with ice (tiles/tileSoloStake.ts);
    - bubbles: champagne bubbles rising on the right in the colour of the
      cru (`--solo-bubble-*` per `data-band`), a few slow flat ones for a
      piquette, more, faster and brighter cru by cru, a golden sparkling
      stream for a grand cru (tiles/tileSoloBubbles.ts);
    - sunset: the sun setting in a col between two ranges, from a grey deck
      over the summit to a clear sky on fire: facets of snow lit warm, the
      shade of the Earth climbing them, broken clouds lit from below, pink
      cirrus, soft rays, the disc flattened at the horizon, Venus
      (tiles/tileSoloSunset.ts);
    - the painted scenes (spruce, snow_gun, corduroy, fresh_tracks, corn,
      hoarfrost, wet_snow, piste_totem, whiteout, milky_way, deckchair,
      chains, spindrift): a realistic picture per band
      (tiles/tileSoloStage.ts), dark in both modes;
  Once a scene has settled, `onsettle` lets the tile read the light under
  its texts (`backdrop`, tiles/tileSoloInk.ts) and pick their ink.
  Particles, the sun and wind scenes and the frozen pane are drawn on a canvas
  (tiles/tileSoloScene.ts), the sky and clouds of the snow in CSS; a swipe to another period eases from one scene to the next.
  Inside the tile only (invariant 14); paused off screen; a still frame with
  reduced motion. Decorative: hidden from screen readers.
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import { SoloCanvas, easeScene, isSceneKind, sceneColours, sceneOf, usesCanvas } from './tileSoloScene';
  import { type Backdrop } from './tileSoloInk';
  import { rgbaOf } from './tileSoloColour';

  let {
    kind,
    strength,
    onsettle,
  }: {
    kind: string;
    strength: number | null;
    /** Called once the scene shown has settled (eased in, resized, recoloured): its light can be read (`backdrop`). */
    onsettle?: () => void;
  } = $props();

  let layer = $state<HTMLElement>();
  let canvas = $state<HTMLCanvasElement>();
  let painter = $state<SoloCanvas>();
  let visible = $state(true);

  const target = $derived(sceneOf(kind, strength));
  const particles = $derived(isSceneKind(kind));

  /** The time a new scene takes to ease in and fade over the former one, before its light is read. */
  const SETTLE_MS = 900;
  let settleTimer: ReturnType<typeof setTimeout> | undefined;
  function settling() {
    clearTimeout(settleTimer);
    settleTimer = setTimeout(() => onsettle?.(), SETTLE_MS);
  }
  $effect(() => () => clearTimeout(settleTimer));

  /**
   * What the scene paints under an element of the tile (text, button): the
   * light of the last frame over the card's `--surface` (tileSoloInk.ts);
   * null without a canvas or outside it.
   */
  export function backdrop(el: Element): Backdrop | null {
    const p = painter;
    const box = layer?.getBoundingClientRect();
    if (!p || !box || !layer) return null;
    const r = el.getBoundingClientRect();
    if (r.width === 0 || r.height === 0) return null;
    const [cr, cg, cb] = rgbaOf(getComputedStyle(layer).getPropertyValue('--surface').trim() || '#0b1530');
    return p.backdrop(r.left - box.left, r.top - box.top, r.width, r.height, [cr, cg, cb]);
  }

  function readColours(p: SoloCanvas) {
    if (!layer) return;
    const style = getComputedStyle(layer);
    p.colours = sceneColours((name) => style.getPropertyValue(`--solo-${name}`).trim() || '#fff', kind);
  }

  // The canvas: its size, visibility and colours (light or dark mode).
  $effect(() => {
    const el = layer;
    const surface = canvas;
    if (!el || !surface) return;
    const p = new SoloCanvas(surface);
    p.scene = untrack(() => target);
    readColours(p);
    const fit = () => {
      const box = el.getBoundingClientRect();
      p.resize(box.width, box.height);
      p.draw();
      settling();
    };
    fit();
    painter = p;
    const recolour = () => {
      readColours(p);
      p.draw();
      settling();
    };
    const resize = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(fit);
    resize?.observe(el);
    const seen =
      typeof IntersectionObserver === 'undefined'
        ? null
        : new IntersectionObserver(([entry]) => (visible = entry?.isIntersecting ?? true));
    seen?.observe(el);
    const theme = new MutationObserver(() => requestAnimationFrame(recolour));
    theme.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
    const scheme = matchMedia('(prefers-color-scheme: dark)');
    scheme.addEventListener('change', recolour);
    return () => {
      resize?.disconnect();
      seen?.disconnect();
      theme.disconnect();
      scheme.removeEventListener('change', recolour);
      painter = undefined;
    };
  });

  // The animation: runs while the tile is on screen and something is drawn.
  $effect(() => {
    const p = painter;
    const goal = target;
    if (!p) return;
    untrack(settling);
    // The colours can change with the scene (the bubbles take the colour of the band shown).
    readColours(p);
    if (prefersReducedMotion.current || (!usesCanvas(goal) && !usesCanvas(p.scene))) {
      p.scene = goal;
      p.draw();
      return;
    }
    if (!visible) return;
    let frame = 0;
    let last = performance.now();
    let sinceColours = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
      last = now;
      p.scene = easeScene(p.scene, goal, dt);
      sinceColours += dt;
      if (sinceColours > 1) {
        readColours(p);
        sinceColours = 0;
      }
      p.step(dt);
      if (!usesCanvas(goal) && !usesCanvas(p.scene)) {
        p.scene = goal;
        p.draw();
        return;
      }
      frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  });
</script>

{#if isSceneKind(kind)}
  <div
    class="effect {kind}"
    class:paused={!visible}
    style="--sky: {target.sky}"
    bind:this={layer}
    aria-hidden="true"
  >
    {#if kind === 'snow'}
      <i class="sky"></i>
      <i class="cloud s1"></i>
      <i class="cloud s2"></i>
      <i class="cloud s3"></i>
      <i class="haze"></i>
    {/if}
    {#if particles}<canvas bind:this={canvas}></canvas>{/if}
  </div>
{/if}

<style>
  .effect {
    position: absolute;
    inset: 0;
    overflow: hidden;
    pointer-events: none;
  }

  .effect i,
  canvas {
    position: absolute;
    display: block;
  }

  canvas {
    inset: 0;
    width: 100%;
    height: 100%;
  }

  .effect i {
    transition: opacity 0.9s ease;
  }

  .paused i {
    animation-play-state: paused;
  }

  /* Snow: an overcast sky from the top, low clouds drifting along the top
     edge and a haze at the bottom (less visibility), all heavier with the snow. */
  .sky {
    inset: 0;
    background: linear-gradient(180deg, var(--solo-overcast) 0%, transparent 80%);
    opacity: var(--sky);
  }

  .haze {
    inset: auto 0 0 0;
    height: 50%;
    background: linear-gradient(0deg, var(--solo-overcast), transparent);
    opacity: calc(var(--sky) * 0.7);
  }

  /* Low snow clouds: soft lobes drifting slowly along the top edge. */
  .cloud {
    width: 280px;
    height: 96px;
    background:
      radial-gradient(closest-side, var(--solo-cloud), transparent) 30% 0 / 46% 70% no-repeat,
      radial-gradient(closest-side, var(--solo-cloud), transparent) 70% 12% / 40% 62% no-repeat,
      radial-gradient(closest-side, var(--solo-cloud), transparent) 0 75% / 52% 62% no-repeat,
      radial-gradient(closest-side, var(--solo-cloud), transparent) 34% 10% / 50% 92% no-repeat,
      radial-gradient(closest-side, var(--solo-cloud), transparent) 72% 25% / 46% 80% no-repeat,
      radial-gradient(closest-side, var(--solo-cloud), transparent) 100% 85% / 48% 58% no-repeat;
    filter: blur(2px);
    animation: drift 58s ease-in-out infinite alternate;
  }

  .s1 {
    top: -46px;
    left: -60px;
    opacity: calc(var(--sky) * 0.9);
  }

  .s2 {
    top: -54px;
    left: 32%;
    opacity: calc(var(--sky) * 0.75);
    animation-duration: 74s;
    animation-delay: -30s;
  }

  .s3 {
    top: -40px;
    right: -80px;
    opacity: calc(var(--sky) * 0.85);
    animation-duration: 66s;
    animation-delay: -12s;
  }

  @keyframes drift {
    from {
      transform: translateX(-18px);
    }
    to {
      transform: translateX(22px);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .effect i {
      animation: none;
      transition: none;
    }
  }
</style>
