/**
 * The ink of the text over a painted solo tile (TILES.md §9 "Text over a
 * painted scene"): a scene paints its own light, bright snow under a dark
 * sky, so one colour of text cannot read everywhere. Once a scene is
 * settled, `inkTile` measures the pixels under each text and control of
 * the tile (title, value, sentence, dots, arrows, share button) and gives
 * each the light or the dark ink (`data-ink`), the one that stands out most,
 * with its halo; a strong halo (`data-halo`) when even that one is short
 * of 4.5:1. Pure helpers, tested; no import from tileSoloScene.ts.
 */
import { rgbaOf } from './tileSoloColour';

/** The light ink (white text, dark halo) or the dark one (navy text, light halo). */
export type Ink = 'light' | 'dark';

/** Relative luminance (WCAG, 0..1) of the pixels under a text: mean and both tails. */
export interface Backdrop {
  mean: number;
  /** The darkest tenth starts here. */
  low: number;
  /** The brightest tenth starts here. */
  high: number;
}

/** Contrast a text needs against its background (WCAG AA, normal text). */
export const INK_CONTRAST = 4.5;

const channel = (v: number) => {
  const c = v / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
};

/** Relative luminance of an sRGB colour (0..255 channels). */
export function luminance([r, g, b]: readonly number[]): number {
  return 0.2126 * channel(r ?? 0) + 0.7152 * channel(g ?? 0) + 0.0722 * channel(b ?? 0);
}

/** Contrast ratio of two relative luminances (1..21). */
export function contrast(a: number, b: number): number {
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

/**
 * The backdrop of RGBA pixels drawn over a card of colour `card` (its
 * transparent pixels show the card); null without a pixel.
 */
export function backdropOf(data: ArrayLike<number>, card: readonly number[]): Backdrop | null {
  const values: number[] = [];
  for (let i = 0; i + 3 < data.length; i += 4) {
    const a = (data[i + 3] ?? 0) / 255;
    const mixed = [0, 1, 2].map((j) => (data[i + j] ?? 0) * a + (card[j] ?? 0) * (1 - a));
    values.push(luminance(mixed));
  }
  if (values.length === 0) return null;
  values.sort((x, y) => x - y);
  const at = (f: number) => values[Math.floor(f * (values.length - 1))] ?? 0;
  return { mean: values.reduce((s, v) => s + v, 0) / values.length, low: at(0.1), high: at(0.9) };
}

/**
 * How well an ink of luminance `ink` reads on a backdrop: its contrast with
 * the mean, or with the tail on its side (the bright tenth for a light ink)
 * when that is worse, the halo helping there (×1.6).
 */
export function inkScore(ink: number, backdrop: Backdrop): number {
  const tail = contrast(ink, ink > 0.5 ? backdrop.high : backdrop.low);
  return Math.min(contrast(ink, backdrop.mean), tail * 1.6);
}

/** How much better the other ink must read to replace the tile's own one (mixed backdrops). */
export const INK_SWITCH = 1.3;

/**
 * The ink of a text on `backdrop`: the tile's own ink (`current`) while it
 * reads (`INK_CONTRAST`) or while the other one is not clearly better
 * (`INK_SWITCH`: a white title over a blue sky and a small cloud stays
 * white); `strong` when the chosen one falls short (a stronger halo then).
 */
export function pickInk(
  backdrop: Backdrop,
  current: Ink,
  inks: Record<Ink, number>,
): { ink: Ink; strong: boolean } {
  const scores = { light: inkScore(inks.light, backdrop), dark: inkScore(inks.dark, backdrop) };
  const other: Ink = current === 'light' ? 'dark' : 'light';
  const own = scores[current];
  const ink = own >= INK_CONTRAST || scores[other] < own * INK_SWITCH ? current : other;
  return { ink, strong: scores[ink] < INK_CONTRAST };
}

/**
 * The parts of a solo tile that get an ink: one of each inside the panel
 * shown (measured there, given to the same part of every panel), the others
 * measured one by one.
 */
export const TILE_INK_PARTS: InkParts = {
  panel: ['.value', '.level', '.rated', '.verdict', '.foot'],
  tile: ['.title', '.edge', '.share'],
};

/** The parts of a tile that get an ink: inside the panel shown, then over the whole tile. */
export interface InkParts {
  panel: string[];
  tile: string[];
}

/** Measures what a part sits on: the backdrop of its box, or null when it cannot be read. */
export type Measure = (el: Element) => Backdrop | null;

/**
 * Gives every text and control of `root` its ink (`data-ink`, `data-halo`)
 * from what the scene paints under it; `shown` is the panel on screen. The
 * inks are the two `--solo-ink-*` tokens, the tile's own ink its `color`.
 */
export function inkTile(
  root: HTMLElement,
  shown: Element | null,
  measure: Measure,
  parts: InkParts = TILE_INK_PARTS,
): void {
  const style = getComputedStyle(root);
  const lum = (name: string, fallback: string) => {
    const [r, g, b] = rgbaOf(style.getPropertyValue(name).trim() || fallback);
    return luminance([r, g, b]);
  };
  const inks = { light: lum('--solo-ink-light', '#ffffff'), dark: lum('--solo-ink-dark', '#0b1530') };
  const current: Ink = luminance(rgbaOf(style.color).slice(0, 3)) > 0.5 ? 'light' : 'dark';
  const set = (els: Iterable<Element>, backdrop: Backdrop | null) => {
    for (const el of els) {
      if (!(el instanceof HTMLElement)) continue;
      if (!backdrop) {
        delete el.dataset.ink;
        delete el.dataset.halo;
        continue;
      }
      const { ink, strong } = pickInk(backdrop, current, inks);
      el.dataset.ink = ink;
      if (strong) el.dataset.halo = 'strong';
      else delete el.dataset.halo;
    }
  };
  for (const part of parts.panel) {
    const sample = shown?.querySelector(part);
    set(root.querySelectorAll(part), sample ? measure(sample) : null);
  }
  for (const part of parts.tile) for (const el of root.querySelectorAll(part)) set([el], measure(el));
}

/** Removes the inks `inkTile` gave (a tile no longer painted). */
export function clearInks(root: HTMLElement): void {
  for (const el of root.querySelectorAll<HTMLElement>('[data-ink]')) {
    delete el.dataset.ink;
    delete el.dataset.halo;
  }
}
