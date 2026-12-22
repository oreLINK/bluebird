/**
 * Painting kit of the realistic stage scenes of the solo tiles
 * (tiles/solo/tileSoloStage.ts): canvas helpers, fractal noise, ranges,
 * spruces, firs, corn snow, sprites. Everything is drawn on the stage's
 * design (`STAGE_W` × `STAGE_H`, the tile at 390 px), then scaled to the
 * tile. Kept free of imports from tileSoloScene.ts (import cycles, CONTEXT.md
 * §8).
 */
import { fade, mix } from './tileSoloColour';
import { type CloudKind, cloudTexture, ridgeLine } from './tileSoloSunset';

export { fade, mix, ridgeLine };
export type C = CanvasRenderingContext2D;
export type Pt = readonly [number, number];

/** The stage's design: every scene is drawn at this size, then scaled to the tile. */
export const STAGE_W = 358;
export const STAGE_H = 172;
const W = STAGE_W;
const H = STAGE_H;

/** Device pixels per design pixel of the cached layers (set by the stage before a scene is built). */
let resolution = 2;
export function setResolution(ratio: number): void {
  resolution = Math.max(1, Math.min(4, ratio));
}

/** Seeded generator (mulberry32): the same scene at every load. */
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

/** Random numbers of the moving particles (seeded, so a still frame is the same at every load). */
export const rnd = seeded(20261222);

/** A scene in front of the painted sky: moves (`step`), draws (`draw`), and may draw over the flakes (`over`). */
export interface Fg {
  step?(dt: number): void;
  draw(c: C, t: number): void;
  over?(c: C, t: number): void;
}

/** A stage scene for a level 0..1 (the band's position) and the band's index. */
export type StageFactory = (l: number, b: number) => Fg;

export const clamp = (v: number, a = 0, b = 1) => Math.max(a, Math.min(b, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
/** Value along evenly spaced keys for a level 0..1. */
export function across(l: number, keys: readonly number[]): number {
  const p = clamp(l) * (keys.length - 1);
  const i = Math.min(keys.length - 2, Math.floor(p));
  return lerp(keys[i]!, keys[i + 1]!, p - i);
}
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

export function canvas(w: number, h: number, ratio = resolution): [HTMLCanvasElement, C] {
  const el = document.createElement('canvas');
  el.width = Math.max(1, Math.round(w * ratio));
  el.height = Math.max(1, Math.round(h * ratio));
  const c = el.getContext('2d')!;
  c.scale(ratio, ratio);
  return [el, c];
}

export function grad(c: C, x0: number, y0: number, x1: number, y1: number, stops: [number, string][]) {
  const g = c.createLinearGradient(x0, y0, x1, y1);
  for (const [o, col] of stops) g.addColorStop(o, col);
  return g;
}
export function radial(c: C, x: number, y: number, r: number, stops: [number, string][], r0 = 0) {
  const g = c.createRadialGradient(x, y, r0, x, y, r);
  for (const [o, col] of stops) g.addColorStop(o, col);
  return g;
}
export function poly(c: C, pts: readonly Pt[], close = true) {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  if (close) c.closePath();
}
/** A smooth closed or open curve through points (quadratic midpoints). */
export function curve(c: C, pts: readonly Pt[], close = false) {
  c.beginPath();
  if (pts.length < 3) return poly(c, pts, close);
  const mid = (a: Pt, b: Pt): Pt => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  const first = close ? mid(pts[pts.length - 1]!, pts[0]!) : pts[0]!;
  c.moveTo(first[0], first[1]);
  const n = close ? pts.length : pts.length - 1;
  for (let i = close ? 0 : 1; i < n; i++) {
    const p = pts[i]!;
    const m = mid(p, pts[(i + 1) % pts.length]!);
    c.quadraticCurveTo(p[0], p[1], m[0], m[1]);
  }
  if (!close) {
    const last = pts[pts.length - 1]!;
    c.lineTo(last[0], last[1]);
  } else c.closePath();
}

/** Fractal noise (periodic across) tinted in one colour, drawn once per size. */
const noiseCache = new Map<string, HTMLCanvasElement>();
export function noise(kind: CloudKind, w: number, h: number, colour: string, seed = 11): HTMLCanvasElement {
  const key = `${kind}|${w}|${h}|${colour}|${seed}`;
  let el = noiseCache.get(key);
  if (el) return el;
  const alpha = cloudTexture(kind, w, h, seed);
  el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  const c = el.getContext('2d')!;
  const img = c.createImageData(w, h);
  const [r, g, b] = hex(colour);
  for (let i = 0; i < alpha.length; i++) {
    img.data[i * 4] = r;
    img.data[i * 4 + 1] = g;
    img.data[i * 4 + 2] = b;
    img.data[i * 4 + 3] = alpha[i]!;
  }
  c.putImageData(img, 0, 0);
  noiseCache.set(key, el);
  return el;
}
/** Draws a periodic texture scrolled by `dx` px, tiled across the width. */
export function scroll(c: C, tex: HTMLCanvasElement, x: number, y: number, w: number, h: number, dx: number) {
  const off = ((dx % w) + w) % w;
  c.drawImage(tex, x + off - w, y, w, h);
  c.drawImage(tex, x + off, y, w, h);
}

export function hex(colour: string): [number, number, number] {
  const h = colour.replace('#', '');
  const f = h.length === 3 ? h.split('').map((v) => v + v).join('') : h.slice(0, 6);
  return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16)) as [number, number, number];
}
export const rgba = (colour: string, a: number) => {
  const [r, g, b] = hex(colour);
  return `rgba(${r},${g},${b},${a})`;
};

