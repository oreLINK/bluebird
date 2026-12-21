/**
 * The sunset of the `sunset` solo effect (the sunset KPI, TILES.md §2):
 * "Embrasement". The sun sets in a col between two ranges, seen from the
 * top of the ski area, under a sky that clears band by band:
 *
 *   - a far range in backlight, its crest lined with gold, lost in a haze;
 *   - the main snowy range cut into facets: a spur falls from each peak, a
 *     gully from each col; the face turned to the sun (right of a peak) is
 *     lit warm, the other one in a violet shade; couloirs and rock below;
 *     the shade of the Earth climbs the faces slowly (alpenglow);
 *   - a valley mist, a dark middle range, a near snow slope with glints;
 *   - clouds as fractal noise (`cloudTexture`): a grey deck (first band), broken
 *     clouds with lit undersides, veils of pink cirrus; soft crepuscular
 *     rays; the disc flattened and wavering at the horizon; Venus.
 *
 * Pure geometry (`duskLandscape`, `sunHeight`, `cloudTexture`, tested) and a
 * painter (`DuskScene`) called by `SoloCanvas` (tiles/tileSoloScene.ts),
 * which gives it the amounts of `sceneOf('sunset', s)`. Shapes are written
 * on a 358 × 172 design (a solo tile at 390 px) and scaled to the tile. No
 * canvas `filter` (Safari); no import from tileSoloScene.ts (CONTEXT.md §8).
 */
import { fade, mix } from './tileSoloColour';

/** Colours of the sunset, read from the `--solo-dusk-*` tokens (light: pastel, dark: deep). */
export interface DuskColours {
  /** Overcast sky, top and bottom. */
  grey: readonly [string, string];
  /** Clear sky from the zenith to the horizon (five stops). */
  sky: readonly [string, string, string, string, string];
  /** The sun: rim of the disc, its white core, its bloom, its rays. */
  sun: string;
  core: string;
  glow: string;
  ray: string;
  /** Clouds: body in shade and lit underside; cirrus. */
  cloud: readonly [string, string];
  cirrus: string;
  /** Ranges: far one; snow in shade, lit face, shadowed face, rock; middle; near slope (top, foot). */
  far: string;
  snow: string;
  lit: string;
  shade: string;
  rock: string;
  mid: string;
  near: readonly [string, string];
  /** Light on the crests, valley mist, the shade of the Earth climbing the faces. */
  rim: string;
  mist: string;
  earth: string;
  /** Venus, glints of the snow, the veil under the text. */
  star: string;
  glint: string;
  veil: string;
}

const WHITE = '#fff';
export const DEFAULT_DUSK_COLOURS: DuskColours = {
  grey: [WHITE, WHITE],
  sky: [WHITE, WHITE, WHITE, WHITE, WHITE],
  sun: WHITE,
  core: WHITE,
  glow: WHITE,
  ray: WHITE,
  cloud: [WHITE, WHITE],
  cirrus: WHITE,
  far: WHITE,
  snow: WHITE,
  lit: WHITE,
  shade: WHITE,
  rock: WHITE,
  mid: WHITE,
  near: [WHITE, WHITE],
  rim: WHITE,
  mist: WHITE,
  earth: WHITE,
  star: WHITE,
  glint: WHITE,
  veil: WHITE,
};

/** Reads the sunset colours of a tile through `token(name)` (the value of `--solo-<name>`). */
export function duskColours(token: (name: string) => string): DuskColours {
  const t = (name: string) => token(`dusk-${name}`);
  return {
    grey: [t('grey-1'), t('grey-2')],
    sky: [t('sky-1'), t('sky-2'), t('sky-3'), t('sky-4'), t('sky-5')],
    sun: t('sun'),
    core: t('core'),
    glow: t('glow'),
    ray: t('ray'),
    cloud: [t('cloud-1'), t('cloud-2')],
    cirrus: t('cirrus'),
    far: t('far'),
    snow: t('snow'),
    lit: t('lit'),
    shade: t('shade'),
    rock: t('rock'),
    mid: t('mid'),
    near: [t('near-1'), t('near-2')],
    rim: t('rim'),
    mist: t('mist'),
    earth: t('earth'),
    star: t('star'),
    glint: t('glint'),
    veil: t('veil'),
  };
}

