/**
 * The animated background of a `solo` tile (TileSoloEffect.svelte, TILES.md §2):
 * a scene per effect, whose strength (0..1, `effectStrength` of
 * lib/stationPage.ts: the band of the value) sets how much is drawn.
 *
 *   - snow: irregular flakes that turn and tumble as they fall, on three
 *     depths (far ones tiny and faint, a few big blurred ones close to the
 *     eye), pushed by a turbulent wind with gusts, from a few flurries to a
 *     snowstorm slanted by the wind, under an overcast sky with drifting
 *     clouds and a haze that thicken with the snow;
 *   - sun: a painted sky, less and less cloudy, from a gloomy grey under a
 *     deck of dark-based clouds to a clear deep blue: the sun first guessed
 *     behind the deck, then piercing big sunlit cumulus with beams of light,
 *     then shining between a few clouds, then alone, blown out like in a
 *     photograph, with fine flickering glare streaks, spikes and a lens flare;
 *   - bluebird: the same sky over fresh snow: a far ridge of snowy peaks
 *     along the bottom, lost in the haze when overcast, sparkling with glints
 *     in full sun;
 *   - wind: a windsock on its pole at a summit, which rises with the speed
 *     shown (hanging limp in calm air, half out in a strong wind, straight
 *     out and whipping in a storm), fluttering faster and faster, under a
 *     sky whose clouds race by, greyer with the wind, with streaks of wind
 *     and snow blown off the crest;
 *   - cold: a window pane without a frame, colder and colder: clear glass
 *     with its reflection; fog and the first ferns of frost in the corners;
 *     frost ferns growing in from the edges; a frozen pane with ice grain,
 *     dense ferns and sparkles. The frost grows (or melts) in about two
 *     seconds when the level changes;
 *   - stake, summit_stake: a red and white snow stake buried by the snow on
 *     the ground, whole without snow, its tip alone in deep snow, a few
 *     flakes falling; the summit's stands before a crest in a stronger wind,
 *     rimed with ice (tiles/tileSoloStake.ts);
 *   - bubbles: champagne bubbles rising on the right in the colour of the
 *     cru (the Millésime), a few slow flat ones for a piquette, a golden
 *     sparkling stream for a grand cru (tiles/tileSoloBubbles.ts);
 *   - sunset: the sun setting in a col between two ranges, from a grey deck
 *     to a clear sky on fire: facets of snow lit warm, the shade of the Earth
 *     climbing them, broken clouds with lit undersides, pink cirrus, soft
 *     rays, the disc flattened at the horizon, Venus (tiles/tileSoloSunset.ts);
 *   - the stage scenes (tiles/tileSoloStage.ts): spruce, snow_gun, corduroy,
 *     fresh_tracks, corn, hoarfrost, wet_snow, piste_totem, whiteout,
 *     milky_way, deckchair, chains, spindrift: a realistic painting per KPI
 *     between this sky (`stageSceneOf`: its amounts under the painting) and
 *     the flakes over it.
 *
 * `sceneOf` (pure, tested) gives the amounts; `SoloCanvas` draws the
 * particles, the whole sun and wind scenes and the frozen pane on a canvas (the sky
 * and clouds of the snow are CSS in TileSoloEffect.svelte). Positions come from a
 * seeded generator: the same drawing at every load, and a still frame with
 * reduced motion.
 */

import { BubbleScene, type BubbleColours, DEFAULT_BUBBLE_COLOURS, bubbleColours } from './tileSoloBubbles';
import { fade, mix } from './tileSoloColour';
import { type Backdrop, backdropOf } from './tileSoloInk';
import { DEFAULT_STAKE_COLOURS, type StakeColours, StakeScene, stakeColours } from './tileSoloStake';
import { STAGE_KINDS, StageScene, type StageKind, coverBox, isStageKind, stageNumber } from './tileSoloStage';
import { DEFAULT_DUSK_COLOURS, type DuskColours, DuskScene, duskColours } from './tileSoloSunset';

export { fade, mix, rgbaOf } from './tileSoloColour';

export type SceneKind =
  | 'snow'
  | 'sun'
  | 'bluebird'
  | 'wind'
  | 'cold'
  | 'stake'
  | 'summit_stake'
  | 'bubbles'
  | 'sunset'
  | StageKind;

export { STAGE_KINDS, isStageKind };

/** Amounts of a scene; counts are fractional while easing between two strengths. */
export interface Scene {
  /** Snowflakes, falling speed (px/s) and sideways drift (px/s, negative = to the left). */
  flakes: number;
  fall: number;
  drift: number;
  /** Big blurred flakes close to the eye, and the strength of the wind's gusts (px/s). */
  bokeh: number;
  turbulence: number;
  /** Wind streaks, their speed (px/s), blowing snow particles. */
  streaks: number;
  gust: number;
  blown: number;
  /** Cold: sparkles at the tips of the frost ferns. */
  sparkles: number;
  /** Sun: glints of the snow on the ridge, grey deck clouds and sunlit cumulus (counts). */
  glitter: number;
  deck: number;
  cumulus: number;
  /**
   * Opacity 0..1 of the layers: overcast sky (snow: CSS sky, clouds and
   * haze; sun: the grey haze over the ridge), frost (CSS); sun (canvas): the
   * painted sky, its blue (0 grey .. 1 deep blue), the sun, its beams
   * through the clouds, its spikes and rays, the lens flare, the ridge.
   */
  sky: number;
  frost: number;
  daylight: number;
  blue: number;
  sun: number;
  beams: number;
  rays: number;
  flare: number;
  ridge: number;
  /** Sun: fine glare streaks around a blown-out core, as in a photograph (0..1). */
  glare: number;
  /**
   * Cold: opacity of the painted pane, its coldness (0 clear glass .. 1
   * icy blue); `frost` is how far the frost has grown (0..1).
   */
  pane: number;
  chill: number;
  /**
   * Wind: how far the windsock is out (0 hanging .. 1 straight out), and how
   * fast the clouds race to the left (px/s).
   */
  sock: number;
  breeze: number;
  /**
   * Snow on the ground (tiles/tileSoloStake.ts): opacity of the snow stake
   * scene, the snow's depth at the stake (0 none .. 1 only its tip shows)
   * and the ice of the summit (0 at the base .. 1 the iciest).
   */
  stake: number;
  depth: number;
  rime: number;
  /**
   * Champagne (tiles/tileSoloBubbles.ts): bubbles drawn (count), their rising
   * speed (px/s), their glow, size and fill (0..1), their sparkles (0..1).
   */
  bubbles: number;
  rise: number;
  fizz: number;
  twinkle: number;
  /**
   * Sunset (tiles/tileSoloSunset.ts): opacity of the scene, how far the light
   * has turned to fire (0 grey .. 1 the faces lit, the disc on the crest),
   * the grey deck, the broken clouds, the cirrus, the rays and Venus (0..1).
   */
  dusk: number;
  afterglow: number;
  overcast: number;
  broken: number;
  cirrus: number;
  shafts: number;
  venus: number;
  /**
   * Stage scenes (tiles/tileSoloStage.ts): opacity of the painting, which one
   * (`stageNumber`, 0 none) and its level (0..1, the band's position). The
   * last two never ease: a new level fades in over the former painting.
   */
  stage: number;
  stageKind: number;
  level: number;
}

/** Most particles a scene can draw (pool sizes). */
export const MAX = {
  flakes: 150,
  bokeh: 12,
  streaks: 14,
  blown: 48,
  sparkles: 14,
  glitter: 18,
  deck: 10,
  cumulus: 7,
  bubbles: 100,
} as const;

const NONE: Scene = {
  flakes: 0,
  fall: 0,
  drift: 0,
  bokeh: 0,
  turbulence: 0,
  streaks: 0,
  gust: 0,
  blown: 0,
  sparkles: 0,
  glitter: 0,
  deck: 0,
  cumulus: 0,
  sky: 0,
  frost: 0,
  daylight: 0,
  blue: 0,
  sun: 0,
  beams: 0,
  rays: 0,
  flare: 0,
  ridge: 0,
  glare: 0,
  pane: 0,
  chill: 0,
  sock: 0,
  breeze: 0,
  stake: 0,
  depth: 0,
  rime: 0,
  bubbles: 0,
  rise: 0,
  fizz: 0,
  twinkle: 0,
  dusk: 0,
  afterglow: 0,
  overcast: 0,
  broken: 0,
  cirrus: 0,
  shafts: 0,
  venus: 0,
  stage: 0,
  stageKind: 0,
  level: 0,
};

const clamp = (value: number) => Math.max(0, Math.min(1, value));
/** 0 below `from`, 1 above `to`, linear between. */
const ramp = (s: number, from: number, to: number) => clamp((s - from) / (to - from));

/**
 * The value at strength `s` of a table written band by band (one value per
 * band, evenly spread over 0..1: 0, 1/3, 2/3, 1 for four bands), linear
 * between two bands so a swipe eases smoothly.
 */
export function across(s: number, values: readonly number[]): number {
  if (values.length < 2) return values[0] ?? 0;
  const at = clamp(s) * (values.length - 1);
  const i = Math.min(values.length - 2, Math.floor(at));
  return values[i]! + (values[i + 1]! - values[i]!) * (at - i);
}

export function isSceneKind(kind: string): kind is SceneKind {
  return (
    kind === 'snow' ||
    kind === 'sun' ||
    kind === 'bluebird' ||
    kind === 'wind' ||
    kind === 'cold' ||
    kind === 'stake' ||
    kind === 'summit_stake' ||
    kind === 'bubbles' ||
    kind === 'sunset' ||
    isStageKind(kind)
  );
}