/** Fine grain of snow: a tiling 96 px pattern of light and dark specks. */
let grainEl: HTMLCanvasElement | null = null;
export function grain(c: C, alpha = 1): CanvasPattern | null {
  if (!grainEl) {
    const [el, g] = canvas(96, 96, 1);
    const r = seeded(77);
    for (let i = 0; i < 1600; i++) {
      const light = r() > 0.45;
      g.fillStyle = light ? `rgba(255,255,255,${0.25 + 0.5 * r()})` : `rgba(40,60,100,${0.08 + 0.18 * r()})`;
      const s = 0.5 + r() * 1.2;
      g.fillRect(r() * 96, r() * 96, s, s);
    }
    grainEl = el;
  }
  c.globalAlpha = alpha;
  return c.createPattern(grainEl, 'repeat');
}

/** A four-point star glint with a halo. */
export function glint(c: C, x: number, y: number, size: number, a: number, colour = '#ffffff') {
  if (a <= 0.01) return;
  c.save();
  c.globalAlpha = a;
  c.globalCompositeOperation = 'screen';
  c.fillStyle = radial(c, x, y, size * 1.6, [
    [0, colour],
    [1, fade(colour, 0)],
  ]);
  c.fillRect(x - size * 1.6, y - size * 1.6, size * 3.2, size * 3.2);
  c.strokeStyle = colour;
  c.lineWidth = 0.8;
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(x - size * 2.2, y);
  c.lineTo(x + size * 2.2, y);
  c.moveTo(x, y - size * 1.5);
  c.lineTo(x, y + size * 1.5);
  c.stroke();
  c.restore();
}

/** A flashing glint: sharp on, then nothing (period s, phase 0..1). */
export const flash = (t: number, period: number, phase: number) =>
  Math.max(0, Math.sin(((t / period + phase) % 1) * Math.PI * 2)) ** 6;

/** A snowy range from control points: lit to shaded gradient, a rim of light. */
export function range(c: C, control: Pt[], rough: number, seed: number, top: string, foot: string, rim?: string, bottom = 200) {
  const pts = ridgeLine(control, rough, 5, seed);
  poly(c, [...pts, [pts[pts.length - 1]![0], bottom], [pts[0]![0], bottom]]);
  const minY = Math.min(...pts.map((p) => p[1]));
  c.fillStyle = grad(c, 0, minY, 0, bottom, [
    [0, top],
    [1, foot],
  ]);
  c.fill();
  if (rim) {
    poly(c, pts, false);
    c.strokeStyle = rim;
    c.lineWidth = 0.9;
    c.stroke();
  }
  return pts;
}