/**
 * Amounts of the scene, 0..1 (`sceneOf('sunset', s)`): how far the light has
 * turned to fire (`afterglow`: the sun lower, the faces lit, Venus near 1),
 * the grey deck, the broken clouds, the cirrus, the crepuscular rays, Venus.
 */
export interface DuskAmounts {
  afterglow: number;
  overcast: number;
  broken: number;
  cirrus: number;
  shafts: number;
  venus: number;
}

/** The design the shapes are written on (a solo tile at 390 px), and where the sun sets (x). */
export const DUSK = { width: 358, height: 172, sunX: 262 } as const;

/**
 * The landscape (and the sun on it) is drawn squeezed into the lower part of
 * the tile, `y → top + squeeze × y` on the design: the value and the
 * sentence stay over the sky, the sun sets just under the sentence.
 */
export const HORIZON = { top: 43, squeeze: 0.75 } as const;

/** A height of the landscape design, where it is drawn on the tile's design. */
export function onTile(y: number): number {
  return HORIZON.top + HORIZON.squeeze * y;
}

type Point = readonly [number, number];

/** Seeded generator (mulberry32), as in tileSoloScene.ts. */
function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * A ridge line by midpoint displacement between control points (kept as
 * they are): each pass halves the segments and moves the new points up or
 * down by at most `rough` px, less at each pass.
 */
export function ridgeLine(control: readonly Point[], rough: number, passes: number, seed: number): Point[] {
  const r = seeded(seed);
  let points: Point[] = control.map(([x, y]) => [x, y]);
  let amp = rough;
  for (let k = 0; k < passes; k++) {
    const next: Point[] = [points[0]!];
    for (let i = 0; i < points.length - 1; i++) {
      const [x0, y0] = points[i]!;
      const [x1, y1] = points[i + 1]!;
      next.push([(x0 + x1) / 2 + (r() - 0.5) * (x1 - x0) * 0.25, (y0 + y1) / 2 + (r() - 0.5) * amp], [x1, y1]);
    }
    points = next;
    amp *= 0.56;
  }
  return points;
}

/** A facet of the main range: its outline and how much it faces the sun (lit) or not. */
export interface Facet {
  points: Point[];
  lit: boolean;
  /** 0..1: how steeply the face turns to the sun (lit faces only). */
  light: number;
}

export interface DuskLandscape {
  far: Point[];
  main: Point[];
  mid: Point[];
  near: Point[];
  facets: Facet[];
  gullies: Point[][];
}

/** Passes of the main range: a control point every `MAIN_STEP` points of the line. */
const MAIN_PASSES = 4;
const MAIN_STEP = 2 ** MAIN_PASSES;
/** Control points of the main range, and which of them are peaks (p) and cols (v), left to right. */
const MAIN: readonly Point[] = [
  [-2, 114],
  [24, 97],
  [52, 79],
  [70, 88],
  [96, 68],
  [118, 84],
  [142, 74],
  [170, 92],
  [196, 85],
  [224, 104],
  [250, 117],
  [280, 119],
  [310, 108],
  [336, 95],
  [360, 100],
];
const EXTREMA: readonly (readonly ['p' | 'v', number])[] = [
  ['v', 0],
  ['p', 2],
  ['v', 3],
  ['p', 4],
  ['v', 5],
  ['p', 6],
  ['v', 7],
  ['p', 8],
  ['v', 10],
  ['p', 13],
  ['v', 14],
];
/** Depth (design px) the facets reach: the foot of the main range. */
const FOOT = 150;

/**
 * The landscape, on the design (`DUSK`): four ranges back to front, the
 * facets of the main one (a spur falling from each peak, a gully from each
 * col; the face right of a peak lit, the one left of it in shade) and its
 * couloirs. Deterministic: the same mountains at every load.
 */
