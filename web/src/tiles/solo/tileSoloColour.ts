/**
 * Colours of the solo tile effects (tiles/tileSoloScene.ts, tiles/tileSoloStake.ts),
 * read from CSS tokens: parse, fade, mix.
 */

/**
 * `[r, g, b, a]` of an `rgb()` / `rgba()` colour or a `#rgb`, `#rgba`,
 * `#rrggbb` or `#rrggbbaa` one: the production build minifies the tokens'
 * `rgba(…)` into 8-digit hex (`#46628ae6`), which `getComputedStyle` returns
 * as written.
 */
export function rgbaOf(colour: string): [number, number, number, number] {
  const fn = colour.match(/rgba?\(([^)]+)\)/);
  if (fn?.[1]) {
    const [r = 255, g = 255, b = 255, a = 1] = fn[1].split(/[\s,/]+/).filter(Boolean).map(Number);
    return [r, g, b, a];
  }
  const hex = colour.trim().match(/^#([0-9a-f]{3,8})$/i)?.[1];
  if (hex && [3, 4, 6, 8].includes(hex.length)) {
    const digits = hex.length <= 4 ? [...hex].map((d) => d + d) : (hex.match(/../g) ?? []);
    const [r = 255, g = 255, b = 255, a = 255] = digits.map((d) => parseInt(d, 16));
    return [r, g, b, +(a / 255).toFixed(3)];
  }
  return [255, 255, 255, 1];
}

/** The colour at `factor` of its own opacity. */
export function fade(colour: string, factor: number): string {
  const [r, g, b, a] = rgbaOf(colour);
  return `rgba(${r}, ${g}, ${b}, ${+(a * factor).toFixed(3)})`;
}

/** The colour `t` of the way from `a` to `b` (0 = a, 1 = b). */
export function mix(a: string, b: string, t: number): string {
  const x = rgbaOf(a);
  const y = rgbaOf(b);
  const k = Math.max(0, Math.min(1, t));
  const at = (i: number) => x[i]! + (y[i]! - x[i]!) * k;
  return `rgba(${Math.round(at(0))}, ${Math.round(at(1))}, ${Math.round(at(2))}, ${+at(3).toFixed(3)})`;
}