/** Faces of a range left of each peak in shade (one light from the right). */
export function facets(c: C, pts: Pt[], shade: string, depth = 60) {
  const win = Math.max(3, Math.round(pts.length / 9));
  for (let i = win; i < pts.length - win; i++) {
    const y = pts[i]![1];
    if (!pts.slice(i - win, i + win + 1).every((p) => p[1] >= y)) continue;
    let j = i;
    while (j > 0 && pts[j - 1]![1] >= pts[j]![1] - 1) j--;
    if (pts[j]![1] - y < 6) continue;
    const [px, py] = pts[i]!;
    const foot: Pt = [px - depth * 0.3, py + depth];
    poly(c, [...pts.slice(j, i + 1), foot, [pts[j]![0] - 4, pts[j]![1] + depth * 0.7]]);
    c.fillStyle = grad(c, 0, py, 0, py + depth, [
      [0, shade],
      [1, fade(shade, 0)],
    ]);
    c.fill();
  }
}

export function surfaceY(pts: readonly Pt[], x: number): number {
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i]!;
    const [x1, y1] = pts[i + 1]!;
    if (x >= x0 && x <= x1) return y0 + ((y1 - y0) * (x - x0)) / Math.max(1e-6, x1 - x0);
  }
  return pts[pts.length - 1]![1];
}

/** A dark veil under the value and the sentence, for bright scenes. */
export function veil(c: C, a: number) {
  if (a <= 0.01) return;
  c.fillStyle = radial(c, 90, 88, 230, [
    [0, `rgba(6,12,32,${0.5 * a})`],
    [0.55, `rgba(6,12,32,${0.28 * a})`],
    [1, 'rgba(6,12,32,0)'],
  ]);
  c.fillRect(0, 0, W, H);
}

/** A cached static layer, drawn once. */
export function cached(paint: (c: C) => void): HTMLCanvasElement {
  const [el, c] = canvas(W, H);
  paint(c);
  return el;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  age: number;
  r: number;
  a: number;
}


/** A soft round sprite (white), drawn scaled for mist and plumes. */
let softEl: HTMLCanvasElement | null = null;
export function soft(): HTMLCanvasElement {
  if (!softEl) {
    const [el, c] = canvas(32, 32, 1);
    c.fillStyle = radial(c, 16, 16, 16, [
      [0, 'rgba(255,255,255,1)'],
      [0.45, 'rgba(255,255,255,0.45)'],
      [1, 'rgba(255,255,255,0)'],
    ]);
    c.fillRect(0, 0, 32, 32);
    softEl = el;
  }
  return softEl;
}

/**
 * Snow grains in perspective (Worley cells): each grain rounded and lit from
 * the upper left, dark crevices between, a specular spot when wet. `top(x)`
 * is the surface line; cells grow from `near` px at the bottom to `far` px at
 * the top. Returns a W × H canvas, clear above the surface.
 */