export function duskLandscape(): DuskLandscape {
  const far = ridgeLine(
    [
      [-2, 108],
      [40, 101],
      [90, 105],
      [140, 97],
      [190, 103],
      [232, 99],
      [262, 105],
      [300, 98],
      [340, 103],
      [360, 101],
    ],
    7,
    4,
    4,
  );
  const main = ridgeLine(MAIN, 12, MAIN_PASSES, 9);
  const mid = ridgeLine(
    [
      [-2, 134],
      [50, 125],
      [100, 131],
      [150, 121],
      [200, 129],
      [250, 127],
      [300, 135],
      [360, 128],
    ],
    7,
    4,
    21,
  );
  const near = ridgeLine(
    [
      [-2, 150],
      [60, 141],
      [130, 146],
      [200, 154],
      [280, 160],
      [360, 156],
    ],
    3,
    3,
    33,
  );
  const fall = (x: number, y: number, lean: number, seed: number): Point[] => {
    const r = seeded(seed);
    const points: Point[] = [[x, y]];
    for (let k = 1; k <= 8; k++) {
      points.push([x + (lean * k) / 8 + (k < 8 ? (r() - 0.5) * 5 : 0), y + ((FOOT - y) * k) / 8]);
    }
    return points;
  };
  const lines = EXTREMA.map(([kind, c], k) => {
    const [x, y] = main[c * MAIN_STEP]!;
    return fall(x, y, kind === 'p' ? 5 : -3, 100 + k);
  });
  const facets: Facet[] = [];
  for (let k = 1; k < EXTREMA.length; k += 2) {
    const peak = EXTREMA[k]![1] * MAIN_STEP;
    const before = EXTREMA[k - 1]![1] * MAIN_STEP;
    const after = EXTREMA[k + 1]![1] * MAIN_STEP;
    const [xp, yp] = main[peak]!;
    const [xv, yv] = main[after]!;
    facets.push({
      points: [...main.slice(before, peak + 1), ...lines[k]!.slice(1), ...[...lines[k - 1]!].reverse()],
      lit: false,
      light: 0,
    });
    facets.push({
      points: [...main.slice(peak, after + 1), ...lines[k + 1]!.slice(1), ...[...lines[k]!].reverse()],
      lit: true,
      light: Math.min(1, ((yv - yp) / Math.max(1, xv - xp)) * 1.3),
    });
  }
  const r = seeded(77);
  const gullies = EXTREMA.filter(([kind]) => kind === 'p').flatMap(([, c]) => {
    const [px, py] = main[c * MAIN_STEP]!;
    return [-1, 1].map((side) => {
      let x = px + side * (3 + r() * 4);
      let y = py + 3;
      const points: Point[] = [[x, y]];
      for (let k = 0; k < 6; k++) {
        x += side * (1.5 + r() * 3);
        y += 4 + r() * 4;
        points.push([x, y]);
      }
      return points;
    });
  });
  return { far, main, mid, near, facets, gullies };
}

/** Height of the sun's centre on the design: above the col at first, then sitting on the far crest. */
export function sunHeight(afterglow: number): number {
  return 96 + 12 * Math.max(0, Math.min(1, afterglow));
}

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const smooth = (a: number, b: number, v: number) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** The kinds of cloud: a grey deck, broken clouds, cirrus. */
export type CloudKind = 'overcast' | 'broken' | 'cirrus';

/**
 * Where each kind of cloud lies on the design (top and height), its noise
 * (lattice cells across the texture and down it: few across and many down
 * stretch the cirrus into streaks; octaves), the cover it keeps (smoothstep
 * of the noise from `edge[0]` to `edge[1]`) and its drift (design px/s).
 */
export const CLOUDS: Record<CloudKind, { top: number; height: number; cells: Point; octaves: number; edge: Point; drift: number }> = {
  overcast: { top: -20, height: 128, cells: [5, 2], octaves: 5, edge: [0.22, 0.52], drift: 0.6 },
  broken: { top: 18, height: 92, cells: [7, 3], octaves: 5, edge: [0.47, 0.66], drift: 1.1 },
  cirrus: { top: 6, height: 78, cells: [3, 9], octaves: 4, edge: [0.54, 0.74], drift: 1.6 },
};