/** The scene of an effect at a strength (0..1); `null` (no value) draws nothing. */
export function sceneOf(kind: string, strength: number | null): Scene {
  if (strength === null || !isSceneKind(kind)) return NONE;
  const s = clamp(strength);
  if (isStageKind(kind)) return stageSceneOf(kind, s);
  switch (kind) {
    case 'snow':
      // 0 cm: nothing; a few flurries; steady snow; heavy snow; snowstorm.
      if (s === 0) return NONE;
      return {
        ...NONE,
        flakes: 10 + (MAX.flakes - 10) * s ** 1.4,
        bokeh: 1 + (MAX.bokeh - 1) * ramp(s, 0.2, 1),
        fall: 14 + 48 * s,
        drift: -3 - 66 * ramp(s, 0.6, 1),
        turbulence: 10 + 34 * s,
        sky: 0.3 + 0.7 * s,
      };
    case 'sun':
      // Less and less cloudy, band by band: gloomy overcast, the sun guessed
      // behind a grey deck; the sun piercing big cumulus with beams; sunny
      // spells between a few clouds; a clear sky and a photographic sun.
      return {
        ...NONE,
        daylight: 1,
        sky: across(s, [0.7, 0.35, 0.08, 0]),
        blue: across(s, [0, 0.5, 0.86, 1]),
        deck: MAX.deck * across(s, [1, 0.5, 0, 0]),
        cumulus: MAX.cumulus * across(s, [0, 0.86, 0.5, 0]),
        sun: across(s, [0.14, 0.6, 0.9, 1]),
        beams: across(s, [0, 0.8, 0.35, 0]),
        rays: across(s, [0, 0.08, 0.35, 0.6]),
        glare: across(s, [0, 0.25, 0.7, 1]),
        flare: across(s, [0, 0, 0.25, 0.8]),
      };
    case 'bluebird':
      // Band by band: gloomy overcast, the sun guessed behind a grey deck;
      // the sun piercing big cumulus with beams, blue breaking through;
      // sunny spells between a few white clouds; full sun alone in a deep
      // blue sky, corona, spikes, lens flare and fresh snow sparkling.
      return {
        ...NONE,
        daylight: 1,
        sky: across(s, [1, 0.5, 0.12, 0]),
        blue: across(s, [0, 0.55, 0.88, 1]),
        deck: MAX.deck * across(s, [1, 0.45, 0, 0]),
        cumulus: MAX.cumulus * across(s, [0, 0.86, 0.5, 0.1]),
        sun: across(s, [0.14, 0.62, 0.9, 1]),
        beams: across(s, [0, 0.85, 0.4, 0]),
        rays: across(s, [0, 0.12, 0.5, 1]),
        flare: across(s, [0, 0, 0.3, 1]),
        ridge: across(s, [0.3, 0.62, 0.88, 1]),
        glitter: MAX.glitter * across(s, [0, 0.1, 0.5, 1]),
      };
    case 'wind':
      // The windsock follows the speed shown (the strength is the value's
      // position along the bands): light wind under a fine sky; a strong
      // wind, clouds gathering and racing; lifts closing, a grey sky; a
      // storm, the snow blown off the crest.
      return {
        ...NONE,
        daylight: 1,
        sock: s,
        breeze: 4 + 86 * s ** 1.6,
        sky: across(s, [0, 0.1, 0.35, 0.7]),
        blue: across(s, [1, 0.85, 0.5, 0.12]),
        deck: MAX.deck * across(s, [0, 0.15, 0.55, 1]),
        cumulus: MAX.cumulus * across(s, [0.3, 0.72, 0.55, 0.1]),
        sun: across(s, [0.5, 0.38, 0.2, 0.06]),
        ridge: across(s, [1, 1, 0.92, 0.75]),
        streaks: MAX.streaks * across(s, [0, 0.2, 0.55, 1]),
        gust: 140 + 380 * s,
        blown: MAX.blown * across(s, [0, 0, 0.3, 1]),
      };
    case 'cold':
      // A pane colder and colder: mild, clear glass; chilly, fog and the
      // first ferns in the corners; biting, ferns from every edge; intense,
      // a frozen pane sparkling.
      return {
        ...NONE,
        pane: 1,
        chill: s,
        frost: across(s, [0, 0.4, 0.72, 1]),
        sparkles: MAX.sparkles * across(s, [0, 0, 0.35, 1]),
      };
    case 'stake':
    case 'summit_stake': {
      // A snow stake buried by the snow shown (the strength is the value's
      // position along the bands): whole with no snow, its tip alone at the
      // top band; a few flakes, slanted by a stronger wind at the summit,
      // whose stake is rimed with ice.
      const summit = kind === 'summit_stake';
      return {
        ...NONE,
        stake: 1,
        depth: s,
        rime: summit ? 0.75 : 0,
        flakes: summit ? 14 : 10,
        fall: summit ? 26 : 20,
        drift: summit ? -30 : -8,
        turbulence: summit ? 16 : 8,
      };
    }
    case 'bubbles':
      // Cru by cru (five bands): a few slow flat bubbles (piquette); a thin
      // fizz (petit cru); a steady stream (bon cru); a lively one with its
      // first sparkles (premier cru); a golden sparkling flood (grand cru).
      return {
        ...NONE,
        bubbles: MAX.bubbles * across(s, [0.08, 0.2, 0.4, 0.7, 1]),
        rise: across(s, [14, 20, 30, 42, 56]),
        fizz: across(s, [0.1, 0.3, 0.5, 0.75, 1]),
        twinkle: across(s, [0, 0, 0.15, 0.5, 1]),
      };
    case 'sunset':
      // Band by band: a grey deck over the summit, the sun a glow; broken
      // clouds lit from below, the sun piercing, rays; pink cirrus, the sun
      // on the crest, the faces catching fire; a clear sky, the disc
      // flattened, the faces on fire, Venus.
      return {
        ...NONE,
        dusk: 1,
        afterglow: across(s, [0, 0.35, 0.7, 1]),
        overcast: across(s, [1, 0.15, 0, 0]),
        broken: across(s, [0.2, 1, 0.35, 0]),
        cirrus: across(s, [0, 0.3, 0.85, 0.35]),
        shafts: across(s, [0, 0.8, 0.45, 0.2]),
        venus: across(s, [0, 0, 0.2, 1]),
      };
  }
}

/**
 * A stage scene at strength `s`: the painted sky under the painting (sun,
 * clouds, ridge, the wind's streaks; none when the painting has its own sky)
 * and the flakes falling over it, band by band (pure, tested).
 */
function stageSceneOf(kind: StageKind, s: number): Scene {
  /** The flakes of a snow scene, to fall over the painting. */
  const flakesOf = (scene: Scene, extra: Partial<Scene> = {}): Partial<Scene> => ({
    flakes: scene.flakes,
    bokeh: scene.bokeh,
    fall: scene.fall,
    drift: scene.drift,
    turbulence: scene.turbulence,
    ...extra,
  });
  let sky: Partial<Scene> = {};
  let over: Partial<Scene> = {};
  switch (kind) {
    case 'spruce':
      // A grey sky closing in, the snow thicker band by band.
      sky = {
        daylight: 1,
        blue: across(s, [0.3, 0.16, 0.06, 0]),
        sky: across(s, [0.45, 0.7, 0.9, 1]),
        deck: MAX.deck * across(s, [0.4, 0.65, 0.9, 1]),
        sun: across(s, [0.3, 0.14, 0.04, 0]),
        ridge: across(s, [0.95, 0.7, 0.4, 0.15]),
      };
      over = flakesOf(sceneOf('snow', across(s, [0.32, 0.56, 0.8, 1])));
      break;
    case 'corduroy':
      sky = { ...sceneOf('bluebird', across(s, [0.45, 0.62, 0.8, 0.95])), ridge: 0, glitter: 0 };
      break;
    case 'fresh_tracks':
      sky = { ...sceneOf('bluebird', across(s, [0.35, 0.6, 0.85, 1])), ridge: 0, glitter: 0 };
      break;
    case 'corn':
      sky = sceneOf('sun', across(s, [0.3, 0.6, 0.85, 1]));
      break;
    case 'wet_snow':
      // A low grey sky, big wet flakes falling fast.
      sky = {
        daylight: 1,
        blue: across(s, [0.25, 0.1, 0.03, 0]),
        sky: across(s, [0.5, 0.75, 0.9, 1]),
        deck: MAX.deck * across(s, [0.5, 0.75, 1, 1]),
        sun: across(s, [0.2, 0.06, 0, 0]),
        ridge: across(s, [0.85, 0.6, 0.35, 0.2]),
      };
      over = flakesOf(sceneOf('snow', across(s, [0.3, 0.55, 0.78, 0.95])), {
        fall: across(s, [40, 60, 80, 100]),
        drift: -4,
        turbulence: 6,
      });
      break;
    case 'piste_totem':
      // From a storm (snow and wind streaks) to a bluebird day.
      sky = sceneOf('bluebird', across(s, [0.05, 0.35, 0.65, 0.95]));
      if (s < 0.5)
        over = flakesOf(sceneOf('snow', across(s, [0.55, 0.25, 0, 0])), {
          streaks: MAX.streaks * across(s, [0.8, 0.3, 0, 0]),
          gust: 380,
        });
      break;
    case 'whiteout':
      // From a blue sky to a grey one, the mountains fading behind.
      sky = {
        daylight: 1,
        blue: across(s, [0.9, 0.5, 0.15, 0]),
        sky: across(s, [0, 0.4, 0.8, 1]),
        deck: MAX.deck * across(s, [0, 0.5, 0.9, 1]),
        cumulus: MAX.cumulus * across(s, [0.4, 0.4, 0, 0]),
        sun: across(s, [0.9, 0.5, 0.15, 0]),
        ridge: 0,
      };
      if (s > 0.5) over = flakesOf(sceneOf('snow', across(s, [0, 0, 0.3, 0.45])));
      break;
    case 'deckchair':
      sky = sceneOf('sun', across(s, [0.2, 0.5, 0.8, 1]));
      break;
    case 'chains':
      if (s > 0.2) over = flakesOf(sceneOf('snow', across(s, [0, 0.35, 0.75])));
      break;
    case 'spindrift':
      // The wind's sky without its windsock: clouds racing, streaks.
      sky = { ...sceneOf('wind', across(s, [0.2, 0.6, 0.95])), sock: 0 };
      break;
    case 'snow_gun':
    case 'hoarfrost':
    case 'milky_way':
      // The painting has its own sky (the blue hour, the dawn, the night).
      break;
  }
  return { ...NONE, ...sky, ...over, stage: 1, stageKind: stageNumber(kind), level: s };
}

/** Seeded generator (mulberry32): the same particles at every load. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Whether a scene draws on the canvas (the others are CSS only). */
export function usesCanvas(scene: Scene): boolean {
  return (
    scene.flakes > 0.01 ||
    scene.bokeh > 0.01 ||
    scene.streaks > 0.01 ||
    scene.sparkles > 0.01 ||
    scene.daylight > 0.01 ||
    scene.pane > 0.01 ||
    scene.breeze > 0.01 ||
    scene.stake > 0.01 ||
    scene.bubbles > 0.01 ||
    scene.dusk > 0.01 ||
    scene.stage > 0.01
  );
}

/** Whether an effect paints the whole tile (a sky), so the text needs its shadow and white dots. */
export function paintsSky(kind: string): boolean {
  return (
    kind === 'sun' ||
    kind === 'bluebird' ||
    kind === 'cold' ||
    kind === 'wind' ||
    kind === 'stake' ||
    kind === 'summit_stake' ||
    kind === 'sunset' ||
    isStageKind(kind)
  );
}

interface Flake {
  x: number;
  y: number;
  /** Depth 0 (far) .. 1 (near); above 1 for the blurred flakes close to the eye. */
  z: number;
  phase: number;
  freq: number;
  /** Shape (one of the flake sprites), angle, turning speed (rad/s), tumbling speed. */
  shape: number;
  angle: number;
  spin: number;
  tumble: number;
}

/** Number of irregular flake shapes. */
const SHAPES = 3;

interface Streak {
  x: number;
  y: number;
  z: number;
  length: number;
  phase: number;
}

interface Sparkle {
  x: number;
  y: number;
  size: number;
  period: number;
  phase: number;
  /** Cold: the level of the fern it sits on (shown once the fern is grown). */
  level?: number;
}

/** A line of a frost fern; `key` (0..1): how grown the fern must be to show it. */
interface FrostLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  width: number;
  key: number;
}

/** A fern of frost growing from an edge once the frost passes its `level`. */
interface Fern {
  level: number;
  lines: FrostLine[];
  tip: readonly [number, number];
}

/**
 * A fern of frost from (x, y) towards `angle`: a wandering stem, barbs on
 * both sides (longer near the base), small ticks on the long barbs.
 */
function growFern(r: () => number, x0: number, y0: number, angle: number, length: number): Omit<Fern, 'level'> {
  const lines: FrostLine[] = [];
  const steps = Math.max(4, Math.round(length / 5));
  const seg = length / steps;
  let x = x0;
  let y = y0;
  let a = angle;
  for (let i = 0; i < steps; i++) {
    a += (r() - 0.5) * 0.18;
    const nx = x + Math.cos(a) * seg;
    const ny = y + Math.sin(a) * seg;
    const at = i / steps;
    lines.push({ x1: x, y1: y, x2: nx, y2: ny, width: 0.95 - 0.5 * at, key: at });
    if (i > 0) {
      for (const side of [-1, 1]) {
        if (r() > 0.95) continue;
        const ba = a + side * (0.7 + 0.3 * r());
        const bl = length * (0.08 + 0.2 * (1 - at)) * (0.6 + 0.5 * r());
        const bx = x + Math.cos(ba) * bl;
        const by = y + Math.sin(ba) * bl;
        lines.push({ x1: x, y1: y, x2: bx, y2: by, width: 0.55, key: Math.min(1, at + 0.06) });
        if (bl < 9) continue;
        for (const along of [0.45, 0.75]) {
          const tx = x + Math.cos(ba) * bl * along;
          const ty = y + Math.sin(ba) * bl * along;
          for (const tick of [-1, 1]) {
            const ta = ba + tick * 0.9;
            const tl = bl * 0.28 * (1.2 - along);
            lines.push({
              x1: tx,
              y1: ty,
              x2: tx + Math.cos(ta) * tl,
              y2: ty + Math.sin(ta) * tl,
              width: 0.35,
              key: Math.min(1, at + 0.1),
            });
          }
        }
      }
    }
    x = nx;
    y = ny;
  }
  return { lines, tip: [x, y] };
}

