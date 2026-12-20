/**
 * The champagne bubbles of the `bubbles` solo effect (the Millésime, TILES.md
 * §2): bubbles rising from the bottom of the tile, on its right side (behind
 * the value and the sentence they only show faintly), in the colour of the
 * cru (`--solo-bubble-*`, set per `data-band` in styles/base.css). A few slow,
 * flat bubbles for a piquette; a golden, sparkling stream for a grand cru.
 * Part of them rise in fine strings from three nucleation points, as in a
 * glass; each one grows and speeds up a little on its way up.
 *
 * Pure geometry (`bubbleAt`, tested) and a painter (`BubbleScene`) called by
 * `SoloCanvas` (tiles/tileSoloScene.ts). No canvas `filter` (Safari).
 */
import { fade } from './tileSoloColour';

/** Colours of the bubbles: their outline, the glow at the bottom, the sparkles, the highlight. */
export interface BubbleColours {
  bubble: string;
  glow: string;
  spark: string;
  shine: string;
}

const WHITE = '#fff';
export const DEFAULT_BUBBLE_COLOURS: BubbleColours = { bubble: WHITE, glow: WHITE, spark: WHITE, shine: WHITE };

/** Reads the bubble colours of a tile through `token(name)` (the value of `--solo-<name>`). */
export function bubbleColours(token: (name: string) => string): BubbleColours {
  return {
    bubble: token('bubble'),
    glow: token('bubble-glow'),
    spark: token('bubble-spark'),
    shine: token('bubble-shine'),
  };
}

/**
 * Where the bubbles rise: from `left` (a fraction of the width) to the right
 * edge, the three strings at `strings`; the most bubbles drawn, and the share
 * of them rising in strings.
 */
export const BUBBLES = { left: 0.3, strings: [0.62, 0.78, 0.92], max: 100, stringShare: 0.4 } as const;

export interface Bubble {
  /** Column (px) and height travelled (0 at the bottom .. 1 at the top). */
  x: number;
  rise: number;
  /** Radius at the bottom (px), speed factor, wobble frequency and phase. */
  radius: number;
  speed: number;
  freq: number;
  phase: number;
  /** Above 0.86: this bubble sparkles at the top bands. */
  spark: number;
}

/**
 * A bubble's centre and radius at `time`, in a tile of `height` px: it
 * wobbles sideways, grows by a third and speeds up on its way up (the
 * speed-up is in `step`), from just under the bottom edge to just above the top.
 */
export function bubbleAt(b: Bubble, height: number, time: number, size: number): { x: number; y: number; r: number } {
  const r = b.radius * size * (0.85 + 0.35 * b.rise);
  const y = height + r - b.rise * (height + 2 * r);
  const x = b.x + Math.sin(time * b.freq + b.phase) * (1 + 2 * b.rise);
  return { x, y, r };
}

export class BubbleScene {
  private bubbles: Bubble[] = [];
  private width = 0;

  /** Spreads the bubbles over a tile `width` px wide, with the generator `random`. */
  populate(random: () => number, width: number): void {
    this.width = width;
    this.bubbles = Array.from({ length: BUBBLES.max }, (_, i) => {
      const inString = i % Math.round(1 / BUBBLES.stringShare) === 0;
      const column = inString
        ? BUBBLES.strings[i % BUBBLES.strings.length]! * width
        : (BUBBLES.left + random() * (1 - BUBBLES.left)) * width;
      return {
        x: column,
        rise: random(),
        radius: inString ? 0.9 + random() * 0.8 : 1 + random() * 2.4,
        speed: 0.6 + random() * 0.8,
        freq: 1 + random() * 2,
        phase: random() * Math.PI * 2,
        spark: random(),
      };
    });
  }

  /** Raises the bubbles by `dt` seconds at `rise` px/s in a tile `height` px tall. */
  step(dt: number, height: number, rise: number, random: () => number): void {
    for (const b of this.bubbles) {
      b.rise += ((rise * b.speed * (0.7 + 0.6 * b.rise)) / Math.max(1, height)) * dt;
      if (b.rise > 1) {
        b.rise -= 1;
        if (!BUBBLES.strings.some((s) => Math.abs(b.x - s * this.width) < 0.5))
          b.x = (BUBBLES.left + random() * (1 - BUBBLES.left)) * this.width;
      }
    }
  }

  /**
   * Draws `count` bubbles (fractional while easing: the last one fades),
   * their glow (`fizz`, 0..1, also their size and fill) and their sparkles
   * (`twinkle`, 0..1), at `alpha`.
   */
  draw(
    c: CanvasRenderingContext2D,
    width: number,
    height: number,
    time: number,
    count: number,
    fizz: number,
    twinkle: number,
    colours: BubbleColours,
    alpha: number,
  ): void {
    if (this.width !== width) this.width = width;
    const glow = c.createRadialGradient(width * 0.8, height, 0, width * 0.8, height, height * 1.1);
    glow.addColorStop(0, fade(colours.glow, alpha * (0.35 + 0.65 * fizz)));
    glow.addColorStop(1, fade(colours.glow, 0));
    c.fillStyle = glow;
    c.fillRect(0, 0, width, height);
    const size = 0.75 + 0.35 * fizz;
    const n = Math.min(this.bubbles.length, Math.ceil(count));
    for (let i = 0; i < n; i++) {
      const b = this.bubbles[i]!;
      const a = alpha * Math.min(1, count - i);
      const { x, y, r } = bubbleAt(b, height, time, size);
      c.beginPath();
      c.arc(x, y, r, 0, Math.PI * 2);
      c.fillStyle = fade(colours.bubble, a * (0.08 + 0.14 * fizz));
      c.fill();
      c.lineWidth = 0.8;
      c.strokeStyle = fade(colours.bubble, a * (0.55 + 0.35 * b.spark));
      c.stroke();
      c.beginPath();
      c.arc(x - r * 0.35, y - r * 0.35, r * 0.28, 0, Math.PI * 2);
      c.fillStyle = fade(colours.shine, a * (0.5 + 0.4 * fizz));
      c.fill();
      if (twinkle > 0.01 && b.spark > 0.86) {
        const k = a * twinkle * Math.max(0, Math.sin(time * 3 + b.phase * 3));
        if (k > 0.02) star(c, x, y, r * 2.4, fade(colours.spark, k));
      }
    }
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