/**
 * Alpha (0..255) of a cloud texture `width` × `height` px: fractal value
 * noise, periodic across (it can scroll forever), cut by the kind's cover and
 * faded at its top and bottom. Pure: tested, and drawn once per size.
 */
export function cloudTexture(kind: CloudKind, width: number, height: number, seed = 11): Uint8ClampedArray {
  const spec = CLOUDS[kind];
  const r = seeded(seed + kind.length * 101);
  const perm = Array.from({ length: 256 }, (_, i) => i);
  for (let i = 255; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [perm[i], perm[j]] = [perm[j]!, perm[i]!];
  }
  const values = Array.from({ length: 256 }, () => r());
  const lattice = (ix: number, iy: number) => values[perm[(perm[ix & 255]! + iy) & 255]!]!;
  const noise = (x: number, y: number, period: number) => {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    const fx = x - ix;
    const fy = y - iy;
    const sx = fx * fx * (3 - 2 * fx);
    const sy = fy * fy * (3 - 2 * fy);
    const x0 = ((ix % period) + period) % period;
    const x1 = (x0 + 1) % period;
    const top = lattice(x0, iy) + (lattice(x1, iy) - lattice(x0, iy)) * sx;
    const bottom = lattice(x0, iy + 1) + (lattice(x1, iy + 1) - lattice(x0, iy + 1)) * sx;
    return top + (bottom - top) * sy;
  };
  const out = new Uint8ClampedArray(width * height);
  const [cx, cy] = spec.cells;
  for (let y = 0; y < height; y++) {
    const v = y / height;
    const envelope = Math.sin(Math.PI * v) ** 0.8;
    for (let x = 0; x < width; x++) {
      let n = 0;
      let amp = 0.5;
      let sum = 0;
      for (let o = 0; o < spec.octaves; o++) {
        const f = 2 ** o;
        n += amp * noise((x / width) * cx * f, v * cy * f + o * 17, cx * f);
        sum += amp;
        amp *= 0.5;
      }
      out[y * width + x] = Math.round(255 * smooth(spec.edge[0], spec.edge[1], n / sum) * envelope);
    }
  }
  return out;
}

/** Glints of the snow on the near slope (design), Venus, the lens-flare ghosts. */
const GLINTS: readonly (readonly [number, number, number])[] = [
  [232, 156, 0],
  [296, 159.5, 2.1],
  [176, 151, 4.3],
];
const VENUS: Point = [318, 56];

export class DuskScene {
  private land = duskLandscape();
  private rays = (() => {
    const r = seeded(41);
    const rays: { x: number; span: number; phase: number }[] = [];
    for (let x = 60; x < 420; x += 26 + r() * 30) rays.push({ x, span: 6 + r() * 14, phase: r() * Math.PI * 2 });
    return rays;
  })();
  /** Cloud textures per kind (alpha, at the tile's size) and their coloured copies. */
  private textures = new Map<CloudKind, HTMLCanvasElement>();
  private tinted = new Map<CloudKind, { key: string; image: HTMLCanvasElement }>();
  private size = '';

  /** The white texture of a kind of cloud at the tile's size, made once (null without a document). */
  private texture(kind: CloudKind, w: number, h: number): HTMLCanvasElement | null {
    if (typeof document === 'undefined') return null;
    const key = `${w}x${h}`;
    if (this.size !== key) {
      this.textures.clear();
      this.tinted.clear();
      this.size = key;
    }
    const known = this.textures.get(kind);
    if (known) return known;
    const spec = CLOUDS[kind];
    const tw = Math.max(8, Math.round(w * 1.5));
    const th = Math.max(8, Math.round((spec.height / DUSK.height) * h));
    const image = document.createElement('canvas');
    image.width = tw;
    image.height = th;
    const c = image.getContext('2d');
    if (!c) return null;
    const alpha = cloudTexture(kind, tw, th);
    const data = c.createImageData(tw, th);
    for (let i = 0; i < alpha.length; i++) {
      data.data[i * 4] = 255;
      data.data[i * 4 + 1] = 255;
      data.data[i * 4 + 2] = 255;
      data.data[i * 4 + 3] = alpha[i]!;
    }
    c.putImageData(data, 0, 0);
    this.textures.set(kind, image);
    return image;
  }