/** Colours of a scene, read from the `--solo-*` tokens of the tile (light or dark mode). */
export interface SceneColours {
  snow: string;
  wind: string;
  frost: string;
  /** Sun: its warm bloom, white core, rays and beams, lens-flare ghosts, glints of the snow. */
  sun: string;
  core: string;
  ray: string;
  flare: string;
  glint: string;
  /** Painted sky: grey top and bottom, blue top and bottom. */
  sky: readonly [string, string, string, string];
  /** Clouds, lit top, body and shaded base: the grey deck and the sunlit cumulus. */
  deck: readonly [string, string, string];
  cumulus: readonly [string, string, string];
  /** Snowy ridge: far range, crest and foot of the near one. */
  ridge: readonly [string, string, string];
  /** Cold: the pane (mild, frozen), fog of the edges, reflection of the glass (`frost`: the ice). */
  pane: readonly [string, string];
  fog: string;
  sheen: string;
  /** Windsock: its two stripe colours, the shade of its folds and inside, its light, the pole. */
  sock: readonly [string, string];
  shade: string;
  light: string;
  pole: string;
  /** Snow stake: its bands, the snow, rocks and the ice of the summit. */
  stake: StakeColours;
  /** Champagne bubbles, in the colour of the cru. */
  bubbles: BubbleColours;
  /** The sunset: sky, sun, clouds and ranges. */
  dusk: DuskColours;
}

const WHITE = '#fff';
export const DEFAULT_COLOURS: SceneColours = {
  snow: WHITE,
  wind: WHITE,
  frost: WHITE,
  sun: WHITE,
  core: WHITE,
  ray: WHITE,
  flare: WHITE,
  glint: WHITE,
  sky: [WHITE, WHITE, WHITE, WHITE],
  deck: [WHITE, WHITE, WHITE],
  cumulus: [WHITE, WHITE, WHITE],
  ridge: [WHITE, WHITE, WHITE],
  pane: [WHITE, WHITE],
  fog: WHITE,
  sheen: WHITE,
  sock: [WHITE, WHITE],
  shade: WHITE,
  light: WHITE,
  pole: WHITE,
  stake: DEFAULT_STAKE_COLOURS,
  bubbles: DEFAULT_BUBBLE_COLOURS,
  dusk: DEFAULT_DUSK_COLOURS,
};

/**
 * The colours of a scene from the `--solo-*` tokens: `token(name)` reads
 * `--solo-<name>` (the tile's effect layer, or the share image).
 */
export function sceneColours(token: (name: string) => string, kind: string): SceneColours {
  const three = (name: string) => [token(`${name}-1`), token(`${name}-2`), token(`${name}-3`)] as const;
  return {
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
    bubbles: kind === 'bubbles' ? bubbleColours(token) : DEFAULT_COLOURS.bubbles,
    dusk: kind === 'sunset' ? duskColours(token) : DEFAULT_COLOURS.dusk,
  };
}

/**
 * Where the sun sits: between the title and the time badge (even a wide one,
 * "Auj. | Aprèm"), near the top
 * (its centre: a fraction of the width, px from the top).
 */
export const SUN = { x: 0.53, top: 24 } as const;

/**
 * The windsock: its pole at `x` (fraction of the width, right of the value
 * and the sentence), the hoop at `y` (fraction of the height, under the time
 * badge), its length (fraction of the width, at most `max` px), the radius
 * of its mouth and tail (px) and its stripes (five, as on an airfield).
 */
export const SOCK = { x: 0.85, y: 0.33, length: 0.25, max: 90, mouth: 8.5, tail: 3.8, stripes: 5 } as const;

/** Points of the simulated cloth, its time step (s) and the steps to settle a still frame. */
const SOCK_POINTS = 22;
const SOCK_STEP = 1 / 120;
const SOCK_SETTLE = 600;

/** A point of the windsock's cloth: where it is, where it was, how filled with air (0..1). */
interface SockPoint {
  x: number;
  y: number;
  z: number;
  px: number;
  py: number;
  pz: number;
  fill: number;
}

/** A smooth wandering signal in about -1..1 (three slow waves out of step). */
function noise(x: number, seed: number): number {
  return (Math.sin(x + seed) + 0.6 * Math.sin(x * 2.31 + 1.7 * seed) + 0.35 * Math.sin(x * 4.13 + 2.9 * seed)) / 1.95;
}

/** Sprite sizes (px) and number of shapes of the clouds. */
const CLOUD = {
  cumulus: { w: 300, h: 150, shapes: 5 },
  deck: { w: 440, h: 150, shapes: 4 },
} as const;
type CloudKind = keyof typeof CLOUD;

/** Cloud sprites per palette, shared by every tile of the page. */
const cloudCache = new Map<string, HTMLCanvasElement[]>();

/** Clouds are drawn at this share of their size, then scaled up: softer, and lighter in memory. */
const CLOUD_RES = 0.5;

/**
 * The sprites of a kind of cloud in a palette (lit top, body, shaded base),
 * drawn once: a soft silhouette made of many puffs, lit as one mass (bright
 * top, body, dark base), with billows (a light on the upper side of each
 * puff, a shade under it), small puffs on the rim and, for the cumulus, a
 * flat bottom; the grey deck is flatter, with a ragged bottom.
 */
function cloudSprites(kind: CloudKind, palette: readonly [string, string, string]): HTMLCanvasElement[] {
  if (typeof document === 'undefined') return [];
  const key = `${kind}|${palette.join('|')}`;
  const cached = cloudCache.get(key);
  if (cached) return cached;
  if (cloudCache.size > 8) cloudCache.clear();
  const { w: W, h: H, shapes } = CLOUD[kind];
  const [lit, body, base] = palette;
  const cumulus = kind === 'cumulus';
  const sprites = Array.from({ length: shapes }, (_, shape) => {
    const sprite = document.createElement('canvas');
    sprite.width = Math.round(W * CLOUD_RES);
    sprite.height = Math.round(H * CLOUD_RES);
    const c = sprite.getContext('2d');
    if (!c) return sprite;
    c.scale(CLOUD_RES, CLOUD_RES);
    const r = seeded(101 + shape * 17 + (cumulus ? 0 : 1000));
    const floor = H * (cumulus ? 0.8 : 0.7);
    const puffs: { x: number; y: number; rad: number }[] = [];
    if (cumulus) {
      // A row along the base, then a heap rising off centre.
      const n = 7 + Math.floor(r() * 3);
      for (let i = 0; i < n; i++) {
        const rad = H * (0.12 + 0.07 * r());
        puffs.push({ x: W * (0.12 + (0.76 * (i + 0.5)) / n) + (r() - 0.5) * 12, y: floor - rad * 0.5, rad });
      }
      const centre = W * (0.4 + 0.2 * r());
      for (const row of [
        { n: 5, spread: 0.52, lift: 0.24, size: 0.17 },
        { n: 4, spread: 0.36, lift: 0.4, size: 0.16 },
        { n: 2 + Math.floor(r() * 2), spread: 0.18, lift: 0.56, size: 0.14 },
      ]) {
        for (let k = 0; k < row.n; k++) {
          const rad = H * (row.size + 0.06 * r());
          const x = centre + W * row.spread * ((k + 0.5) / row.n - 0.5) + (r() - 0.5) * 18;
          puffs.push({ x, y: floor - H * row.lift - rad * 0.2 + (r() - 0.5) * 8, rad });
        }
      }
    } else {
      // A long flat layer of wide puffs, a few bulges on top.
      const n = 14 + Math.floor(r() * 4);
      for (let i = 0; i < n; i++) {
        const rad = H * (0.16 + 0.12 * r());
        puffs.push({ x: W * (0.05 + (0.9 * (i + 0.5)) / n) + (r() - 0.5) * 18, y: floor - rad * (0.25 + 0.35 * r()), rad });
      }
      for (let k = 0; k < 7; k++) {
        const rad = H * (0.12 + 0.08 * r());
        puffs.push({ x: W * (0.15 + 0.7 * r()), y: floor - H * (0.24 + 0.12 * r()), rad });
      }
    }
    // Small puffs on the upper rim of the others: the cauliflower edge.
    const rim = puffs.slice();
    for (let k = 0; k < (cumulus ? 18 : 12); k++) {
      const p = rim[Math.floor(r() * rim.length)]!;
      const a = -Math.PI * (0.1 + 0.8 * r());
      puffs.push({ x: p.x + Math.cos(a) * p.rad * 0.8, y: p.y + Math.sin(a) * p.rad * 0.8, rad: p.rad * (0.2 + 0.2 * r()) });
    }
    // The silhouette: soft puffs, dense inside.
    for (const p of puffs) {
      const g = c.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.rad);
      g.addColorStop(0, fade(body, 1));
      g.addColorStop(0.55, fade(body, 0.9));
      g.addColorStop(0.82, fade(body, 0.4));
      g.addColorStop(1, fade(body, 0));
      c.fillStyle = g;
      c.fillRect(p.x - p.rad, p.y - p.rad, p.rad * 2, p.rad * 2);
    }
    c.globalCompositeOperation = 'source-atop';
    // Lit as one mass: bright top, body, dark base.
    const top = Math.min(...puffs.map((p) => p.y - p.rad));
    const light = c.createLinearGradient(0, top, 0, floor + H * 0.04);
    light.addColorStop(0, lit);
    light.addColorStop(cumulus ? 0.4 : 0.3, mix(lit, body, 0.5));
    light.addColorStop(cumulus ? 0.72 : 0.65, body);
    light.addColorStop(1, base);
    c.fillStyle = light;
    c.fillRect(0, 0, W, H);
    // Billows: the light on the upper right of each puff, a shade below it.
    for (const p of puffs) {
      const high = 1 - (p.y - top) / Math.max(1, floor - top);
      const hx = p.x + p.rad * 0.28;
      const hy = p.y - p.rad * 0.38;
      const g = c.createRadialGradient(hx, hy, 0, hx, hy, p.rad * 0.8);
      g.addColorStop(0, fade(lit, (cumulus ? 0.55 : 0.3) * (0.4 + 0.6 * high)));
      g.addColorStop(1, fade(lit, 0));
      c.fillStyle = g;
      c.fillRect(hx - p.rad, hy - p.rad, p.rad * 2, p.rad * 2);
      const sx = p.x - p.rad * 0.2;
      const sy = p.y + p.rad * 0.45;
      const d = c.createRadialGradient(sx, sy, 0, sx, sy, p.rad * 0.7);
      d.addColorStop(0, fade(base, cumulus ? 0.28 : 0.22));
      d.addColorStop(1, fade(base, 0));
      c.fillStyle = d;
      c.fillRect(sx - p.rad, sy - p.rad, p.rad * 2, p.rad * 2);
    }
    // A flat bottom (cumulus) or a ragged one (deck).
    c.globalCompositeOperation = 'destination-out';
    const cut = cumulus ? [floor - H * 0.03, floor + H * 0.1] : [floor - H * 0.02, H * 0.98];
    const g = c.createLinearGradient(0, cut[0]!, 0, cut[1]!);
    g.addColorStop(0, 'rgba(0, 0, 0, 0)');
    g.addColorStop(1, 'rgba(0, 0, 0, 1)');
    c.fillStyle = g;
    c.fillRect(0, cut[0]!, W, H);
    c.globalCompositeOperation = 'source-over';
    return sprite;
  });
  cloudCache.set(key, sprites);
  return sprites;
}

/** A ridge line (midpoint displacement): `n + 1` heights in 0..1, 1 the highest peak. */
function ridgeLine(r: () => number, n = 64, roughness = 0.56): number[] {
  const line = new Array<number>(n + 1).fill(0);
  line[0] = r();
  line[n] = r();
  let step = n;
  let amp = 1;
  while (step > 1) {
    const half = step / 2;
    for (let i = half; i < n; i += step) line[i] = (line[i - half]! + line[i + half]!) / 2 + (r() - 0.5) * amp;
    amp *= roughness;
    step = half;
  }
  const low = Math.min(...line);
  const high = Math.max(...line);
  return line.map((v) => (v - low) / (high - low || 1));
}

interface Cloud {
  x: number;
  y: number;
  /** Depth 0 (far, slow) .. 1 (near, fast). */
  z: number;
  scale: number;
  shape: number;
}

/** Eases `current` towards `target` (counts and speeds) in about half a second. */
export function easeScene(current: Scene, target: Scene, dt: number): Scene {
  const k = 1 - Math.exp(-dt * 4);
  const next = { ...current };
  for (const key of Object.keys(target) as (keyof Scene)[]) {
    next[key] = SNAPPED.has(key) ? target[key] : current[key] + (target[key] - current[key]) * k;
  }
  return next;
}

