/**
 * The snow stake of the `stake` and `summit_stake` solo effects (snow on
 * the ground at the base and the top of the slopes, TILES.md §2): a red
 * and white stake without graduation on the right of the tile, buried by
 * the snow shown. Whole when there is no snow; only its tip shows at the top
 * band. The snow has a crust, grain, wind ripples, a scour at the foot of
 * the stake and its cast shadow; spindrift slides over it and glints
 * twinkle; rocks and dry grass show through a thin cover. At the top of the
 * slopes the stake stands before a crest, in colder snow and a stronger
 * wind, with rime feathers grown into the wind, an ice cap, a few icicles
 * and a shine sliding down the frosted stake (`rime`, 0..1).
 *
 * Pure geometry (`stakeDepth`, `stakeSurface`, `surfaceAt`, tested) and a
 * painter (`StakeScene`) called by `SoloCanvas` (tiles/tileSoloScene.ts), whose
 * flakes fall over it. No canvas `filter` (Safari): soft shapes are
 * gradients and layered strokes.
 */
import { fade } from './tileSoloColour';

/** Colours of the stake scene, read from the `--solo-stake-*`, `--solo-drift-*` and `--solo-ice-*` tokens. */
export interface StakeColours {
  /** Red and white bands of the stake, its outline and its cap. */
  bands: readonly [string, string];
  edge: string;
  cap: string;
  /** Snow: its lit crust, body and deep shade; the colder snow of the summit. */
  snow: readonly [string, string, string];
  summit: readonly [string, string, string];
  /** The snow farther away, and the crest behind the summit (top, foot). */
  far: readonly [string, string];
  crest: readonly [string, string];
  /** The lit rim of the surface, the shade of ripples, the shadows, grain, spindrift, glints. */
  rim: string;
  ripple: string;
  shade: string;
  grain: string;
  spin: string;
  glint: string;
  /** Rocks (body, lit side) and dry grass through a thin cover. */
  rock: readonly [string, string];
  grass: string;
  /** Summit: rime ice, its outline, the frost over the stake, the glaze of the crust. */
  ice: string;
  iceEdge: string;
  frost: string;
  glaze: string;
}

const WHITE = '#fff';
export const DEFAULT_STAKE_COLOURS: StakeColours = {
  bands: [WHITE, WHITE],
  edge: WHITE,
  cap: WHITE,
  snow: [WHITE, WHITE, WHITE],
  summit: [WHITE, WHITE, WHITE],
  far: [WHITE, WHITE],
  crest: [WHITE, WHITE],
  rim: WHITE,
  ripple: WHITE,
  shade: WHITE,
  grain: WHITE,
  spin: WHITE,
  glint: WHITE,
  rock: [WHITE, WHITE],
  grass: WHITE,
  ice: WHITE,
  iceEdge: WHITE,
  frost: WHITE,
  glaze: WHITE,
};

/** Reads the stake colours of a tile through `token(name)` (the value of `--solo-<name>`). */
export function stakeColours(token: (name: string) => string): StakeColours {
  const two = (name: string) => [token(`${name}-1`), token(`${name}-2`)] as const;
  const three = (name: string) => [token(`${name}-1`), token(`${name}-2`), token(`${name}-3`)] as const;
  return {
    bands: two('stake'),
    edge: token('stake-edge'),
    cap: token('stake-cap'),
    snow: three('drift'),
    summit: three('drift-summit'),
    far: two('drift-far'),
    crest: two('crest'),
    rim: token('drift-rim'),
    ripple: token('drift-ripple'),
    shade: token('drift-shade'),
    grain: token('drift-grain'),
    spin: token('drift-spin'),
    glint: token('drift-glint'),
    rock: two('rock'),
    grass: token('grass'),
    ice: token('ice'),
    iceEdge: token('ice-edge'),
    frost: token('ice-frost'),
    glaze: token('ice-glaze'),
  };
}

/**
 * The stake: its axis `right` px from the right edge (clear of the swipe
 * arrows and of the share button beside the bottom one), `length` px above the bottom (under the time badge), bands of `band` px, `width` px wide, leaning
 * by `tilt` (rad) about its foot; `tip` px always show above the deepest
 * snow; the snow surface has `points` + 1 points.
 */
