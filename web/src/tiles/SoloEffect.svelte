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
      wind and the stake rimed with ice (tiles/soloStake.ts);
  Particles, the sun and wind scenes and the frozen pane are drawn on a canvas
  (tiles/soloScene.ts), the sky and clouds of the snow in CSS; a swipe to another period eases from one scene to the next.
  Inside the tile only (invariant 14); paused off screen; a still frame with
  reduced motion. Decorative: hidden from screen readers.
-->
<script lang="ts">
  import { untrack } from 'svelte';
  import { prefersReducedMotion } from 'svelte/motion';
  import { DEFAULT_COLOURS, SoloCanvas, easeScene, isSceneKind, sceneOf, usesCanvas } from './soloScene';
  import { stakeColours } from './soloStake';

  let { kind, strength }: { kind: string; strength: number | null } = $props();

  let layer = $state<HTMLElement>();
  let canvas = $state<HTMLCanvasElement>();
  let painter = $state<SoloCanvas>();
  let visible = $state(true);

  const target = $derived(sceneOf(kind, strength));
  const particles = $derived(isSceneKind(kind));

  function readColours(p: SoloCanvas) {
    if (!layer) return;
    const style = getComputedStyle(layer);
    const token = (name: string) => style.getPropertyValue(`--solo-${name}`).trim() || '#fff';
    const three = (name: string) => [token(`${name}-1`), token(`${name}-2`), token(`${name}-3`)] as const;
    p.colours = {
      ...DEFAULT_COLOURS,
      snow: token('snow'),
      wind: token('wind'),
      frost: token('frost'),
      sun: token('sun'),
      core: token('sun-core'),
      ray: token('sun-ray'),
      flare: token('flare'),
      glint: token('glint'),
      sky: [token('sky-grey-1'), token('sky-grey-2'), token('sky-blue-1'), token('sky-blue-2')],
      deck: three('cloud-grey'),
      cumulus: three('cloud-white'),
      ridge: three('ridge'),
      pane: [token('pane-1'), token('pane-2')],
      fog: token('frost-fog'),
      sheen: token('sheen'),
      sock: [token('sock-1'), token('sock-2')],
      shade: token('sock-shade'),
      light: token('sock-light'),
      pole: token('pole'),
      stake: kind === 'stake' || kind === 'summit_stake' ? stakeColours(token) : DEFAULT_COLOURS.stake,
    };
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
    };
    fit();
    painter = p;
    const recolour = () => {
      readColours(p);
      p.draw();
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