/** Amounts that never ease: which stage painting, and its level (it fades in itself). */
const SNAPPED = new Set<keyof Scene>(['stageKind', 'level']);

/**
 * Draws the particles of a scene on a canvas sized to its element. `step`
 * advances the animation by `dt` seconds and draws; `draw` draws the current
 * state (a still frame).
 */
export class SoloCanvas {
  private ctx: CanvasRenderingContext2D | null;
  private width = 0;
  private height = 0;
  private time = 0;
  private random = seeded(20261215);
  private flakes: Flake[] = [];
  private bokeh: Flake[] = [];
  private streaks: Streak[] = [];
  private blown: Flake[] = [];
  private sparkles: Sparkle[] = [];
  /** Cold: ferns and grain of frost, how far it has grown, and the frost drawn at that growth. */
  private ferns: Fern[] = [];
  private grains: { x: number; y: number; size: number; alpha: number; level: number }[] = [];
  private growth = 0;
  private frostImage: HTMLCanvasElement | null = null;
  private frostKey = '';
  private glints: Sparkle[] = [];
  /** Windsock: the points of its cloth (simulated), its clock and leftover time, its size and settled state. */
  private sock: SockPoint[] = [];
  private sockTime = 0;
  private sockLeft = 0;
  private sockKey = '';
  private sockSettled = '';
  /** Rays and beams of the sun: direction (rad), width (rad), shimmer speed and phase. */
  private rays: { angle: number; width: number; speed: number; phase: number }[] = [];
  private beams: { angle: number; width: number; speed: number; phase: number }[] = [];
  private spikes: { angle: number; length: number; speed: number; phase: number }[] = [];
  /** Glare streaks: direction (rad), length (px), base width (px), flicker speed and phase. */
  private glare: { angle: number; length: number; width: number; speed: number; phase: number }[] = [];
  private deck: Cloud[] = [];
  private cumulus: Cloud[] = [];
  /** Heights (0..1) of the far and near ridges, and the ridges drawn once at the tile's size. */
  private ridges: [number[], number[]] = [[], []];
  private ridgeImage: HTMLCanvasElement | null = null;
  private ridgeKey = '';
  private sprites: HTMLCanvasElement[] = [];
  private spriteColour = '';
  private stake = new StakeScene();
  private champagne = new BubbleScene();
  private sunset = new DuskScene();
  private painting = new StageScene();
  /** Device pixels per CSS pixel of the canvas (the stage builds its layers at that resolution). */
  private ratio = 1;
  scene: Scene = NONE;
  colours: SceneColours = DEFAULT_COLOURS;

  constructor(private canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d');
  }

  /**
   * Fits the canvas to its box and spreads the particles: `ratio` device
   * pixels per CSS pixel, the screen's at most 2x by default (the share
   * image draws the scene at 3x).
   */
  resize(width: number, height: number, ratio = Math.min(2, globalThis.devicePixelRatio || 1)): void {
    this.canvas.width = Math.max(1, Math.round(width * ratio));
    this.canvas.height = Math.max(1, Math.round(height * ratio));
    this.ctx?.setTransform(ratio, 0, 0, ratio, 0, 0);
    this.ratio = ratio;
    const spread = this.width === 0;
    this.width = width;
    this.height = height;
    if (spread) this.populate();
  }

  private populate(): void {
    const r = this.random;
    const { width: w, height: h } = this;
    const flake = (z: number): Flake => ({
      x: r() * w,
      y: r() * h,
      z,
      phase: r() * Math.PI * 2,
      freq: 0.5 + r() * 1.1,
      shape: Math.floor(r() * SHAPES),
      angle: r() * Math.PI * 2,
      spin: (r() - 0.5) * 2.4,
      tumble: 0.8 + r() * 2.2,
    });
    // Most flakes far away, fewer and fewer towards the eye.
    this.flakes = Array.from({ length: MAX.flakes }, () => flake(0.08 + 0.92 * r() ** 1.7));
    this.bokeh = Array.from({ length: MAX.bokeh }, () => flake(1.05 + 0.35 * r()));
    this.streaks = Array.from({ length: MAX.streaks }, () => ({
      x: r() * w * 1.4 - w * 0.2,
      y: 0.08 * h + r() * 0.84 * h,
      z: 0.3 + 0.7 * r(),
      length: 0.25 + 0.35 * r(),
      phase: r() * Math.PI * 2,
    }));
    this.blown = Array.from({ length: MAX.blown }, () => ({ ...flake(0.2 + 0.8 * r()), freq: 1 + r() * 2 }));
    // Frost: ferns from the corners first (mostly the right ones, away from
    // the text), then from the edges once colder: longer from the right edge
    // (clear of the sentence), short along the top and bottom (none above
    // the title or around the dots), tiny on the left; grain of ice nearer
    // the edges first; sparkles at the tips of the earliest ferns.
    const corners: [number, number, number][] = [
      [w, 0, Math.PI * 0.75],
      [w, h, Math.PI * 1.25],
      [w, 0, Math.PI * 0.7],
      [w, h, Math.PI * 1.3],
      [w, 0, Math.PI * 0.82],
      [w, h, Math.PI * 1.18],
      [0, h, Math.PI * 1.75],
      [0, 0, Math.PI * 0.25],
    ];
    const edgeOf = (k: number): [number, number, number, number] => {
      if (k < 0.45) return [w + 2, h * r(), Math.PI, 1.5];
      if (k < 0.65) return [w * (0.3 + 0.7 * r()), h + 2, -Math.PI / 2, 0.45];
      if (k < 0.88) return [w * (0.55 + 0.45 * r()), -2, Math.PI / 2, 0.45];
      return [-2, h * (0.2 + 0.6 * r()), 0, 0.25];
    };
    this.ferns = Array.from({ length: 64 }, (_, i) => {
      if (i < corners.length) {
        const [x, y, a] = corners[i]!;
        const length = (i < 6 ? 42 : 26) + 36 * r();
        return { level: 0.03 + 0.14 * r(), ...growFern(r, x, y, a + (r() - 0.5) * 0.8, length) };
      }
      const [x, y, a, reach] = edgeOf(r());
      return { level: 0.4 + 0.45 * r(), ...growFern(r, x, y, a + (r() - 0.5) * 1, (30 + 45 * r()) * reach) };
    });
    // Grain: anywhere along the edges, thicker on the right.
    const grainEdge = (k: number): [number, number, number, number] => {
      if (k < 0.36) return [w, h * r(), Math.PI, 1];
      if (k < 0.62) return [w * r(), h, -Math.PI / 2, 0.7];
      if (k < 0.86) return [w * r(), 0, Math.PI / 2, 0.6];
      return [0, h * r(), 0, 0.4];
    };
    this.grains = Array.from({ length: 1400 }, () => {
      const [ex, ey, a, reach] = grainEdge(r());
      const depth = 46 * reach * r() ** 2.2;
      return {
        x: ex + Math.cos(a) * depth,
        y: ey + Math.sin(a) * depth,
        size: 0.5 + 0.9 * r(),
        alpha: 0.2 + 0.45 * r(),
        level: 0.04 + 0.75 * (depth / 46) + 0.15 * r(),
      };
    });
    const earliest = [...this.ferns].sort((a, b) => a.level - b.level);
    this.sparkles = Array.from({ length: MAX.sparkles }, (_, i) => {
      const fern = earliest[i % earliest.length]!;
      return {
        x: Math.min(w - 4, Math.max(4, fern.tip[0])),
        y: Math.min(h - 4, Math.max(4, fern.tip[1])),
        size: 3 + 4 * r(),
        period: 2.2 + 2.8 * r(),
        phase: r(),
        level: fern.level,
      };
    });
    // The snowy ridges along the bottom; glints on the snow of the near one,
    // right of the reliability dots in the bottom left corner.
    this.ridges = [ridgeLine(r), ridgeLine(r)];
    // Snow blown off the near crest (wind), right of the dots.
    for (const b of this.blown) this.lift(b, w * (0.3 + 0.7 * r()));
    this.glints = Array.from({ length: MAX.glitter }, () => {
      const x = 0.42 + 0.55 * r();
      const crest = this.ridgeY(1, x) / h;
      return {
        x: w * x,
        y: h * (crest + 0.012 + (0.985 - crest - 0.012) * r()),
        size: 1.6 + 2.6 * r(),
        period: 1.1 + 2.2 * r(),
        phase: r(),
      };
    });
    // Rays all around the sun, spikes of the lens, beams falling through the
    // clouds (down = π/2, left = π).
    this.rays = Array.from({ length: 18 }, (_, i) => ({
      angle: (Math.PI * 2 * (i + r() * 0.7)) / 18,
      width: 0.02 + 0.045 * r(),
      speed: 0.25 + 0.6 * r(),
      phase: r() * Math.PI * 2,
    }));
    // Most glare streaks short, a few long; each flickers on its own.
    this.glare = Array.from({ length: 64 }, () => ({
      angle: r() * Math.PI * 2,
      length: 16 + 120 * r() ** 2.2,
      width: 0.45 + 1.2 * r(),
      speed: 0.7 + 1.8 * r(),
      phase: r() * Math.PI * 2,
    }));
    this.spikes = Array.from({ length: 8 }, (_, i) => ({
      angle: (Math.PI * i) / 4 + 0.2,
      length: (i % 2 ? 34 : 62) * (0.8 + 0.4 * r()),
      speed: 0.6 + 0.8 * r(),
      phase: r() * Math.PI * 2,
    }));
    this.beams = Array.from({ length: 7 }, (_, i) => ({
      angle: Math.PI * (0.32 + (0.62 * (i + 0.2 + 0.6 * r())) / 7),
      width: 0.035 + 0.06 * r(),
      speed: 0.12 + 0.25 * r(),
      phase: r() * Math.PI * 2,
    }));
    // Grey deck: wide clouds over the whole tile, on three depths. Cumulus,
    // in the order they appear as the sky closes: a small far one at the top
    // (the last cloud of a fine day), medium ones below the sun (sunny
    // spells: the sun stays clear), then big near ones across the top that
    // hide the sun and let it pierce.
    this.deck = Array.from({ length: MAX.deck }, (_, i) => {
      const z = (i % 3) / 2 + 0.15 * r();
      return {
        x: (r() * 1.4 - 0.5) * w,
        y: h * (-0.35 + 1.05 * ((i * 0.37 + r() * 0.3) % 1)),
        z,
        scale: 0.8 + 0.6 * z,
        shape: i % CLOUD.deck.shapes,
      };
    });
    this.cumulus = Array.from({ length: MAX.cumulus }, (_, i) => {
      if (i === 0) return { x: -w * 0.05, y: -h * 0.02, z: 0.05, scale: 0.38, shape: 0 };
      const big = i >= 4;
      const z = big ? 0.7 + 0.3 * r() : 0.3 + 0.3 * r();
      return {
        x: (((i * 0.43 + 0.3 * r()) % 1) * 1.3 - 0.4) * w,
        y: big ? h * (-0.4 + 0.25 * r()) : h * (0.18 + 0.25 * r()),
        z,
        scale: big ? 0.85 + 0.25 * z : 0.5 + 0.3 * z,
        shape: i % CLOUD.cumulus.shapes,
      };
    });    // Last, so the other particles keep the positions drawn by the seed before the bubbles.
    this.champagne.populate(r, w);
  }

  /** Height (px from the top) of the far (0) or near (1) ridge at `x` (fraction of the width). */
  private ridgeY(layer: 0 | 1, x: number): number {
    const line = this.ridges[layer];
    if (!line.length) return this.height;
    const at = clamp(x) * (line.length - 1);
    const i = Math.min(line.length - 2, Math.floor(at));
    const v = line[i]! + (line[i + 1]! - line[i]!) * (at - i);
    // The far range rises a little higher; both stay below the sentence.
    return this.height * (layer === 0 ? 0.905 - 0.065 * v : 0.96 - 0.07 * v);
  }