export const STAKE = {
  right: 70,
  length: 126,
  band: 16,
  width: 8,
  tilt: (1.5 * Math.PI) / 180,
  tip: 12,
  deepest: 110,
  points: 24,
} as const;

type Point = [number, number];

const clamp = (value: number) => Math.max(0, Math.min(1, value));
const ramp = (s: number, from: number, to: number) => clamp((s - from) / (to - from));

/** A small seeded generator (Park–Miller): the same snow at every frame and every load. */
function lcg(seed: number): () => number {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

/** Snow depth (px at the stake) of a depth 0..1: 0 for no snow, `deepest` at the top band. */
export function stakeDepth(depth: number): number {
  return clamp(depth) * STAKE.deepest;
}

/**
 * The snow surface for a depth (px at the stake): shallower towards the
 * left (under the text), dunes along the wind (`wind`: 1 at the base, more
 * at the summit, calmer near the stake), a scour at the foot of the stake,
 * a bank windward of it, a little noise; never above the stake's tip.
 * Points from the left edge to the right one, y from the top.
 */
export function stakeSurface(width: number, height: number, depth: number, wind = 1, seed = 13): Point[] {
  const r = lcg(seed);
  const phase = r() * 6.28;
  const px = width - STAKE.right;
  const n = STAKE.points;
  const highest = STAKE.length - STAKE.tip;
  return Array.from({ length: n + 1 }, (_, j) => {
    const x = (j * width) / n;
    const u = Math.min(1, x / px);
    const ease = u * u * (3 - 2 * u);
    const calm = 1 - 0.75 * Math.exp(-(((x - px) / 40) ** 2));
    let d = depth * (0.45 + 0.55 * ease);
    const dunes = Math.min(6, depth * wind * 0.07) * Math.sin(x / 31 + phase) + Math.min(2.5, depth * 0.03) * Math.sin(x / 11 + phase * 2);
    d += calm * dunes;
    d -= Math.exp(-(((x - px) / 13) ** 2)) * Math.min(9, depth * 0.16);
    d += Math.exp(-(((x - (px - 36)) / 20) ** 2)) * Math.min(8, depth * 0.12);
    d += (r() - 0.5) * Math.min(3, depth * 0.08);
    return [x, height - Math.max(1.5, Math.min(highest, d))];
  });
}

/** Height (px from the top) of a surface at `x`, linear between its points. */
export function surfaceAt(points: readonly Point[], x: number): number {
  const first = points[0];
  const last = points[points.length - 1];
  if (!first || !last) return 0;
  const step = (last[0] - first[0]) / Math.max(1, points.length - 1);
  const i = Math.max(0, Math.min(points.length - 2, Math.floor((x - first[0]) / step)));
  const [x0, y0] = points[i]!;
  const [, y1] = points[i + 1]!;
  return y0 + (y1 - y0) * ((x - x0) / step);
}

/** A smooth path through points (quadratic curves between their midpoints). */
function trace(c: CanvasRenderingContext2D, points: readonly Point[], move = true): void {
  points.forEach(([x, y], i) => {
    if (i === 0) {
      if (move) c.moveTo(x, y);
      else c.lineTo(x, y);
      return;
    }
    const [px, py] = points[i - 1]!;
    c.quadraticCurveTo(px, py, (px + x) / 2, (py + y) / 2);
  });
  const end = points[points.length - 1];
  if (end) c.lineTo(end[0], end[1]);
}

/** A four-pointed star (a glint) of radius `s`. */
function star(c: CanvasRenderingContext2D, x: number, y: number, s: number): void {
  const k = s * 0.22;
  c.beginPath();
  c.moveTo(x, y - s);
  c.lineTo(x + k, y - k);
  c.lineTo(x + s, y);
  c.lineTo(x + k, y + k);
  c.lineTo(x, y + s);
  c.lineTo(x - k, y + k);
  c.lineTo(x - s, y);
  c.lineTo(x - k, y - k);
  c.closePath();
  c.fill();
}

/** 0 → 1 → 0 over a period, smooth (a twinkle). */
const pulse = (p: number) => 0.5 - 0.5 * Math.cos(p * Math.PI * 2);

/** Fixed details of the scene: dry grass, spindrift, glints (fractions of the width, 0..1 draws). */
interface Blade {
  x: number;
  height: number;
  lean: number;
}
interface Spin {
  x: number;
  lift: number;
  rx: number;
  delay: number;
}
interface Glint {
  x: number;
  below: number;
  size: number;
  delay: number;
}

/** The painter of the stake scene, called by `SoloCanvas` each frame. */
export class StakeScene {
  private grass: Blade[];
  private spins: Spin[];
  private glints: Glint[];
  private grainPattern: CanvasPattern | null = null;
  private grainKey = '';

  constructor() {
    const r = lcg(97);
    this.grass = Array.from({ length: 16 }, () => ({ x: (10 + r() * 300) / 358, height: 4 + r() * 5, lean: (r() - 0.5) * 5 }));
    this.spins = Array.from({ length: 3 }, (_, j) => ({
      x: (210 + j * 40 + r() * 30) / 358,
      lift: r() * 3,
      rx: r() * 10,
      delay: j * 2.1 + r(),
    }));
    this.glints = Array.from({ length: 4 }, () => ({
      x: (110 + r() * 200) / 358,
      below: r(),
      size: 2.4 + r() * 2.2,
      delay: r() * 3.6,
    }));
  }

  /** The grain of the snow: white specks, one pattern per colour. */
  private grain(c: CanvasRenderingContext2D, colour: string): CanvasPattern | null {
    if (this.grainPattern && this.grainKey === colour) return this.grainPattern;
    if (typeof document === 'undefined') return null;
    const tile = document.createElement('canvas');
    tile.width = tile.height = 96;
    const g = tile.getContext('2d');
    if (!g) return null;
    const r = lcg(31);
    for (let i = 0; i < 1100; i++) {
      g.globalAlpha = 0.2 + 0.65 * r();
      g.fillStyle = colour;
      const size = r() < 0.15 ? 1.5 : 1;
      g.fillRect(Math.floor(r() * 96), Math.floor(r() * 96), size, size);
    }
    this.grainPattern = c.createPattern(tile, 'repeat');
    this.grainKey = colour;
    return this.grainPattern;
  }

  /**
   * Draws the scene: `depth` 0..1 (the snow at the stake), `rime` 0 (base)
   * .. 1 (the iciest summit), at `time` seconds (a still frame at any time).
   */
  draw(c: CanvasRenderingContext2D, w: number, h: number, time: number, depth01: number, rime: number, col: StakeColours, alpha: number): void {
    const summit = rime > 0.01;
    const depth = stakeDepth(depth01);
    const px = w - STAKE.right;
    const top = h - STAKE.length;
    const sx = w / 358;
    const near = stakeSurface(w, h, depth, summit ? 1.6 : 1, 13);
    const far = stakeSurface(w, h, Math.max(10, depth * 0.95) + 14, 0.6, 5).map(([x, y]): Point => [x, y - 10]);
    const atPole = surfaceAt(near, px);
    const snow = summit ? col.summit : col.snow;
    const crestY = Math.min(...near.map(([, y]) => y));
    const closeBelow = () => {
      c.lineTo(w + 2, h + 2);
      c.lineTo(-2, h + 2);
      c.closePath();
    };
    c.save();
    c.globalAlpha = alpha;

    // The crest behind the summit, lightly snowed.
    if (summit) {
      const ridge: Point[] = [
        [-2, 96],
        [40, 84],
        [86, 70],
        [118, 78],
        [160, 58],
        [206, 74],
        [250, 66],
        [300, 82],
        [360, 76],
      ].map(([x, y]) => [x! * sx, h - 172 + y!]);
      const g = c.createLinearGradient(0, h - 114, 0, h);
      g.addColorStop(0, col.crest[0]);
      g.addColorStop(1, col.crest[1]);
      c.fillStyle = g;
      c.beginPath();
      ridge.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      closeBelow();
      c.fill();
      c.globalAlpha = alpha * 0.6;
      c.fillStyle = col.crest[0];
      c.beginPath();
      ridge.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
      [...ridge].reverse().forEach(([x, y]) => c.lineTo(x, y + 7 + (Math.round(x / sx) % 3) * 2));
      c.closePath();
      c.fill();
      c.globalAlpha = alpha;
    }

    // The snow farther away.
    const farTop = Math.min(...far.map(([, y]) => y));
    const gf = c.createLinearGradient(0, farTop, 0, h);
    gf.addColorStop(0, col.far[0]);
    gf.addColorStop(1, col.far[1]);
    c.fillStyle = gf;
    c.beginPath();
    trace(c, far);
    closeBelow();
    c.fill();

    // The stake, leaning a little, its bands lit as a cylinder.
    c.save();
    c.translate(px, h);
    c.rotate(STAKE.tilt);
    c.translate(-px, -h);
    const x0 = px - STAKE.width / 2;
    c.fillStyle = col.edge;
    c.beginPath();
    c.roundRect(x0 - 0.5, top - 2, STAKE.width + 1, STAKE.length + 4, 1.5);
    c.fill();
    for (let y = h, k = 0; y > top; y -= STAKE.band, k++) {
      const from = Math.max(top, y - STAKE.band);
      c.fillStyle = col.bands[k % 2]!;
      c.fillRect(x0, from, STAKE.width, y - from);
    }
    const cyl = c.createLinearGradient(x0, 0, x0 + STAKE.width, 0);
    cyl.addColorStop(0, 'rgba(0, 0, 0, 0.35)');
    cyl.addColorStop(0.35, 'rgba(255, 255, 255, 0.35)');
    cyl.addColorStop(0.55, 'rgba(255, 255, 255, 0)');
    cyl.addColorStop(1, 'rgba(0, 0, 0, 0.45)');
    c.fillStyle = cyl;
    c.fillRect(x0, top, STAKE.width, STAKE.length);
    if (summit) {
      // Frost over the bands, its grain, a shine sliding down the ice.
      c.globalAlpha = alpha * 0.5 * rime;
      c.fillStyle = col.frost;
      c.fillRect(x0, top, STAKE.width, STAKE.length);
      const pattern = this.grain(c, col.grain);
      if (pattern) {
        c.globalAlpha = alpha * 0.9 * rime;
        c.fillStyle = pattern;
        c.fillRect(x0, top, STAKE.width, STAKE.length);
      }
      const p = (time % 5.5) / 5.5;
      if (p < 0.55) {
        const y = top - 30 + 150 * (p / 0.55);
        const shine = p < 0.12 ? p / 0.12 : 1 - (p - 0.12) / 0.43;
        const gs = c.createLinearGradient(0, y, 0, y + 26);
        gs.addColorStop(0, 'rgba(255, 255, 255, 0)');
        gs.addColorStop(0.5, 'rgba(255, 255, 255, 0.9)');
        gs.addColorStop(1, 'rgba(255, 255, 255, 0)');
        c.globalAlpha = alpha * shine * rime;
        c.fillStyle = gs;
        c.fillRect(x0, Math.max(top, y), STAKE.width, Math.max(0, Math.min(y + 26, h) - Math.max(top, y)));
      }
      c.globalAlpha = alpha;
    }
    c.fillStyle = col.cap;
    c.beginPath();
    c.roundRect(px - 5, top - 3, 10, 4, 2);
    c.fill();
    c.restore();

    // The snow in front: crust, body and deep shade.
    const body = new Path2D();
    near.forEach(([x, y], i) => {
      if (i === 0) {
        body.moveTo(x, y);
        return;
      }
      const [qx, qy] = near[i - 1]!;
      body.quadraticCurveTo(qx, qy, (qx + x) / 2, (qy + y) / 2);
    });
    const end = near[near.length - 1]!;
    body.lineTo(end[0], end[1]);
    body.lineTo(w + 2, h + 2);
    body.lineTo(-2, h + 2);
    body.closePath();
    const gb = c.createLinearGradient(0, crestY, 0, h + 2);
    gb.addColorStop(0, snow[0]);
    gb.addColorStop(0.08, snow[1]);
    gb.addColorStop(1, snow[2]);
    c.fillStyle = gb;
    c.fill(body);

    // Inside the snow: grain, wind ripples, the shade under the crust, the
    // scour at the foot of the stake and its shadow cast to the left.
    c.save();
    c.clip(body);
    const pattern = this.grain(c, col.grain);
    if (pattern) {
      c.fillStyle = pattern;
      c.fillRect(0, 0, w, h);
    }
    c.lineCap = 'round';
    for (const j of [1, 2, 3]) {
      if (depth <= 12 * j) continue;
      const o = (0.55 - j * 0.12) * ramp(depth, 12 * j, 12 * j + 6);
      const line = near
        .map(([x, y]): Point => [x, y + 7 * j + Math.sin(x / (17 + j * 5) + j) * 2.2])
        .filter(([x]) => x > 20 + j * 30 && x < px - 14);
      if (line.length < 2) continue;
      c.strokeStyle = col.ripple;
      for (const [width, a] of [
        [4.5, 0.25],
        [2.2, 0.5],
      ] as const) {
        c.globalAlpha = alpha * o * a;
        c.lineWidth = width;
        c.beginPath();
        trace(c, line);
        c.stroke();
      }
      c.strokeStyle = snow[0];
      c.globalAlpha = alpha * o;
      c.lineWidth = 1;
      c.beginPath();
      trace(
        c,
        line.map(([x, y]): Point => [x, y - 2]),
      );
      c.stroke();
    }
    c.strokeStyle = col.ripple;
    for (const [width, a] of [
      [8, 0.14],
      [4.5, 0.24],
    ] as const) {
      c.globalAlpha = alpha * a;
      c.lineWidth = width;
      c.beginPath();
      trace(
        c,
        near.map(([x, y]): Point => [x, y + 3.5]),
      );
      c.stroke();
    }
    c.save();
    c.translate(px + 1, atPole + 2);
    c.scale(1, 0.3);
    const gm = c.createRadialGradient(0, 0, 0, 0, 0, 24);
    gm.addColorStop(0, fade(col.shade, 0.7));
    gm.addColorStop(1, fade(col.shade, 0));
    c.globalAlpha = alpha;
    c.fillStyle = gm;
    c.fillRect(-24, -24, 48, 48);
    c.restore();
    const gc = c.createLinearGradient(px, 0, px - 52, 0);
    gc.addColorStop(0, fade(col.shade, 0.45));
    gc.addColorStop(1, fade(col.shade, 0));
    c.fillStyle = gc;
    c.beginPath();
    c.moveTo(px - 4, atPole + 1);
    c.lineTo(px - 50, atPole + 6);
    c.lineTo(px - 48, atPole + 9);
    c.lineTo(px + 4, atPole + 3);
    c.closePath();
    c.fill();
    c.restore();

    // The lit rim of the crust.
    c.globalAlpha = alpha;
    c.strokeStyle = col.rim;
    c.lineWidth = 1.3;
    c.lineCap = 'round';
    c.beginPath();
    trace(c, near);
    c.stroke();

    if (summit) this.drawRime(c, near, px, top, atPole, time, rime, col, alpha);
    else if (depth > 26) {
      // Snow plastered on the windward side of the stake.
      c.globalAlpha = alpha * 0.9 * ramp(depth, 26, 34);
      c.fillStyle = snow[0];
      c.beginPath();
      c.moveTo(px + 4.4, atPole - 12);
      c.quadraticCurveTo(px + 6.8, atPole - 6, px + 4.4, atPole);
      c.lineTo(px + 3.8, atPole);
      c.lineTo(px + 3.8, atPole - 12);
      c.closePath();
      c.fill();
    }

    // Rocks and dry grass through a thin cover.
    const rocks: [number, number, number, number][] = [
      [40, 15, 13, 1 - ramp(depth, 6, 10)],
      [118, 10, 8, 1 - ramp(depth, 6, 10)],
      [196, 18, 15, 1 - ramp(depth, 6, 10)],
      [268, 11, 9, 1 - ramp(depth, 6, 10)],
      [150, 14, 9, ramp(depth, 4, 8) * (1 - ramp(depth, 16, 22))],
    ];
    for (const [rx, rw, rh, on] of rocks) {
      if (on <= 0.01) continue;
      this.rock(c, near, rx * sx, rw, rh, col, snow[0], alpha * on);
    }
    const dry = 1 - ramp(depth, 6, 10);
    if (dry > 0.01) {
      c.globalAlpha = alpha * dry;
      c.strokeStyle = col.grass;
      c.lineWidth = 1.1;
      for (const b of this.grass) {
        const x = b.x * w;
        const y = surfaceAt(near, x) + 1.5;
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + b.lean / 2, y - b.height / 2, x + b.lean, y - b.height);
        c.stroke();
      }
    }

    // Spindrift sliding to the left over the crust (faster at the summit).
    const period = summit ? 4.5 : 6.5;
    this.spins.slice(0, summit ? 3 : 2).forEach((s) => {
      const p = (((time + s.delay) % period) + period) % period / period;
      const eased = p < 0.5 ? 2 * p * p : 1 - (-2 * p + 2) ** 2 / 2;
      const x = s.x * w + 30 - 250 * eased;
      const on = p < 0.3 ? (p / 0.3) * 0.8 : 0.8 * (1 - (p - 0.3) / 0.7);
      if (on <= 0.01 || x < -40) return;
      const rx = (summit ? 26 : 18) + s.rx;
      c.save();
      c.translate(x, surfaceAt(near, x) - 2 - s.lift);
      c.scale(1, 3.6 / rx);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, rx);
      g.addColorStop(0, col.spin);
      g.addColorStop(1, fade(col.spin, 0));
      c.globalAlpha = alpha * on * ramp(depth, 2, 8);
      c.fillStyle = g;
      c.fillRect(-rx, -rx, 2 * rx, 2 * rx);
      c.restore();
    });

    // Glints twinkling on the snow.
    c.fillStyle = col.glint;
    this.glints.slice(0, depth < 8 ? 1 : 4).forEach((g) => {
      const v = pulse((((time + g.delay) % 3.6) + 3.6) % 3.6 / 3.6);
      if (v < 0.02) return;
      const x = g.x * w;
      c.globalAlpha = alpha * v;
      star(c, x, surfaceAt(near, x) + 3 + g.below * Math.min(12, depth * 0.3), g.size * (0.3 + 0.7 * v));
    });
    c.restore();
  }

  /** A rock standing out of the snow at `x`, its lit side and a cap of snow. */
  private rock(
    c: CanvasRenderingContext2D,
    near: readonly Point[],
    x: number,
    w: number,
    hgt: number,
    col: StakeColours,
    capColour: string,
    alpha: number,
  ): void {
    const base = surfaceAt(near, x) + 3;
    const top = base - hgt;
    c.globalAlpha = alpha;
    c.fillStyle = col.rock[0];
    c.beginPath();
    c.moveTo(x - w, base + 2);
    c.quadraticCurveTo(x - w * 0.85, top + 4, x - w * 0.1, top);
    c.quadraticCurveTo(x + w * 0.6, top + 2, x + w, base + 2);
    c.closePath();
    c.fill();
    c.fillStyle = col.rock[1];
    c.beginPath();
    c.moveTo(x - w * 0.55, top + 5);
    c.quadraticCurveTo(x - w * 0.15, top + 0.8, x + w * 0.35, top + 2.5);
    c.quadraticCurveTo(x - w * 0.1, top + 3, x - w * 0.55, top + 5);
    c.fill();
    c.fillStyle = capColour;
    c.beginPath();
    c.moveTo(x - w * 0.5, top + 3);
    c.quadraticCurveTo(x - w * 0.1, top - 1.5, x + w * 0.3, top + 1.5);
    c.quadraticCurveTo(x - w * 0.1, top + 1.8, x - w * 0.5, top + 3);
    c.fill();
  }

  /**
   * The summit's ice: a glaze on the crust, rime feathers grown into the
   * wind (right) and a light frost on the other side, an ice cap, icicles
   * under it and on the feathers, glints on the ice. `rime` scales it all.
   */
  private drawRime(
    c: CanvasRenderingContext2D,
    near: readonly Point[],
    px: number,
    top: number,
    atPole: number,
    time: number,
    rime: number,
    col: StakeColours,
    alpha: number,
  ): void {
    c.strokeStyle = col.glaze;
    c.lineCap = 'round';
    for (const [width, a] of [
      [5, 0.25],
      [2.4, 0.5],
    ] as const) {
      c.globalAlpha = alpha * a * rime;
      c.lineWidth = width;
      c.beginPath();
      trace(
        c,
        near.map(([x, y]): Point => [x, y + 2]),
      );
      c.stroke();
    }

    c.save();
    const foot = top + STAKE.length;
    c.translate(px, foot);
    c.rotate(STAKE.tilt);
    c.translate(-px, -foot);
    const right = px + STAKE.width / 2;
    const left = px - STAKE.width / 2;
    const y0 = top + 2;
    const low = atPole - 1;
    const step = 3.2 + 1.6 * (1 - rime);
    const r = lcg(500);
    c.globalAlpha = alpha;
    c.fillStyle = col.ice;
    c.strokeStyle = col.iceEdge;
    c.lineJoin = 'round';
    c.lineWidth = 0.6;
    if (low > y0 + 2) {
      const feathers = new Path2D();
      const frost = new Path2D();
      feathers.moveTo(right, y0);
      frost.moveTo(left, y0);
      for (let y = y0; y < low; y += step) {
        const up = 1 - (y - y0) / Math.max(1, low - y0);
        const len = (2.5 + r() * 4 + up * 5) * (0.35 + 0.65 * rime);
        feathers.lineTo(right + len, y + 0.6);
        feathers.lineTo(right + len * 0.35, y + 1.8);
        feathers.lineTo(right + 0.2, y + step);
        const l2 = (0.6 + r() * 1.4) * rime;
        frost.lineTo(left - l2, y + 1.2);
        frost.lineTo(left, y + step);
      }
      feathers.lineTo(right, low);
      feathers.closePath();
      frost.lineTo(left, low);
      frost.closePath();
      c.fill(feathers);
      c.stroke(feathers);
      c.globalAlpha = alpha * 0.85;
      c.fill(frost);
      c.globalAlpha = alpha;
    }

    // The cap of ice and its icicles (fewer and shorter with less rime).
    const k = 0.7 + 0.3 * rime;
    c.save();
    c.translate(px, top);
    c.scale(k, k);
    c.lineWidth = 0.7 / k;
    c.beginPath();
    c.moveTo(-6.5, 1.5);
    c.quadraticCurveTo(-8.5, -6, -1, -7.8);
    c.quadraticCurveTo(9, -9.2, 12.5, -3.5);
    c.quadraticCurveTo(14, 1, 9, 2);
    c.quadraticCurveTo(2, 3, -6.5, 1.5);
    c.closePath();
    c.fill();
    c.stroke();
    c.restore();
    const icicles: [number, number][] = [
      [-5.5, 6],
      [-3, 9],
      [0.5, 5],
      [7, 11],
      [10.5, 7],
    ];
    const count = Math.round(2 + 3 * rime);
    c.lineWidth = 0.5;
    c.globalAlpha = alpha * 0.95;
    c.beginPath();
    for (const [dx, length] of icicles.slice(0, count)) {
      const x = px + dx * k;
      const l = length * (0.45 + 0.55 * rime);
      c.moveTo(x - 1.3, top + 1.6);
      c.lineTo(x + 1.3, top + 1.6);
      c.lineTo(x, top + 1.6 + l);
      c.closePath();
    }
    for (const f of [0.3, 0.55].slice(0, rime > 0.85 ? 2 : 1)) {
      const y = y0 + (low - y0) * f;
      if (y > low - 6) continue;
      const x = right + 3 + r() * 3;
      c.moveTo(x - 1, y);
      c.lineTo(x + 1, y);
      c.lineTo(x, y + 4 + r() * 3);
      c.closePath();
    }
    c.fill();
    c.stroke();

    // Glints on the ice.
    c.fillStyle = col.frost;
    [0.15, 0.45, 0.75].slice(0, rime > 0.85 ? 3 : 2).forEach((f, j) => {
      const y = y0 + (low - y0) * f;
      if (y >= low - 4) return;
      const v = pulse((((time + j * 1.1) % 3.6) + 3.6) % 3.6 / 3.6);
      if (v < 0.02) return;
      c.globalAlpha = alpha * v;
      star(c, right + 5 + r() * 3, y, 2.6 * (0.3 + 0.7 * v));
    });
    c.restore();
  }
}