export function grains(top: (x: number) => number, o: { far: number; near: number; lit: string; shade: string; crevice: string; wet: number; seed: number; ratio?: number }): HTMLCanvasElement {
  const ratio = o.ratio ?? 2;
  const w = W * ratio;
  const h = H * ratio;
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  const c = el.getContext('2d')!;
  const img = c.createImageData(w, h);
  const lit = hexOf(o.lit);
  const sh = hexOf(o.shade);
  const cr = hexOf(o.crevice);
  const hash = (i: number, j: number, k: number) => {
    let n = (i * 374761393 + j * 668265263 + k * 2147483647 + o.seed * 1442695041) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  // Rows in world units: v grows by 1/cell size per row (perspective).
  const minTop = Math.min(...Array.from({ length: 37 }, (_, i) => top((i * W) / 36)));
  const y0 = Math.max(0, Math.floor(minTop * ratio));
  const V = new Float32Array(h + 1);
  const cellAt = (y: number) => {
    const d = clamp((y / ratio - minTop) / (H - minTop));
    return lerp(o.far, o.near, d ** 1.25) * ratio;
  };
  for (let y = y0 + 1; y <= h; y++) V[y] = V[y - 1]! + 1 / cellAt(y);
  for (let y = y0; y < h; y++) {
    const cs = cellAt(y);
    const v = V[y]!;
    for (let x = 0; x < w; x++) {
      const sy = top(x / ratio) * ratio;
      if (y < sy) continue;
      const u = (x - w / 2) / cs;
      const iu = Math.floor(u);
      const iv = Math.floor(v);
      let f1 = 9;
      let f2 = 9;
      let dx1 = 0;
      let dy1 = 0;
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          const px = iu + i + hash(iu + i, iv + j, 1);
          const py = iv + j + hash(iu + i, iv + j, 2);
          const dx = u - px;
          const dy = v - py;
          const d = Math.sqrt(dx * dx + dy * dy);
          if (d < f1) {
            f2 = f1;
            f1 = d;
            dx1 = dx;
            dy1 = dy;
          } else if (d < f2) f2 = d;
        }
      const edge = smooth(0, 0.14, f2 - f1);
      const dome = 1 - smooth(0.05, 0.75, f1);
      const light = clamp(0.55 + 0.45 * ((-dx1 * 0.6 - dy1 * 0.8) / Math.max(0.05, f1)) * (1 - dome * 0.6));
      const b = clamp((0.35 + 0.65 * light) * (0.45 + 0.55 * edge));
      const spec = o.wet * Math.exp(-((dx1 + 0.16) ** 2 + (dy1 + 0.2) ** 2) / 0.012) * edge;
      const k = (y * w + x) * 4;
      for (let ch = 0; ch < 3; ch++) {
        const base = sh[ch]! + (lit[ch]! - sh[ch]!) * b;
        const crev = base + (cr[ch]! - base) * (1 - edge) * 0.7;
        img.data[k + ch] = Math.min(255, crev + 255 * spec * 0.9);
      }
      img.data[k + 3] = Math.round(255 * clamp((y - sy) / 2));
    }
  }
  c.putImageData(img, 0, 0);
  return el;
}
export function hexOf(colour: string): [number, number, number] {
  const h = colour.replace('#', '');
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
}



export interface AlpineOpts {
  seed: number;
  ctrl: Pt[];
  rough?: number;
  snowTop: string;
  snowFoot: string;
  shade: string;
  rock: string;
  rockAmt: number;
  rim?: string;
  haze?: string;
  /** Warm light on the faces right of the peaks (sun from the right). */
  lit?: string;
  foot?: number;
}

/** A line falling from (x, y) to `foot`, wobbling a little. */
function fallLine(x: number, y: number, foot: number, lean: number, seed: number): Pt[] {
  const r = seeded(seed);
  const pts: Pt[] = [[x, y]];
  for (let k = 1; k <= 10; k++) pts.push([x + (lean * k) / 10 + (k < 10 ? (r() - 0.5) * 4 : 0), y + ((foot - y) * k) / 10]);
  return pts;
}

/**
 * A realistic range, after the sunset tile's main range: snow, the faces cut
 * at each peak and col (left of a peak in shade, right of it lit), rock
 * where the crest is steep (streaks falling from it), couloirs from the
 * peaks, rock and haze at the foot, a lit rim.
 */