  /**
   * The two ridges, drawn once at the tile's size: a far range in the blue of
   * the distance, then a near one whose crest catches the light; faded out
   * on the left, under the reliability dots.
   */
  private ridgeCanvas(): HTMLCanvasElement | null {
    const { width: w, height: h } = this;
    const [far, crest, foot] = this.colours.ridge;
    const key = `${w}x${h}|${far}|${crest}|${foot}`;
    if (this.ridgeImage && this.ridgeKey === key) return this.ridgeImage;
    if (typeof document === 'undefined' || !this.ridges[0].length) return null;
    const ratio = Math.min(2, globalThis.devicePixelRatio || 1);
    const image = this.ridgeImage ?? document.createElement('canvas');
    image.width = Math.max(1, Math.round(w * ratio));
    image.height = Math.max(1, Math.round(h * ratio));
    const c = image.getContext('2d');
    if (!c) return null;
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.clearRect(0, 0, w, h);
    const steps = 96;
    for (const layer of [0, 1] as const) {
      c.beginPath();
      c.moveTo(0, h);
      for (let k = 0; k <= steps; k++) c.lineTo((w * k) / steps, this.ridgeY(layer, k / steps));
      c.lineTo(w, h);
      c.closePath();
      const top = h * (layer === 0 ? 0.84 : 0.89);
      const g = c.createLinearGradient(0, top, 0, h);
      if (layer === 0) {
        g.addColorStop(0, far);
        g.addColorStop(1, fade(far, 0.7));
      } else {
        g.addColorStop(0, crest);
        g.addColorStop(0.55, mix(crest, foot, 0.6));
        g.addColorStop(1, foot);
      }
      c.fillStyle = g;
      c.fill();
    }
    c.globalCompositeOperation = 'destination-out';
    const g = c.createLinearGradient(w * 0.14, 0, w * 0.42, 0);
    g.addColorStop(0, 'rgba(0, 0, 0, 1)');
    g.addColorStop(1, 'rgba(0, 0, 0, 0)');
    c.fillStyle = g;
    c.fillRect(0, 0, w * 0.42, h);
    c.globalCompositeOperation = 'source-over';
    this.ridgeImage = image;
    this.ridgeKey = key;
    return image;
  }

  /**
   * The flake sprites, drawn once per colour and scaled: a soft round speck
   * (index 0, far flakes and blowing snow), irregular flakes made of a few
   * overlapping lobes (1..SHAPES) and a wide soft disc, an out-of-focus
   * flake close to the eye (last).
   */
  private flakeSprites(): HTMLCanvasElement[] {
    if (this.sprites.length && this.spriteColour === this.colours.snow) return this.sprites;
    if (typeof document === 'undefined') return [];
    const colour = this.colours.snow;
    const make = (draw: (c: CanvasRenderingContext2D) => void) => {
      const sprite = document.createElement('canvas');
      sprite.width = sprite.height = 64;
      const c = sprite.getContext('2d');
      if (c) draw(c);
      return sprite;
    };
    const disc = (c: CanvasRenderingContext2D, x: number, y: number, radius: number, core: number) => {
      const g = c.createRadialGradient(x, y, 0, x, y, radius);
      g.addColorStop(0, fade(colour, 1));
      g.addColorStop(core, fade(colour, 0.85));
      g.addColorStop(1, fade(colour, 0));
      c.fillStyle = g;
      c.fillRect(0, 0, 64, 64);
    };
    const random = seeded(7);
    const sprites = [make((c) => disc(c, 32, 32, 32, 0.3))];
    for (let k = 0; k < SHAPES; k++) {
      sprites.push(
        make((c) => {
          disc(c, 32, 32, 20, 0.35);
          for (let lobe = 0; lobe < 4; lobe++) {
            const a = (lobe / 4) * Math.PI * 2 + random() * 1.2;
            const d = 8 + random() * 8;
            disc(c, 32 + Math.cos(a) * d, 32 + Math.sin(a) * d, 9 + random() * 7, 0.3);
          }
        }),
      );
    }
    sprites.push(
      make((c) => {
        const g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
        g.addColorStop(0, fade(colour, 0.7));
        g.addColorStop(0.35, fade(colour, 0.55));
        g.addColorStop(0.7, fade(colour, 0.2));
        g.addColorStop(1, fade(colour, 0));
        c.fillStyle = g;
        c.fillRect(0, 0, 64, 64);
      }),
    );
    this.sprites = sprites;
    this.spriteColour = colour;
    return sprites;
  }

  /** The wind at a height: the steady drift plus gusts that vary in time and with the height. */
  private windAt(y: number): number {
    const { scene: s, time: t } = this;
    const gusts = Math.sin(t * 0.37) + 0.6 * Math.sin(t * 0.93 + 1.7) + 0.35 * Math.sin(t * 2.3 + y * 0.025);
    return s.drift + (s.turbulence * gusts) / 1.95;
  }

  private moveFlake(f: Flake, dt: number): void {
    const { scene: s, width: w, height: h, random: r, time: t } = this;
    const near = 0.35 + 0.9 * f.z;
    f.y += s.fall * near * (1 + 0.18 * Math.sin(t * f.freq * 0.6 + f.phase)) * dt;
    f.x += (this.windAt(f.y) * (0.4 + 0.8 * f.z) + Math.cos(t * f.freq + f.phase) * (5 + 12 * f.z)) * dt;
    f.angle += f.spin * dt;
    const margin = 6 + 20 * Math.max(0, f.z - 1);
    if (f.y > h + margin) {
      f.y = -margin;
      f.x = r() * (w + 80) - 20;
    }
    if (f.x < -margin) f.x += w + 2 * margin;
    if (f.x > w + margin) f.x -= w + 2 * margin;
  }

  /** Advances the particles by `dt` seconds, then draws. */
  step(dt: number): void {
    this.time += dt;
    const { scene: s, width: w, height: h, random: r } = this;
    for (const f of this.flakes) this.moveFlake(f, dt);
    for (const f of this.bokeh) this.moveFlake(f, dt);
    // The wind blows to the left: streaks cross the tile, snow flies off the crest and rises.
    for (const st of this.streaks) {
      st.x -= s.gust * (0.6 + 0.6 * st.z) * dt;
      if (st.x + st.length * w < 0) {
        st.x = w + r() * w * 0.4;
        st.y = 0.08 * h + r() * 0.84 * h;
      }
    }
    for (const b of this.blown) {
      b.x -= s.gust * (0.45 + 0.55 * b.z) * dt;
      b.y += (Math.sin(this.time * b.freq + b.phase) * 16 - 10 - 14 * b.z) * dt;
      if (b.x < -8) this.lift(b, w + 8 + r() * 40);
    }
    // The frost grows (or melts) towards its level in about two seconds.
    this.growth += (s.frost - this.growth) * (1 - Math.exp(-dt * 1.4));
    // Clouds drift slowly to the right, the near ones faster.
    if (s.daylight > 0.01) {
      for (const [kind, clouds] of [
        ['deck', this.deck],
        ['cumulus', this.cumulus],
      ] as const) {
        for (const cl of clouds) {
          // Wind: they race to the left instead, the near ones faster.
          cl.x += (s.breeze > 0 ? -s.breeze * (0.45 + 0.8 * cl.z) : 2.5 + 7 * cl.z) * dt;
          const width = CLOUD[kind].w * cl.scale;
          if (cl.x > w + 10) cl.x = -width - 10;
          if (cl.x < -width - 10) cl.x = w + 10;
        }
      }
    }
    if (s.breeze > 0.01 && s.stage <= 0.01) this.simulateSock(dt);
    if (s.bubbles > 0.01) this.champagne.step(dt, h, s.rise, r);
    if (s.stage > 0.01) {
      this.setStage(true);
      this.painting.step(dt);
    }
    this.render();
  }

  /** Builds the stage painting of the scene, at the canvas's resolution. */
  private setStage(fade: boolean): void {
    const s = this.scene;
    const pixels = this.ratio * coverBox(this.width, this.height).scale;
    this.painting.set(s.stageKind, s.level, pixels, fade);
  }

  /** Puts a grain of blown snow back on the near crest at `x`. */
  private lift(b: Flake, x: number): void {
    const r = this.random;
    b.x = x;
    b.y = this.ridgeY(1, Math.min(1, x / Math.max(1, this.width))) - 1 - 22 * r() ** 1.6;
  }

  /** Draws the current state as a still frame: the frost fully grown to its level. */
  draw(): void {
    this.growth = this.scene.frost;
    if (this.scene.breeze > 0.01 && this.scene.stage <= 0.01) this.settleSock();
    if (this.scene.stage > 0.01) {
      this.setStage(false);
      this.painting.settle();
    }
    this.render();
  }

  /**
   * What the frame drawn last paints under a box (CSS px of the canvas), over
   * a card of colour `card`: the light of the text's background
   * (tileSoloInk.ts); null when nothing can be read.
   */
  backdrop(x: number, y: number, w: number, h: number, card: readonly number[]): Backdrop | null {
    const c = this.ctx;
    const r = this.ratio;
    const left = Math.max(0, Math.floor(x * r));
    const top = Math.max(0, Math.floor(y * r));
    const right = Math.min(this.canvas.width, Math.ceil((x + w) * r));
    const bottom = Math.min(this.canvas.height, Math.ceil((y + h) * r));
    if (!c || right <= left || bottom <= top) return null;
    try {
      return backdropOf(c.getImageData(left, top, right - left, bottom - top).data, card);
    } catch {
      return null;
    }
  }

  /** Where the windsock stands at the tile's size: pole, hoop, length, ground. */
  private sockFrame() {
    const { width: w, height: h } = this;
    const px = w * SOCK.x;
    const hy = h * SOCK.y;
    return {
      px,
      hy,
      hoop: px - SOCK.mouth - 2.5,
      length: Math.min(SOCK.max, w * SOCK.length),
      ground: this.ridgeY(1, SOCK.x) + 3,
    };
  }

  /**
   * The cloth as shown: between its last two simulated steps, by the time
   * left over, so the screen's frames never fall unevenly on the steps.
   */
  private sockPose(): { x: number; y: number; z: number; fill: number }[] {
    const k = clamp(this.sockLeft / SOCK_STEP);
    return this.sock.map((p) => ({
      x: p.px + (p.x - p.px) * k,
      y: p.py + (p.y - p.py) * k,
      z: p.pz + (p.z - p.pz) * k,
      fill: p.fill,
    }));
  }

  /** Hangs the cloth from the hoop (at a new size). */
  private resetSock(): void {
    const f = this.sockFrame();
    const seg = f.length / SOCK_POINTS;
    this.sock = Array.from({ length: SOCK_POINTS + 1 }, (_, i) => {
      const x = f.hoop - i * 0.4;
      const y = f.hy + i * seg;
      return { x, y, z: 0, px: x, py: y, pz: 0, fill: 0 };
    });
    this.sockKey = `${this.width}x${this.height}`;
    this.sockSettled = '';
  }

  /** A still windsock: the cloth left to settle in the wind of the moment. */
  private settleSock(): void {
    const key = `${this.width}x${this.height}`;
    const state = `${key}|${this.scene.sock.toFixed(3)}`;
    if (this.sockKey !== key) this.resetSock();
    if (this.sockSettled === state) return;
    for (let i = 0; i < SOCK_SETTLE; i++) this.sockStep(SOCK_STEP, false);
    this.sockSettled = state;
  }

  /** Advances the cloth by `dt` seconds, in fixed steps (the same motion at any frame rate). */
  private simulateSock(dt: number): void {
    if (this.sockKey !== `${this.width}x${this.height}`) {
      this.resetSock();
      this.settleSock();
    }
    this.sockLeft = Math.min(0.1, this.sockLeft + dt);
    while (this.sockLeft >= SOCK_STEP) {
      this.sockStep(SOCK_STEP, true);
      this.sockLeft -= SOCK_STEP;
    }
    this.sockSettled = '';
  }