  /** A cloud texture coloured from `top` to `bottom` (its lit underside), cached per colours. */
  private cloud(kind: CloudKind, w: number, h: number, top: string, bottom: string): HTMLCanvasElement | null {
    const base = this.texture(kind, w, h);
    if (!base) return null;
    const key = `${top}|${bottom}`;
    const known = this.tinted.get(kind);
    if (known?.key === key) return known.image;
    const image = known?.image ?? document.createElement('canvas');
    image.width = base.width;
    image.height = base.height;
    const c = image.getContext('2d');
    if (!c) return null;
    c.clearRect(0, 0, image.width, image.height);
    c.drawImage(base, 0, 0);
    c.globalCompositeOperation = 'source-in';
    const g = c.createLinearGradient(0, 0, 0, image.height);
    g.addColorStop(0, top);
    g.addColorStop(0.55, mix(top, bottom, 0.45));
    g.addColorStop(1, bottom);
    c.fillStyle = g;
    c.fillRect(0, 0, image.width, image.height);
    c.globalCompositeOperation = 'source-over';
    this.tinted.set(kind, { key, image });
    return image;
  }

  /**
   * Draws the scene in a box `w` × `h` at `time` (s): the amounts `a`, the
   * colours `k`, the whole at `alpha` (easing in from another effect).
   */
  draw(c: CanvasRenderingContext2D, w: number, h: number, time: number, a: DuskAmounts, k: DuskColours, alpha: number): void {
    const sx = w / DUSK.width;
    const sy = h / DUSK.height;
    const glow = clamp(a.afterglow);
    const clear = clamp(1 - a.overcast);
    /** A colour of the land, greyed under the overcast. */
    const land = (colour: string) => mix(mix(colour, k.grey[0], 0.55), colour, clear);
    /** The sun's centre on the tile's design (the landscape is squeezed: `onTile`). */
    const sunY = onTile(sunHeight(glow));
    const path = (points: readonly Point[], close = true) => {
      c.beginPath();
      points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      if (close) {
        c.lineTo(DUSK.width + 2, DUSK.height + 2);
        c.lineTo(-2, DUSK.height + 2);
        c.closePath();
      }
    };
    const outline = (points: readonly Point[]) => {
      c.beginPath();
      points.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.closePath();
    };

    c.save();
    c.globalAlpha = alpha;

    // ---- Sky: grey under the deck, fire when clear.
    c.save();
    c.scale(sx, sy);
    const sky = c.createLinearGradient(0, 0, 0, DUSK.height);
    const stops = [0, 0.25, 0.45, 0.58, 0.66];
    stops.forEach((at, i) => sky.addColorStop(at, mix(mix(k.grey[0], k.grey[1], at / 0.66), k.sky[i]!, clear)));
    c.fillStyle = sky;
    c.fillRect(-2, -2, DUSK.width + 4, DUSK.height + 4);
    // Warmth around the sun, wider than tall.
    c.save();
    c.translate(DUSK.sunX, sunY);
    c.scale(1, 0.42);
    const warm = c.createRadialGradient(0, 0, 0, 0, 0, 210);
    warm.addColorStop(0, fade(k.glow, (0.1 + 0.6 * glow) * (0.3 + 0.7 * clear)));
    warm.addColorStop(0.4, fade(k.glow, (0.05 + 0.3 * glow) * (0.3 + 0.7 * clear)));
    warm.addColorStop(1, fade(k.glow, 0));
    c.fillStyle = warm;
    c.fillRect(-260, -420, 520, 840);
    c.restore();
    c.restore();

    // ---- Venus, twinkling, once the sky is clear enough.
    if (a.venus > 0.01) {
      const [vx, vy] = VENUS;
      const twinkle = 0.6 + 0.4 * Math.sin(time * 2.6);
      const x = vx * sx;
      const y = vy * sy;
      const halo = c.createRadialGradient(x, y, 0, x, y, 5 * sy);
      halo.addColorStop(0, fade(k.star, 0.5 * a.venus * twinkle));
      halo.addColorStop(1, fade(k.star, 0));
      c.fillStyle = halo;
      c.fillRect(x - 6 * sy, y - 6 * sy, 12 * sy, 12 * sy);
      c.fillStyle = fade(k.star, a.venus * (0.7 + 0.3 * twinkle));
      c.beginPath();
      c.arc(x, y, 1.3 * sy, 0, Math.PI * 2);
      c.fill();
    }

    // ---- The sun: bloom, a streak along the horizon, the disc (flattened, wavering).
    const x0 = DUSK.sunX * sx;
    const y0 = sunY * sy;
    const radius = 14 * sy;
    const bloom = c.createRadialGradient(x0, y0, 0, x0, y0, radius * 4);
    bloom.addColorStop(0, fade(k.core, 0.2 + 0.7 * glow));
    bloom.addColorStop(0.3, fade(k.glow, (0.15 + 0.55 * glow) * (0.4 + 0.6 * clear)));
    bloom.addColorStop(1, fade(k.glow, 0));
    c.fillStyle = bloom;
    c.fillRect(x0 - radius * 4, y0 - radius * 4, radius * 8, radius * 8);
    if (clear > 0.02) {
      c.save();
      c.translate(x0 - 20 * sx, y0 + sy);
      c.scale(1, 0.03);
      const streak = c.createRadialGradient(0, 0, 0, 0, 0, 150 * sx);
      streak.addColorStop(0, fade(k.core, clear * (0.25 + 0.35 * glow)));
      streak.addColorStop(1, fade(k.core, 0));
      c.fillStyle = streak;
      c.fillRect(-160 * sx, -160 * sx, 320 * sx, 320 * sx);
      c.restore();
      const waver = glow > 0.75 ? (glow - 0.75) * 4 : 0;
      const flat = 1 - 0.12 * waver + 0.035 * waver * Math.sin(time * 2.4);
      const wide = 1 + 0.02 * waver * Math.sin(time * 2.4 + 1);
      c.save();
      c.translate(x0, y0);
      c.scale(wide, flat);
      const disc = c.createLinearGradient(0, -radius, 0, radius);
      disc.addColorStop(0, k.core);
      disc.addColorStop(0.6, mix(k.core, k.sun, 0.55));
      disc.addColorStop(1, k.sun);
      c.globalAlpha = alpha * clear;
      c.fillStyle = disc;
      c.beginPath();
      c.arc(0, 0, radius, 0, Math.PI * 2);
      c.fill();
      c.restore();
      c.globalAlpha = alpha;
    }

    // ---- Clouds of the band (the KPI counts the cover over the summit).
    for (const [kind, amount, top, bottom] of [
      ['overcast', a.overcast, mix(k.grey[0], k.cloud[0], 0.3), mix(k.grey[1], k.cloud[1], 0.25)],
      ['broken', a.broken, k.cloud[0], mix(k.cloud[0], k.cloud[1], 0.4 + 0.6 * clear)],
      ['cirrus', a.cirrus, mix(k.cirrus, k.cloud[0], 0.25), mix(k.cirrus, k.cloud[1], 0.5)],
    ] as const) {
      if (amount < 0.01) continue;
      const image = this.cloud(kind, w, h, top, bottom);
      if (!image) continue;
      const spec = CLOUDS[kind];
      const y = spec.top * sy;
      const shift = (time * spec.drift * sx) % image.width;
      c.globalAlpha = alpha * Math.min(1, amount);
      c.drawImage(image, -shift, y, image.width, image.height);
      c.drawImage(image, image.width - shift, y, image.width, image.height);
    }
    c.globalAlpha = alpha;

    // ---- Crepuscular rays: soft wedges from the sun, screened on the sky.
    if (a.shafts > 0.01) {
      c.save();
      c.globalCompositeOperation = 'screen';
      c.scale(sx, sy);
      for (const ray of this.rays) {
        const pulse = 0.7 + 0.3 * Math.sin(time * 0.45 + ray.phase);
        for (const widen of [0, 3, 7]) {
          const g = c.createLinearGradient(0, sunY, 0, -20);
          g.addColorStop(0, fade(k.ray, (a.shafts * pulse) / 3));
          g.addColorStop(0.6, fade(k.ray, (a.shafts * pulse * 0.3) / 3));
          g.addColorStop(1, fade(k.ray, 0));
          c.fillStyle = g;
          c.beginPath();
          c.moveTo(DUSK.sunX, sunY);
          c.lineTo(ray.x - widen, -20);
          c.lineTo(ray.x + ray.span + widen, -20);
          c.closePath();
          c.fill();
        }
      }
      c.restore();
    }

    // ---- The ranges, on the design, squeezed into the lower part of the tile.
    c.save();
    c.scale(sx, sy);
    c.translate(0, HORIZON.top);
    c.scale(1, HORIZON.squeeze);
    const { far, main, mid, near, facets, gullies } = this.land;

    // Far range in backlight, its crest lined with light, then a haze.
    const farFill = c.createLinearGradient(0, 90, 0, 130);
    farFill.addColorStop(0.7, land(k.far));
    farFill.addColorStop(1, mix(land(k.far), k.sky[4], 0.35 * clear));
    c.fillStyle = farFill;
    path(far);
    c.fill();
    c.strokeStyle = fade(k.rim, 0.5 * glow * clear);
    c.lineWidth = 0.8;
    path(far, false);
    c.stroke();
    c.save();
    c.translate(DUSK.sunX - 30, 112);
    c.scale(1, 10 / 230);
    const haze = c.createRadialGradient(0, 0, 0, 0, 0, 230);
    haze.addColorStop(0, fade(mix(mix(k.grey[1], k.sky[4], clear), WHITE, 0.2), 0.18 + 0.3 * glow));
    haze.addColorStop(1, fade(k.sky[4], 0));
    c.fillStyle = haze;
    c.fillRect(-240, -240, 480, 480);
    c.restore();

    // Main range: snow in shade, facets, couloirs, rock, the shade of the Earth climbing.
    c.save();
    path(main);
    c.fillStyle = land(k.snow);
    c.fill();
    c.clip();
    const litStrength = 0.35 + 0.65 * glow;
    const litTop = mix(land(k.snow), land(k.lit), litStrength * clear);
    const litFill = c.createLinearGradient(0, 66, 0, 140);
    litFill.addColorStop(0, litTop);
    litFill.addColorStop(0.45, mix(land(k.snow), litTop, 0.55));
    litFill.addColorStop(1, fade(land(k.snow), 0));
    const shadeFill = c.createLinearGradient(0, 66, 0, 140);
    shadeFill.addColorStop(0, land(k.shade));
    shadeFill.addColorStop(1, fade(land(k.shade), 0.4));
    for (const facet of facets) {
      c.fillStyle = facet.lit ? litFill : shadeFill;
      c.globalAlpha = alpha * (facet.lit ? 0.45 + 0.55 * facet.light : 1);
      outline(facet.points);
      c.fill();
    }
    c.globalAlpha = alpha;
    c.strokeStyle = fade(land(k.rock), 0.55);
    for (const [i, gully] of gullies.entries()) {
      c.lineWidth = 0.7 + ((i * 37) % 8) / 10;
      c.beginPath();
      gully.forEach(([x, y], j) => (j ? c.lineTo(x, y) : c.moveTo(x, y)));
      c.stroke();
    }
    const rock = c.createLinearGradient(0, 70, 0, 140);
    rock.addColorStop(0, fade(land(k.rock), 0));
    rock.addColorStop(0.45, fade(land(k.rock), 0.55));
    rock.addColorStop(1, land(k.rock));
    c.fillStyle = rock;
    c.fillRect(-2, 60, DUSK.width + 4, 115);
    if (glow > 0.01 && clear > 0.01) {
      // The shade rises up the faces and comes back down, about every 32 s.
      const climb = 8 * (1 - Math.cos((time * Math.PI * 2) / 32));
      const earth = c.createLinearGradient(0, 104 - climb, 0, 174 - climb);
      earth.addColorStop(0, fade(k.earth, 0));
      earth.addColorStop(0.3, fade(k.earth, 0.75 * glow));
      earth.addColorStop(1, fade(k.earth, 0.9 * glow));
      c.fillStyle = earth;
      c.fillRect(-2, 104 - climb, DUSK.width + 4, 80);
    }
    c.restore();
    c.strokeStyle = fade(k.rim, 0.55 * glow * clear);
    c.lineWidth = 0.9;
    path(main, false);
    c.stroke();

    // Valley mist lit by the low sun, drifting slowly.
    c.save();
    c.translate(200 + 6 * Math.sin(time * 0.05), 124);
    c.scale(1, 7 / 220);
    const mist = c.createRadialGradient(0, 0, 0, 0, 0, 220);
    mist.addColorStop(0, fade(mix(k.grey[1], k.mist, glow), 0.25 + 0.25 * glow));
    mist.addColorStop(1, fade(k.mist, 0));
    c.fillStyle = mist;
    c.fillRect(-230, -230, 460, 460);
    c.restore();

    // Middle range, near slope (the top of the ski area), their crests lit.
    c.fillStyle = land(k.mid);
    path(mid);
    c.fill();
    c.strokeStyle = fade(k.rim, 0.6 * glow * clear);
    path(mid, false);
    c.stroke();
    const nearFill = c.createLinearGradient(0, 140, 0, DUSK.height);
    nearFill.addColorStop(0, land(k.near[0]));
    nearFill.addColorStop(1, land(k.near[1]));
    c.fillStyle = nearFill;
    path(near);
    c.fill();
    c.strokeStyle = fade(mix(k.grey[1], k.rim, glow), 0.35 + 0.4 * glow);
    c.lineWidth = 1;
    path(near, false);
    c.stroke();
    c.restore();

    // ---- Glints of the snow and lens-flare ghosts in the clearest bands.
    const sparkle = clamp((glow - 0.5) * 2) * clear;
    if (sparkle > 0.01) {
      for (const [gx, gy, phase] of GLINTS) {
        const k2 = sparkle * Math.max(0, Math.sin(time * 1.75 + phase)) ** 6;
        if (k2 > 0.02) star(c, gx * sx, onTile(gy) * sy, 3.5 * sy, fade(k.glint, k2));
      }
      const flare = clamp((glow - 0.8) * 5) * clear * (0.85 + 0.15 * Math.sin(time * 0.8));
      for (const [fx, fy, fr, fa] of [
        [224, 96, 5, 0.2],
        [196, 88, 2.4, 0.28],
        [158, 76, 9, 0.08],
      ] as const) {
        c.fillStyle = fade(k.glow, fa * flare);
        c.beginPath();
        c.arc(fx * sx, onTile(fy) * sy, fr * sy, 0, Math.PI * 2);
        c.fill();
      }
    }

    // ---- The veil under the value and the sentence (left) and the head, so the text reads.
    c.save();
    c.translate(80 * sx, 100 * sy);
    c.scale(sx, sy * 0.55);
    const read = c.createRadialGradient(0, 0, 0, 0, 0, 230);
    read.addColorStop(0, k.veil);
    read.addColorStop(0.6, fade(k.veil, 0.4));
    read.addColorStop(1, fade(k.veil, 0));
    c.fillStyle = read;
    c.fillRect(-240, -400, 480, 800);
    c.restore();
    const head = c.createLinearGradient(0, 0, 0, 0.3 * h);
    head.addColorStop(0, fade(k.veil, 0.6));
    head.addColorStop(1, fade(k.veil, 0));
    c.fillStyle = head;
    c.fillRect(0, 0, w, 0.3 * h);
    c.restore();
  }
}

/** A four-pointed sparkle. */
function star(c: CanvasRenderingContext2D, x: number, y: number, r: number, colour: string): void {
  c.fillStyle = colour;
  c.beginPath();
  c.moveTo(x, y - r);
  c.quadraticCurveTo(x, y, x + r, y);
  c.quadraticCurveTo(x, y, x, y + r);
  c.quadraticCurveTo(x, y, x - r, y);
  c.quadraticCurveTo(x, y, x, y - r);
  c.fill();
}