export function alpine(c: C, o: AlpineOpts): Pt[] {
  const passes = 5;
  const step = 2 ** passes;
  const pts = ridgeLine(o.ctrl, o.rough ?? 10, passes, o.seed);
  const top = Math.min(...pts.map((p) => p[1]));
  const foot = o.foot ?? Math.max(...pts.map((p) => p[1])) + 34;
  const body = () => poly(c, [...pts, [pts[pts.length - 1]![0], H + 4], [pts[0]![0], H + 4]]);
  body();
  c.fillStyle = grad(c, 0, top, 0, foot, [
    [0, o.snowTop],
    [1, o.snowFoot],
  ]);
  c.fill();
  c.save();
  body();
  c.clip();
  // Faces between the control points.
  const ex = o.ctrl.map((p, i) => {
    const [x, y] = pts[Math.min(pts.length - 1, i * step)]!;
    const prev = o.ctrl[i - 1]?.[1] ?? Infinity;
    const next = o.ctrl[i + 1]?.[1] ?? Infinity;
    const kind = p[1] < prev && p[1] < next ? 'p' : p[1] > prev && p[1] > next ? 'v' : '-';
    return { i: i * step, x, y, kind, line: fallLine(x, y, foot, kind === 'p' ? 16 : -10, o.seed + i * 7) };
  });
  for (let k = 1; k < ex.length; k++) {
    const a = ex[k - 1]!;
    const b = ex[k]!;
    const rising = b.y < a.y;
    poly(c, [...pts.slice(a.i, b.i + 1), ...b.line.slice(1), ...[...a.line].reverse()]);
    if (rising) {
      c.fillStyle = grad(c, 0, b.y, 0, foot, [
        [0, o.shade],
        [0.75, fade(o.shade, 0.1)],
        [1, fade(o.shade, 0)],
      ]);
      c.fill();
    } else if (o.lit) {
      const steep = clamp((b.y - a.y) / Math.max(1, b.x - a.x));
      c.fillStyle = grad(c, 0, a.y, 0, foot, [
        [0, fade(o.lit, 0.08 + 0.3 * steep)],
        [1, fade(o.lit, 0)],
      ]);
      c.fill();
    }
  }
  // Rock where the crest is steep: streaks falling from it.
  const r = seeded(o.seed + 99);
  if (o.rockAmt > 0) {
    c.lineCap = 'round';
    for (let i = 3; i < pts.length - 3; i++) {
      const [x, y] = pts[i]!;
      const slope = (pts[i + 3]![1] - pts[i - 3]![1]) / Math.max(1, pts[i + 3]![0] - pts[i - 3]![0]);
      const steep = smooth(0.35, 1.3, Math.abs(slope));
      if (r() > (0.15 + 0.85 * steep) * o.rockAmt) continue;
      const len = 3 + r() * (6 + 26 * steep);
      const lean = -Math.sign(slope) * len * 0.25;
      c.strokeStyle = fade(o.rock, 0.35 + 0.5 * r());
      c.lineWidth = 0.6 + r() * 1.6;
      c.beginPath();
      c.moveTo(x, y + 0.8);
      c.quadraticCurveTo(x + lean * 0.3 + (r() - 0.5) * 3, y + len * 0.5, x + lean, y + len);
      c.stroke();
    }
    // Couloirs from the peaks.
    for (const e of ex) {
      if (e.kind !== 'p') continue;
      for (const side of [-1, 1]) {
        let x = e.x + side * (2 + r() * 4);
        let y = e.y + 2;
        c.beginPath();
        c.moveTo(x, y);
        for (let k = 0; k < 7; k++) {
          x += side * (0.8 + r() * 2.4);
          y += 3 + r() * 4;
          c.lineTo(x, y);
        }
        c.strokeStyle = fade(o.rock, 0.5 * o.rockAmt);
        c.lineWidth = 0.7 + r() * 0.8;
        c.stroke();
      }
    }
    // Scattered outcrops lower down, then rock and forest at the foot.
    const tex = noise('broken', 220, 110, o.rock, o.seed + 5);
    c.globalAlpha = 0.45 * o.rockAmt;
    c.drawImage(tex, pts[0]![0], top + (foot - top) * 0.35, pts[pts.length - 1]![0] - pts[0]![0], (foot - top) * 0.9);
    c.globalAlpha = 1;
    c.fillStyle = grad(c, 0, top + (foot - top) * 0.5, 0, foot + 10, [
      [0, fade(o.rock, 0)],
      [1, fade(o.rock, 0.55 * o.rockAmt)],
    ]);
    c.fillRect(0, top, W, foot - top + 40);
  }
  if (o.haze) {
    c.fillStyle = grad(c, 0, top, 0, foot, [
      [0, fade(o.haze, 0)],
      [0.6, fade(o.haze, 0.2)],
      [1, fade(o.haze, 0.85)],
    ]);
    c.fillRect(0, top, W, foot - top + 10);
  }
  c.restore();
  if (o.rim) {
    poly(c, pts, false);
    c.strokeStyle = o.rim;
    c.lineWidth = 0.8;
    c.stroke();
  }
  return pts;
}