  /**
   * One step of the cloth (Verlet): every point is pulled down by its
   * weight and to the left by the wind where the sock is filled (a little
   * where it hangs); the wind's speed and height wander smoothly and travel
   * down the sock, its direction swings slowly towards and away from the eye,
   * and the slack tail flutters. Then the points keep their spacing and the
   * filled part stays straight, like a tube of air.
   */
  private sockStep(dt: number, flows: boolean): void {
    const pts = this.sock;
    if (!pts.length) return;
    if (flows) this.sockTime += dt;
    const t = this.sockTime;
    const wind = clamp(this.scene.sock);
    const f = this.sockFrame();
    const seg = f.length / SOCK_POINTS;
    const n = SOCK_POINTS;
    const g = 520;
    const force = g * 13 * wind * wind;
    const rate = 0.45 + 1.3 * wind;
    const swing = 0.32 * Math.sqrt(wind) * noise(t * 0.19, 3.1);
    const wx = -Math.cos(swing);
    const wz = Math.sin(swing);
    const filled = 0.1 + 1.02 * wind ** 0.8;
    const flutter = 1.1 + 3 * wind;
    const fillRate = 1 - Math.exp(-dt * 2.6);
    const keep = 1 - 0.011;
    for (let i = 1; i <= n; i++) {
      const p = pts[i]!;
      const u = i / n;
      p.fill += (clamp((filled - u) / 0.16 + 0.5) - p.fill) * fillRate;
      const at = t * rate - u * 1.1;
      const push = force * (1 + 0.22 * noise(at, 0.7)) * (0.12 + 0.88 * p.fill);
      const slack = 1 - p.fill;
      const shake = force * 0.32 * u * u * (0.35 + 0.65 * slack);
      // Even in calm air a breath of wind sways the cloth a little.
      const breath = g * 0.07 * u;
      const ax = wx * push + breath * noise(t * 0.42 - u * 0.6, 8.1);
      const ay = g + force * 0.09 * noise(at * 1.3, 5.3) + shake * Math.sin(Math.PI * 2 * (flutter * t - 1.6 * u));
      const az =
        wz * push +
        breath * 1.3 * noise(t * 0.33 - u * 0.5, 9.7) +
        shake * 0.6 * Math.cos(Math.PI * 2 * (flutter * 0.9 * t - 1.6 * u) + 0.5);
      const vx = (p.x - p.px) * keep;
      const vy = (p.y - p.py) * keep;
      const vz = (p.z - p.pz) * keep;
      p.px = p.x;
      p.py = p.y;
      p.pz = p.z;
      p.x += vx + ax * dt * dt;
      p.y += vy + ay * dt * dt;
      p.z += vz + az * dt * dt;
    }
    const root = pts[0]!;
    root.x = root.px = f.hoop;
    root.y = root.py = f.hy;
    root.z = root.pz = 0;
    for (let pass = 0; pass < 10; pass++) {
      for (let i = 0; i < n; i++) {
        const a = pts[i]!;
        const b = pts[i + 1]!;
        const dx = b.x - a.x;
        const dy = b.y - a.y;
        const dz = b.z - a.z;
        const d = Math.hypot(dx, dy, dz) || 1;
        const k = (d - seg) / d;
        if (i === 0) {
          b.x -= dx * k;
          b.y -= dy * k;
          b.z -= dz * k;
        } else {
          b.x -= dx * k * 0.5;
          b.y -= dy * k * 0.5;
          b.z -= dz * k * 0.5;
          a.x += dx * k * 0.5;
          a.y += dy * k * 0.5;
          a.z += dz * k * 0.5;
        }
      }
      // The filled part holds straight, like a tube of air: two points apart
      // keep the distance of a straight line (a symmetric correction, so the
      // cloth does not ring).
      for (let i = 1; i < n; i++) {
        const a = pts[i - 1]!;
        const c = pts[i + 1]!;
        const stiff = 0.5 * Math.min(a === root ? 1 : a.fill, c.fill);
        if (stiff < 0.01) continue;
        const dx = c.x - a.x;
        const dy = c.y - a.y;
        const dz = c.z - a.z;
        const d = Math.hypot(dx, dy, dz) || 1;
        if (d >= 2 * seg) continue;
        const k = ((d - 2 * seg) / d) * stiff;
        const share = a === root ? 1 : 0.5;
        c.x -= dx * k * share;
        c.y -= dy * k * share;
        c.z -= dz * k * share;
        if (a !== root) {
          a.x += dx * k * 0.5;
          a.y += dy * k * 0.5;
          a.z += dz * k * 0.5;
        }
      }
    }
  }

  private render(): void {
    const c = this.ctx;
    if (!c) return;
    const { scene: s, width: w, height: h } = this;
    c.clearRect(0, 0, w, h);
    if (s.daylight > 0.01) this.drawSky(c);
    if (s.pane > 0.01) this.drawPane(c);
    if (s.breeze > 0.01 && s.stage <= 0.01) this.drawSock(c);
    if (s.stake > 0.01) this.stake.draw(c, w, h, this.time, s.depth, s.rime, this.colours.stake, s.stake);
    if (s.bubbles > 0.01)
      this.champagne.draw(c, w, h, this.time, s.bubbles, s.fizz, s.twinkle, this.colours.bubbles, Math.min(1, s.bubbles));
    if (s.dusk > 0.01) this.sunset.draw(c, w, h, this.time, s, this.colours.dusk, Math.min(1, s.dusk));

    if (s.stage > 0.01) {
      // A stage painting: the wind under it, the flakes and the lens over it.
      this.drawStreaks(c);
      this.drawBlown(c);
      this.painting.draw(c, w, h, this.time, this.ratio);
      this.drawFlakes(c);
      this.painting.drawOver(c, w, h, this.time);
    } else {
      this.drawFlakes(c);
      this.drawStreaks(c);
      this.drawBlown(c);
    }
    c.globalAlpha = 1;
  }

  private drawFlakes(c: CanvasRenderingContext2D): void {
    const { scene: s } = this;
    const sprites = s.flakes > 0.01 || s.bokeh > 0.01 ? this.flakeSprites() : [];
    const bokehSprite = sprites[SHAPES + 1];
    if (sprites.length && bokehSprite) {
      // Fast flakes stretch along their path (motion blur), slanted by the wind.
      const blur = Math.max(0, s.fall - 30) / 30;
      const t = this.time;
      this.flakes.forEach((f, i) => {
        const on = clamp(s.flakes - i);
        if (on <= 0) return;
        const size = 1.6 + 6.8 * f.z * f.z;
        c.globalAlpha = on * (0.22 + 0.78 * f.z);
        const sprite = f.z < 0.3 ? sprites[0]! : sprites[1 + f.shape]!;
        if (f.z < 0.3 && blur < 0.05) {
          c.drawImage(sprite, f.x - size / 2, f.y - size / 2, size, size);
          return;
        }
        // Nearer flakes turn and tumble (their width breathes as they flip).
        const slant = Math.atan2(-this.windAt(f.y) * (0.4 + 0.8 * f.z), Math.max(1, s.fall * (0.35 + 0.9 * f.z)));
        const stretch = 1 + blur * f.z;
        const flip = 0.55 + 0.45 * Math.abs(Math.cos(t * f.tumble + f.phase));
        c.save();
        c.translate(f.x, f.y);
        c.rotate(slant);
        c.scale(1, stretch);
        c.rotate(f.angle);
        c.scale(flip, 1);
        c.drawImage(sprite, -size / 2, -size / 2, size, size);
        c.restore();
      });
      // A few big blurred flakes pass close to the eye, in front of the others.
      this.bokeh.forEach((f, i) => {
        const on = clamp(s.bokeh - i);
        if (on <= 0) return;
        const size = 14 + 34 * (f.z - 1);
        c.globalAlpha = on * 0.26;
        c.drawImage(bokehSprite, f.x - size / 2, f.y - size / 2, size, size);
      });
    }
  }

  private drawStreaks(c: CanvasRenderingContext2D): void {
    const { scene: s, width: w } = this;
    if (s.streaks > 0.01) {
      c.lineCap = 'round';
      this.streaks.forEach((st, i) => {
        const on = clamp(s.streaks - i);
        if (on <= 0) return;
        // Head on the left (the wind blows to the left), fading tail behind.
        const length = st.length * w;
        const g = c.createLinearGradient(st.x, 0, st.x + length, 0);
        g.addColorStop(0, fade(this.colours.wind, 0));
        g.addColorStop(0.3, this.colours.wind);
        g.addColorStop(1, fade(this.colours.wind, 0));
        c.strokeStyle = g;
        c.globalAlpha = on * (0.35 + 0.65 * st.z);
        c.lineWidth = 0.8 + 1.4 * st.z;
        c.beginPath();
        for (let k = 0; k <= 12; k++) {
          const x = st.x + (length * k) / 12;
          const y = st.y + Math.sin(x / 70 + st.phase + this.time * 0.8) * (4 + 6 * st.z);
          if (k === 0) c.moveTo(x, y);
          else c.lineTo(x, y);
        }
        c.stroke();
      });
    }
  }

  private drawBlown(c: CanvasRenderingContext2D): void {
    const { scene: s, width: w } = this;
    if (s.blown > 0.01) {
      // Snow of the crest, stretched by its speed, thinning as it rises.
      c.fillStyle = this.colours.ridge[1];
      this.blown.forEach((b, i) => {
        const on = clamp(s.blown - i);
        if (on <= 0) return;
        const height = this.ridgeY(1, clamp(b.x / w)) - b.y;
        c.globalAlpha = on * (0.3 + 0.6 * b.z) * clamp(1.2 - height / 60);
        c.beginPath();
        c.ellipse(b.x, b.y, 1.4 + 3.4 * b.z, 0.6 + 0.7 * b.z, -0.12, 0, Math.PI * 2);
        c.fill();
      });
    }
    c.globalAlpha = 1;
  }

  /**
   * The cold scene: a window pane seen from inside, without a frame. The
   * glass (clear, then colder and colder blue), its reflection and a slow
   * sweep of light, then the frost grown so far (fog and ice grain along the
   * edges, ferns of ice, drawn once per growth step), then sparkles at the
   * tips of the grown ferns.
   */
  private drawPane(c: CanvasRenderingContext2D): void {
    const { scene: s, width: w, height: h, time: t, colours: col } = this;
    const [mild, frozen] = col.pane;
    c.globalAlpha = s.pane;
    const glass = mix(mild, frozen, s.chill);
    const g = c.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, mix(glass, col.sheen, 0.12));
    g.addColorStop(1, glass);
    c.fillStyle = g;
    c.fillRect(0, 0, w, h);

    // The reflection of the glass: two still diagonal bands, and a soft
    // sweep of light crossing the pane now and then.
    c.globalCompositeOperation = 'screen';
    const band = (x: number, width: number, alpha: number) => {
      const skew = h * 0.55;
      const b = c.createLinearGradient(x - width, 0, x + width, 0);
      b.addColorStop(0, fade(col.sheen, 0));
      b.addColorStop(0.5, fade(col.sheen, 1));
      b.addColorStop(1, fade(col.sheen, 0));
      c.fillStyle = b;
      c.globalAlpha = s.pane * alpha;
      c.beginPath();
      c.moveTo(x - width + skew, 0);
      c.lineTo(x + width + skew, 0);
      c.lineTo(x + width - skew, h);
      c.lineTo(x - width - skew, h);
      c.closePath();
      c.fill();
    };
    band(w * 0.7, 26, 0.55);
    band(w * 0.79, 8, 0.45);
    const sweep = (t / 9) % 1;
    if (sweep < 0.45) band(-w * 0.4 + (sweep / 0.45) * w * 1.8, 60, 0.5 * Math.sin((sweep / 0.45) * Math.PI));
    c.globalCompositeOperation = 'source-over';

    const frost = this.frostCanvas();
    if (frost) {
      c.globalAlpha = s.pane;
      c.drawImage(frost, 0, 0, w, h);
    }