/**
 * A spruce seen close. Whorls from the bottom up so upper ones hang over;
 * several branches per side and whorl, of uneven length, drooping more under
 * the snow; each a dark mass with needle tufts hanging under it; snow as
 * pillows on top of the branches (lit top, blue base, a dark gap under),
 * bigger and more joined with `snow`.
 */
export function spruce(c: C, x: number, base: number, height: number, width: number, snow: number, seed: number) {
  const r = seeded(seed);
  const top = base - height;
  c.fillStyle = '#1a120b';
  c.fillRect(x - 1.8, top + 10, 3.6, height);
  const whorls = Math.max(6, Math.round(height / 7));
  const branches: { k: number; y: number; side: number; len: number; droop: number; lift: number }[] = [];
  for (let i = 0; i < whorls; i++) {
    const k = (i + 0.5) / whorls;
    const y0 = top + height * (0.03 + 0.95 * k);
    const half = (width / 2) * (0.08 + 0.92 * k ** 0.9);
    for (const side of [-1, 1])
      for (let n = 0; n < 3; n++) {
        const len = half * (0.55 + 0.5 * r()) * (n === 0 ? 1 : 0.75);
        branches.push({ k, y: y0 + (r() - 0.5) * 4 + n * 1.5, side, len, droop: (1.5 + 8 * k) * (0.7 + 0.6 * snow) * (0.7 + 0.6 * r()), lift: -1 - 2 * r() * (1 - k) });
      }
  }
  branches.sort((a, b) => b.y - a.y);
  const at = (b: (typeof branches)[0], t: number): Pt => [x + b.side * b.len * t, b.y + b.lift * Math.sin(Math.PI * t * 0.6) + b.droop * t ** 1.7];
  for (const b of branches) {
    // Mass of the branch: thick at the trunk, a ragged tip.
    c.beginPath();
    for (let n = 0; n <= 10; n++) {
      const [bx, by] = at(b, n / 10);
      if (n) c.lineTo(bx, by - 1.2 - 0.8 * (1 - n / 10));
      else c.moveTo(bx, by - 2);
    }
    for (let n = 10; n >= 0; n--) {
      const [bx, by] = at(b, n / 10);
      c.lineTo(bx + (r() - 0.5) * 1.2, by + 2.5 + 5 * (1 - n / 10) * (0.4 + b.k));
    }
    c.closePath();
    c.fillStyle = mix('#06120d', '#0c1d16', r());
    c.fill();
    // Needle tufts hanging under it, the lit ones at the tips.
    c.lineCap = 'round';
    const tufts = Math.max(3, Math.round(b.len / 1.8));
    for (let n = 0; n < tufts; n++) {
      const t = (n + r()) / tufts;
      const [bx, by] = at(b, t);
      c.strokeStyle = t > 0.7 && r() > 0.4 ? '#36614f' : r() > 0.5 ? '#1b372b' : '#0f241b';
      c.lineWidth = 0.6;
      c.beginPath();
      for (let m = 0; m < 3; m++) {
        const l = 2 + 4 * r() * (0.5 + b.k);
        c.moveTo(bx, by);
        c.lineTo(bx + b.side * (0.5 + r() * 1.5), by + l);
      }
      c.stroke();
    }
  }
  if (snow < 0.03) return;
  // Snow pillows, drawn after all branches so the upper ones never hide under needles.
  for (const b of branches) {
    if (r() > 0.45 + 0.55 * snow) continue;
    const pillows = Math.max(1, Math.round((b.len / 4) * (0.5 + 0.7 * snow)));
    for (let n = 0; n < pillows; n++) {
      const t = 0.12 + 0.82 * ((n + 0.3 + r() * 0.4) / pillows);
      if (r() > 0.35 + 0.65 * snow) continue;
      const [bx, by] = at(b, t);
      const rx = (1.6 + 2.8 * r()) * (0.5 + 0.7 * snow) * (1.15 - 0.5 * t) * (0.6 + 0.5 * b.k);
      const ry = rx * (0.45 + 0.2 * r());
      c.fillStyle = 'rgba(2,8,6,0.55)';
      c.beginPath();
      c.ellipse(bx, by + ry * 0.25, rx * 1.05, ry * 0.7, 0, 0, Math.PI);
      c.fill();
      c.fillStyle = radial(c, bx - rx * 0.35, by - ry * 1.3, rx * 1.9, [
        [0, '#ffffff'],
        [0.45, '#edf2fa'],
        [0.8, '#b8c7e2'],
        [1, '#8094bd'],
      ]);
      c.beginPath();
      c.ellipse(bx, by - ry * 0.6, rx, ry, b.side * 0.08, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.fillStyle = radial(c, x - 1, top - 2, 7, [
    [0, '#ffffff'],
    [1, '#a9bcdc'],
  ]);
  c.beginPath();
  c.ellipse(x, top + 2, 1.6 + 2.2 * snow, 3 + 4 * snow, 0, 0, Math.PI * 2);
  c.fill();
}

/**
 * Spring snow in perspective under a high sun: sun cups (shallow bowls of a
 * hand's width, lit on their far wall, sharp bright rims), fine corn grain
 * and sparkle; `slush` 0..1 greys it, smooths the cups and adds a wet sheen.
 * Clear above the surface line `top(x)`. W × H canvas at `ratio`.
 */
export function cornSnow(top: (x: number) => number, o: { cup: [number, number]; slush: number; seed: number; ratio?: number }): HTMLCanvasElement {
  const ratio = o.ratio ?? 2;
  const w = W * ratio;
  const h = H * ratio;
  const el = document.createElement('canvas');
  el.width = w;
  el.height = h;
  const c = el.getContext('2d')!;
  const img = c.createImageData(w, h);
  const hash = (i: number, j: number, k: number) => {
    let n = (i * 374761393 + j * 668265263 + k * 1274126177 + o.seed * 1442695041) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const minTop = Math.min(...Array.from({ length: 37 }, (_, i) => top((i * W) / 36)));
  const y0 = Math.max(0, Math.floor(minTop * ratio));
  const cellAt = (y: number) => {
    const d = clamp((y / ratio - minTop) / (H - minTop));
    return lerp(o.cup[0], o.cup[1], d ** 1.3) * ratio;
  };
  // Cups are wider across than deep in perspective: v advances slower.
  const V = new Float32Array(h + 1);
  for (let y = y0 + 1; y <= h; y++) V[y] = V[y - 1]! + 1 / (cellAt(y) * 0.45);
  const lit = [255, 251, 243];
  const sh = [lerp(178, 160, o.slush), lerp(190, 164, o.slush), lerp(214, 180, o.slush)];
  const cupDepth = lerp(1, 0.35, o.slush);
  for (let y = y0; y < h; y++) {
    const cs = cellAt(y);
    const v = V[y]!;
    const d = clamp((y / ratio - minTop) / (H - minTop));
    for (let x = 0; x < w; x++) {
      const sy = top(x / ratio) * ratio;
      if (y < sy) continue;
      const u = (x - w * 0.3) / cs;
      const iu = Math.floor(u);
      const iv = Math.floor(v);
      let f1 = 9;
      let f2 = 9;
      let dx1 = 0;
      let dy1 = 0;
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          const px = iu + i + hash(iu + i, iv + j, 1);
          const py = iv + j + hash(iu + i, iv + j, 2);
          const dx = u - px;
          const dy = v - py;
          const dd = dx * dx + dy * dy;
          if (dd < f1) {
            f2 = f1;
            f1 = dd;
            dx1 = dx;
            dy1 = dy;
          } else if (dd < f2) f2 = dd;
        }
      f1 = Math.sqrt(f1);
      f2 = Math.sqrt(f2);
      // Bowl: the far wall (above the centre on screen) faces the sun.
      const wall = -dy1 * 1.1 + dx1 * 0.25;
      const rim = 1 - smooth(0, 0.1, f2 - f1);
      let b = 0.8 + cupDepth * (0.3 * wall * smooth(0, 0.22, f2 - f1) + 0.06 * rim) * (0.3 + 0.7 * d);
      // Corn grain: per-pixel speckle, then rare sparkles.
      const g = hash(x, y, 3);
      b += (g - 0.5) * (0.1 + 0.06 * (1 - o.slush));
      const sparkle = g > 0.996 - 0.004 * (1 - o.slush) ? 0.35 : 0;
      b = clamp(b, 0, 1.15);
      const k = (y * w + x) * 4;
      const t = clamp(b);
      for (let ch = 0; ch < 3; ch++) img.data[k + ch] = Math.min(255, sh[ch]! + (lit[ch]! - sh[ch]!) * t + 255 * (sparkle + Math.max(0, b - 1)));
      img.data[k + 3] = Math.round(255 * clamp((y - sy) / 2));
    }
  }
  c.putImageData(img, 0, 0);
  return el;
}

/** A soft streak sprite (white), long across: drawn stretched for spindrift. */
let streakEl: HTMLCanvasElement | null = null;
export function streak(): HTMLCanvasElement {
  if (!streakEl) {
    const [el, c] = canvas(64, 16, 1);
    c.save();
    c.translate(32, 8);
    c.scale(1, 0.25);
    c.fillStyle = radial(c, 0, 0, 32, [
      [0, 'rgba(255,255,255,1)'],
      [0.4, 'rgba(255,255,255,0.5)'],
      [1, 'rgba(255,255,255,0)'],
    ]);
    c.fillRect(-32, -32, 64, 64);
    c.restore();
    streakEl = el;
  }
  return streakEl;
}

/** A distant fir: jagged drooping tiers, snow on their tops. */
export function fir(c: C, x: number, y: number, h: number, tone: number, snow: number) {
  for (let k = 0; k < 6; k++) {
    const ty = y - h + h * (0.06 + k * 0.165);
    const tw = h * 0.27 * (0.22 + k * 0.16);
    c.fillStyle = mix('#0a1c14', '#183528', tone);
    poly(c, [
      [x, ty - h * 0.1],
      [x + tw, ty + h * 0.12],
      [x + tw * 0.4, ty + h * 0.09],
      [x - tw * 0.45, ty + h * 0.11],
      [x - tw, ty + h * 0.13],
    ]);
    c.fill();
    if (snow > 0.05) {
      c.fillStyle = `rgba(238,244,253,${0.4 + 0.5 * snow})`;
      poly(c, [
        [x, ty - h * 0.09],
        [x + tw * (0.5 + 0.3 * snow), ty + h * 0.06],
        [x + tw * 0.15, ty + h * 0.03],
        [x - tw * (0.4 + 0.3 * snow), ty + h * 0.07],
      ]);
      c.fill();
    }
  }
  c.fillStyle = '#0a1c14';
  c.fillRect(x - 0.6, y - h * 0.08, 1.2, h * 0.1);
}