    // Sparkles at the tips of the grown ferns.
    if (s.sparkles > 0.01) {
      c.strokeStyle = col.frost;
      c.lineCap = 'round';
      this.sparkles.forEach((sp, i) => {
        const on = clamp(s.sparkles - i) * clamp((this.growth - (sp.level ?? 0) - 0.2) * 8);
        if (on <= 0) return;
        const twinkle = (0.5 - 0.5 * Math.cos(((t / sp.period + sp.phase) % 1) * Math.PI * 2)) ** 3;
        if (twinkle < 0.02) return;
        const size = sp.size * (0.35 + 0.65 * twinkle);
        c.globalAlpha = on * twinkle;
        c.lineWidth = 1;
        c.beginPath();
        c.moveTo(sp.x - size, sp.y);
        c.lineTo(sp.x + size, sp.y);
        c.moveTo(sp.x, sp.y - size);
        c.lineTo(sp.x, sp.y + size);
        c.stroke();
        c.globalAlpha = on * twinkle * 0.6;
        c.lineWidth = 0.8;
        c.beginPath();
        const d = size * 0.45;
        c.moveTo(sp.x - d, sp.y - d);
        c.lineTo(sp.x + d, sp.y + d);
        c.moveTo(sp.x + d, sp.y - d);
        c.lineTo(sp.x - d, sp.y + d);
        c.stroke();
      });
    }
    c.globalAlpha = 1;
  }

  /**
   * The frost grown so far (`growth`, 0..1), drawn once per step of growth:
   * fog and ice grain thickening along the edges (thinner on the left, under
   * the value), then the ferns, each growing from its edge once the growth
   * passes its level: a milky halo, then the crisp ice.
   */
  private frostCanvas(): HTMLCanvasElement | null {
    const { width: w, height: h, growth: g, colours: col } = this;
    const key = `${w}x${h}|${g.toFixed(3)}|${col.frost}|${col.fog}`;
    if (this.frostImage && this.frostKey === key) return this.frostImage;
    if (typeof document === 'undefined') return null;
    const ratio = Math.min(2, globalThis.devicePixelRatio || 1);
    const image = this.frostImage ?? document.createElement('canvas');
    image.width = Math.max(1, Math.round(w * ratio));
    image.height = Math.max(1, Math.round(h * ratio));
    const c = image.getContext('2d');
    if (!c) return null;
    c.setTransform(ratio, 0, 0, ratio, 0, 0);
    c.clearRect(0, 0, w, h);
    this.frostImage = image;
    this.frostKey = key;
    if (g <= 0.005) return image;

    // Fog along the edges, thicker in the corners of the right side.
    const edges = [
      { x0: w, y0: 0, x1: w, y1: 0, inward: [-1, 0], depth: 1 },
      { x0: 0, y0: h, x1: 0, y1: h, inward: [0, -1], depth: 0.9 },
      { x0: 0, y0: 0, x1: 0, y1: 0, inward: [0, 1], depth: 0.75 },
      { x0: 0, y0: 0, x1: 0, y1: 0, inward: [1, 0], depth: 0.45 },
    ] as const;
    for (const edge of edges) {
      const reach = (6 + 48 * g) * edge.depth;
      const [ix, iy] = edge.inward;
      const sx = ix < 0 ? w : 0;
      const sy = iy < 0 ? h : 0;
      const f = c.createLinearGradient(sx, sy, sx + ix * reach, sy + iy * reach);
      f.addColorStop(0, fade(col.fog, Math.min(1, 0.25 + g)));
      f.addColorStop(1, fade(col.fog, 0));
      c.fillStyle = f;
      c.fillRect(ix < 0 ? w - reach : 0, iy < 0 ? h - reach : 0, ix ? reach : w, iy ? reach : h);
    }
    for (const [cx, cy, size] of [
      [w, 0, 1],
      [w, h, 0.9],
      [0, h, 0.55],
    ] as const) {
      const radius = (30 + 110 * g) * size;
      const f = c.createRadialGradient(cx, cy, 0, cx, cy, radius);
      f.addColorStop(0, fade(col.fog, Math.min(1, 0.3 + g)));
      f.addColorStop(1, fade(col.fog, 0));
      c.fillStyle = f;
      c.fillRect(cx - radius, cy - radius, radius * 2, radius * 2);
    }

    // A milky film over the whole glass as it freezes hard.
    c.fillStyle = col.fog;
    c.globalAlpha = 0.35 * g ** 2.5;
    c.fillRect(0, 0, w, h);
    c.globalAlpha = 1;

    // Grain of ice, nearer the edges first.
    c.fillStyle = col.frost;
    for (const grain of this.grains) {
      const on = clamp((g - grain.level) * 5);
      if (on <= 0) continue;
      c.globalAlpha = on * grain.alpha;
      c.fillRect(grain.x, grain.y, grain.size, grain.size);
    }

    // Ferns of ice: the visible part of each, in three widths.
    const buckets: FrostLine[][] = [[], [], []];
    for (const fern of this.ferns) {
      const progress = clamp((g - fern.level) / 0.3);
      if (progress <= 0) continue;
      for (const line of fern.lines) {
        if (line.key > progress) continue;
        buckets[line.width > 0.65 ? 0 : line.width > 0.45 ? 1 : 2]!.push(line);
      }
    }
    c.lineCap = 'round';
    for (const [pass, alpha, widen] of [
      ['halo', 0.24, 3.6],
      ['ice', 1, 1],
    ] as const) {
      c.strokeStyle = fade(col.frost, alpha);
      buckets.forEach((lines, i) => {
        if (!lines.length) return;
        c.globalAlpha = 1;
        c.lineWidth = [0.9, 0.55, 0.35][i]! * widen;
        c.beginPath();
        for (const line of lines) {
          c.moveTo(line.x1, line.y1);
          c.lineTo(line.x2, line.y2);
        }
        c.stroke();
      });
    }
    c.globalAlpha = 1;
    return image;
  }

  /**
   * The sun scene, back to front: the sky (grey to deep blue, lighter at the
   * horizon), the bloom and disc of the sun, the snowy ridges, the grey deck
   * and the cumulus (they hide the sun), the sun's light through the clouds,
   * beams, rays and spikes, the lens flare, the haze of a grey day over the
   * ridges, then the glints of the snow.
   */
  private drawSky(c: CanvasRenderingContext2D): void {
    const { scene: s, width: w, height: h, time: t, colours: col } = this;
    const sx = w * SUN.x;
    const sy = SUN.top;
    const [greyTop, greyFoot, blueTop, blueFoot] = col.sky;

    c.globalAlpha = s.daylight;
    const sky = c.createLinearGradient(0, 0, 0, h);
    sky.addColorStop(0, mix(greyTop, blueTop, s.blue));
    sky.addColorStop(1, mix(greyFoot, blueFoot, s.blue));
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h);

    // Light of the sun: a wide warm bloom, then the disc and its corona.
    c.globalCompositeOperation = 'screen';
    const pulse = 1 + 0.04 * Math.sin(t * 0.9);
    this.glow(c, sx, sy, Math.max(w, h) * 0.95 * pulse, s.sun * 0.75, [
      [0, 1],
      [0.18, 0.45],
      [0.5, 0.12],
      [1, 0],
    ]);
    const disc = s.sun ** 2.2;
    if (disc > 0.01) {
      c.globalAlpha = disc;
      const g = c.createRadialGradient(sx, sy, 0, sx, sy, 46 * pulse);
      g.addColorStop(0, col.core);
      g.addColorStop(0.2, col.core);
      g.addColorStop(0.3, fade(col.sun, 0.95));
      g.addColorStop(0.6, fade(col.sun, 0.35));
      g.addColorStop(1, fade(col.sun, 0));
      c.fillStyle = g;
      c.fillRect(sx - 50, sy - 50, 100, 100);
    }
    // A photographic sun: the core blown out to white, fine glare streaks
    // flickering around it (hidden by the clouds that pass in front).
    if (s.glare > 0.01 && disc > 0.01) {
      c.globalAlpha = disc * s.glare;
      const g = c.createRadialGradient(sx, sy, 0, sx, sy, 16 * pulse);
      g.addColorStop(0, col.core);
      g.addColorStop(0.62, col.core);
      g.addColorStop(1, fade(col.core, 0));
      c.fillStyle = g;
      c.fillRect(sx - 17, sy - 17, 34, 34);
      const turn = t * 0.01;
      for (const streak of this.glare) {
        const flicker = 0.5 + 0.5 * Math.sin(t * streak.speed + streak.phase);
        const length = streak.length * (0.8 + 0.2 * flicker) * pulse;
        c.globalAlpha = disc * s.glare * (0.15 + 0.55 * flicker);
        this.streak(c, sx, sy, streak.angle + turn, length, streak.width, col.core);
      }
    }
    c.globalCompositeOperation = 'source-over';

    // The ridges, lost in the haze of a grey day.
    const ridge = s.ridge > 0.01 ? this.ridgeCanvas() : null;
    if (ridge) {
      c.globalAlpha = s.ridge * s.daylight;
      c.drawImage(ridge, 0, 0, w, h);
    }

    // Clouds, far to near: the grey deck, then the sunlit cumulus.
    for (const [kind, clouds, count, palette] of [
      ['deck', this.deck, s.deck, col.deck],
      ['cumulus', this.cumulus, s.cumulus, col.cumulus],
    ] as const) {
      if (count <= 0.01) continue;
      const sprites = cloudSprites(kind, palette);
      const { w: cw, h: ch } = CLOUD[kind];
      const order = clouds.map((cl, i) => ({ cl, on: clamp(count - i) })).filter((e) => e.on > 0);
      order.sort((a, b) => a.cl.z - b.cl.z);
      for (const { cl, on } of order) {
        const sprite = sprites[cl.shape];
        if (!sprite) continue;
        c.globalAlpha = on * s.daylight * (kind === 'deck' ? 0.78 + 0.22 * cl.z : 0.9 + 0.1 * cl.z);
        c.drawImage(sprite, cl.x, cl.y, cw * cl.scale, ch * cl.scale);
      }
    }

    c.globalCompositeOperation = 'screen';
    // The sun piercing the clouds: its light over them, brightening their edges.
    this.glow(c, sx, sy, 120 * pulse, s.sun * 0.55, [
      [0, 0.9],
      [0.25, 0.5],
      [1, 0],
    ]);
    const length = Math.hypot(w, h) * 1.1;
    // Beams falling through the gaps of the clouds, slowly shimmering.
    if (s.beams > 0.01) {
      const g = c.createRadialGradient(sx, sy, 0, sx, sy, length);
      g.addColorStop(0, fade(col.ray, 0));
      g.addColorStop(0.1, col.ray);
      g.addColorStop(0.55, fade(col.ray, 0.4));
      g.addColorStop(1, fade(col.ray, 0));
      c.fillStyle = g;
      const sway = Math.sin(t * 0.05) * 0.05;
      for (const beam of this.beams) {
        const shimmer = 0.5 + 0.5 * Math.sin(t * beam.speed + beam.phase);
        c.globalAlpha = s.beams * (0.25 + 0.75 * shimmer) * 0.55;
        this.wedge(c, sx, sy, beam.angle + sway, beam.width, length);
      }
    }
    // Rays all around the sun, and the spikes of the lens.
    if (s.rays > 0.01) {
      const g = c.createRadialGradient(sx, sy, 0, sx, sy, length * 0.7);
      g.addColorStop(0, col.ray);
      g.addColorStop(0.3, fade(col.ray, 0.35));
      g.addColorStop(1, fade(col.ray, 0));
      c.fillStyle = g;
      const turn = t * 0.015;
      for (const ray of this.rays) {
        c.globalAlpha = s.rays * (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * ray.speed + ray.phase))) * 0.7;
        this.wedge(c, sx, sy, ray.angle + turn, ray.width, length * 0.7);
      }
      for (const spike of this.spikes) {
        const shimmer = 0.6 + 0.4 * Math.sin(t * spike.speed + spike.phase);
        const reach = spike.length * (0.85 + 0.15 * shimmer) * pulse;
        const sg = c.createRadialGradient(sx, sy, 0, sx, sy, reach);
        sg.addColorStop(0, col.core);
        sg.addColorStop(1, fade(col.core, 0));
        c.fillStyle = sg;
        c.globalAlpha = s.rays * shimmer * 0.8;
        this.wedge(c, sx, sy, spike.angle + turn * 0.5, 0.022, reach);
      }
    }
    // Ghosts of the lens along the line from the sun through the centre.
    if (s.flare > 0.01) {
      const dx = w / 2 - sx;
      const dy = h / 2 - sy;
      const breathe = 0.85 + 0.15 * Math.sin(t * 0.5);
      const ghosts = [
        { at: 0.45, r: 4, ring: false, a: 0.8, tint: col.ray },
        { at: 0.8, r: 11, ring: true, a: 0.45, tint: col.flare },
        { at: 1.05, r: 3, ring: false, a: 0.6, tint: col.flare },
        { at: 1.4, r: 20, ring: true, a: 0.3, tint: col.flare },
        { at: 1.75, r: 7, ring: false, a: 0.35, tint: col.ray },
      ];
      for (const ghost of ghosts) {
        const x = sx + dx * ghost.at;
        const y = sy + dy * ghost.at;
        c.globalAlpha = s.flare * ghost.a * breathe;
        const g = c.createRadialGradient(x, y, 0, x, y, ghost.r);
        g.addColorStop(0, fade(ghost.tint, ghost.ring ? 0.15 : 1));
        g.addColorStop(ghost.ring ? 0.82 : 0.5, fade(ghost.tint, ghost.ring ? 0.9 : 0.6));
        g.addColorStop(1, fade(ghost.tint, 0));
        c.fillStyle = g;
        c.beginPath();
        if (ghost.ring) {
          for (let k = 0; k < 6; k++) {
            const a = (k * Math.PI) / 3 + 0.3;
            if (k === 0) c.moveTo(x + Math.cos(a) * ghost.r, y + Math.sin(a) * ghost.r);
            else c.lineTo(x + Math.cos(a) * ghost.r, y + Math.sin(a) * ghost.r);
          }
          c.closePath();
        } else {
          c.arc(x, y, ghost.r, 0, Math.PI * 2);
        }
        c.fill();
      }
    }
    c.globalCompositeOperation = 'source-over';

    // The haze of a grey day: the bottom of the tile fades into the sky.
    if (s.sky > 0.01) {
      const haze = c.createLinearGradient(0, h * 0.55, 0, h);
      haze.addColorStop(0, fade(greyFoot, 0));
      haze.addColorStop(1, fade(greyFoot, 0.9));
      c.globalAlpha = s.sky * s.daylight;
      c.fillStyle = haze;
      c.fillRect(0, h * 0.55, w, h * 0.45);
    }

    // Glints of fresh snow on the ridge: sharp flashes, long spikes, then nothing.
    if (s.glitter > 0.01) {
      c.lineCap = 'round';
      this.glints.forEach((gl, i) => {
        const on = clamp(s.glitter - i);
        if (on <= 0) return;
        const wave = Math.max(0, Math.sin(((t / gl.period + gl.phase) % 1) * Math.PI * 2));
        const flash = wave ** 6;
        if (flash < 0.02) return;
        const size = gl.size * (0.4 + 0.6 * flash);
        c.globalAlpha = on * flash;
        const halo = c.createRadialGradient(gl.x, gl.y, 0, gl.x, gl.y, size * 1.4);
        halo.addColorStop(0, col.glint);
        halo.addColorStop(1, fade(col.glint, 0));
        c.fillStyle = halo;
        c.fillRect(gl.x - size * 1.4, gl.y - size * 1.4, size * 2.8, size * 2.8);
        c.strokeStyle = col.glint;
        c.lineWidth = 0.9;
        c.beginPath();
        c.moveTo(gl.x - size * 1.8, gl.y);
        c.lineTo(gl.x + size * 1.8, gl.y);
        c.moveTo(gl.x, gl.y - size * 1.2);
        c.lineTo(gl.x, gl.y + size * 1.2);
        c.stroke();
        c.fillStyle = col.core;
        c.beginPath();
        c.arc(gl.x, gl.y, 0.9, 0, Math.PI * 2);
        c.fill();
      });
    }
    c.globalAlpha = 1;
  }

  /**
   * The windsock, seen from the side: a pole standing on the near ridge,
   * the hoop on a short bracket, and the cloth simulated by `sockStep` in
   * five stripes. Like a real one it fills from the hoop: its first stripes
   * stand out with the wind while the rest still hangs, until the whole
   * sock is straight out; the gusts lift and drop it, it swings towards and
   * away from the eye, and the slack tail flutters.
   */
  private drawSock(c: CanvasRenderingContext2D): void {
    const { scene: s, time: t, colours: col } = this;
    if (!this.sock.length || this.sockKey !== `${this.width}x${this.height}`) this.settleSock();
    const chain = this.sockPose();
    const wind = clamp(s.sock);
    const f = this.sockFrame();
    const { px, hy, ground } = f;
    const { mouth, tail } = SOCK;

    // A smooth line through the simulated points (Catmull-Rom, 3 per span).
    const line: { x: number; y: number; u: number; fill: number }[] = [];
    const last = chain.length - 1;
    for (let i = 0; i < last; i++) {
      const p0 = chain[Math.max(0, i - 1)]!;
      const p1 = chain[i]!;
      const p2 = chain[i + 1]!;
      const p3 = chain[Math.min(last, i + 2)]!;
      for (let k = 0; k < 3; k++) {
        const q = k / 3;
        const q2 = q * q;
        const q3 = q2 * q;
        const spline = (a: number, b: number, cc: number, d: number) =>
          0.5 * (2 * b + (cc - a) * q + (2 * a - 5 * b + 4 * cc - d) * q2 + (3 * b - a - 3 * cc + d) * q3);
        line.push({
          x: spline(p0.x, p1.x, p2.x, p3.x),
          y: spline(p0.y, p1.y, p2.y, p3.y),
          u: (i + q) / last,
          fill: p1.fill + (p2.fill - p1.fill) * q,
        });
      }
    }
    line.push({ x: chain[last]!.x, y: chain[last]!.y, u: 1, fill: chain[last]!.fill });
    line[0]!.fill = 1;

    // Normals on the same side all along (up when the sock is out, left of
    // the pole when it hangs: the light comes from the upper left); never
    // turned point by point, or the lit side of a hanging tail would swap at
    // every sway. Radius: open where the air fills it, flat where it hangs,
    // a soft ripple running down.
    const ripple = 0.025 + 0.05 * wind;
    const speed = 0.8 + 2.2 * wind;
    const pts = line.map((p, k) => {
      const a = line[Math.max(0, k - 1)]!;
      const b = line[Math.min(line.length - 1, k + 1)]!;
      let dx = b.x - a.x;
      let dy = b.y - a.y;
      const d = Math.hypot(dx, dy) || 1;
      dx /= d;
      dy /= d;
      const nx = -dy;
      const ny = dx;
      const open = 0.46 + 0.54 * p.fill;
      const wave = k ? 1 + ripple * p.fill * Math.sin(Math.PI * 2 * (p.u * 2.6 - t * speed)) : 1;
      return { x: p.x, y: p.y, nx, ny, r: (mouth + (tail - mouth) * p.u) * open * wave };
    });
    const steps = pts.length - 1;

    c.globalAlpha = 1;
    // The pole: a metal tube, lit on its left, from the ridge to above the hoop.
    const pole = c.createLinearGradient(px - 1.8, 0, px + 1.8, 0);
    pole.addColorStop(0, mix(col.pole, col.light, 0.5));
    pole.addColorStop(0.45, col.pole);
    pole.addColorStop(1, mix(col.pole, col.shade, 0.55));
    c.fillStyle = pole;
    c.fillRect(px - 1.8, hy - mouth - 4, 3.6, ground - hy + mouth + 4);
    c.beginPath();
    c.arc(px, hy - mouth - 4, 2.4, 0, Math.PI * 2);
    c.fill();

    // The cloth: the whole outline in the shade (it shows between the
    // stripes and inside the folds), then each stripe lit as a tube.
    const outline = (from: number, to: number) => {
      c.beginPath();
      for (let k = from; k <= to; k++) c.lineTo(pts[k]!.x + pts[k]!.nx * pts[k]!.r, pts[k]!.y + pts[k]!.ny * pts[k]!.r);
      for (let k = to; k >= from; k--) c.lineTo(pts[k]!.x - pts[k]!.nx * pts[k]!.r, pts[k]!.y - pts[k]!.ny * pts[k]!.r);
      c.closePath();
    };
    c.lineJoin = 'round';
    outline(0, steps);
    c.fillStyle = col.shade;
    c.fill();
    const per = steps / SOCK.stripes;
    for (let i = 0; i < SOCK.stripes; i++) {
      const from = Math.round(i * per);
      const to = Math.min(steps, Math.round((i + 1) * per));
      const mid = pts[Math.round((from + to) / 2)]!;
      const colour = col.sock[i % 2]!;
      const g = c.createLinearGradient(
        mid.x + mid.nx * mid.r,
        mid.y + mid.ny * mid.r,
        mid.x - mid.nx * mid.r,
        mid.y - mid.ny * mid.r,
      );
      g.addColorStop(0, mix(colour, col.light, 0.35));
      g.addColorStop(0.28, colour);
      g.addColorStop(0.7, mix(colour, col.shade, 0.28));
      g.addColorStop(1, mix(colour, col.shade, 0.6));
      outline(from, to);
      c.fillStyle = g;
      c.fill();
    }
    // A soft sheen along the top of the cloth.
    c.beginPath();
    pts.forEach((p, k) => {
      const at = [p.x + p.nx * p.r * 0.5, p.y + p.ny * p.r * 0.5] as const;
      if (k === 0) c.moveTo(...at);
      else c.lineTo(...at);
    });
    c.strokeStyle = fade(col.light, 0.5);
    c.lineWidth = 1.1;
    c.lineCap = 'round';
    c.stroke();

    // The hoop: a metal ring at the mouth, on a bracket from the pole. Its
    // ellipse opens as the sock turns towards or away from the eye; the
    // inside shows when the tail points away.
    const first = pts[0]!;
    const a0 = chain[0]!;
    const a1 = chain[1]!;
    const depth = (a1.z - a0.z) / (Math.hypot(a1.x - a0.x, a1.y - a0.y, a1.z - a0.z) || 1);
    c.strokeStyle = col.pole;
    c.lineWidth = 1.4;
    c.beginPath();
    c.moveTo(px, hy - mouth - 1);
    c.lineTo(first.x + first.nx * mouth, first.y + first.ny * mouth);
    c.moveTo(px, hy + mouth * 0.6);
    c.lineTo(first.x - first.nx * mouth, first.y - first.ny * mouth);
    c.stroke();
    c.beginPath();
    c.ellipse(first.x, first.y, mouth, 2.2 + mouth * Math.abs(depth), Math.atan2(first.ny, first.nx), 0, Math.PI * 2);
    c.fillStyle = depth < 0 ? mix(col.shade, col.sock[0], 0.25) : mix(col.sock[0], col.shade, 0.2);
    c.fill();
    c.lineWidth = 1.6;
    c.stroke();
  }

  /** A soft round light of the sun's colour (`stops`: offset, share of `alpha`). */
  private glow(
    c: CanvasRenderingContext2D,
    x: number,
    y: number,
    radius: number,
    alpha: number,
    stops: readonly (readonly [number, number])[],
  ): void {
    if (alpha <= 0.01) return;
    const g = c.createRadialGradient(x, y, 0, x, y, radius);
    for (const [at, share] of stops) g.addColorStop(at, fade(this.colours.sun, share));
    c.globalAlpha = alpha;
    c.fillStyle = g;
    c.fillRect(x - radius, y - radius, radius * 2, radius * 2);
  }

  /** A streak from (x, y) towards `angle`: `width` px wide at the base, tapering and fading to its tip. */
  private streak(c: CanvasRenderingContext2D, x: number, y: number, angle: number, length: number, width: number, colour: string): void {
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const g = c.createLinearGradient(x, y, x + dx * length, y + dy * length);
    g.addColorStop(0, colour);
    g.addColorStop(0.3, fade(colour, 0.45));
    g.addColorStop(1, fade(colour, 0));
    c.fillStyle = g;
    c.beginPath();
    c.moveTo(x - dy * width, y + dx * width);
    c.lineTo(x + dx * length, y + dy * length);
    c.lineTo(x + dy * width, y - dx * width);
    c.closePath();
    c.fill();
  }

  /** A thin wedge from (x, y) towards `angle`, `width` rad on each side. */
  private wedge(c: CanvasRenderingContext2D, x: number, y: number, angle: number, width: number, length: number): void {
    c.beginPath();
    c.moveTo(x, y);
    c.lineTo(x + Math.cos(angle - width) * length, y + Math.sin(angle - width) * length);
    c.lineTo(x + Math.cos(angle + width) * length, y + Math.sin(angle + width) * length);
    c.closePath();
    c.fill();
  }
}
