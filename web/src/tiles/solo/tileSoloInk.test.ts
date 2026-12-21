import { describe, expect, it } from 'vitest';
import { INK_CONTRAST, backdropOf, contrast, inkScore, luminance, pickInk } from './tileSoloInk';

const inks = { light: 1, dark: luminance([11, 21, 48]) };
const pixels = (...colours: number[][]) => colours.flatMap((c) => (c.length === 4 ? c : [...c, 255]));

describe('ink over a painted scene', () => {
  it('measures luminance and contrast like WCAG', () => {
    expect(luminance([255, 255, 255])).toBeCloseTo(1);
    expect(luminance([0, 0, 0])).toBe(0);
    expect(contrast(1, 0)).toBeCloseTo(21);
    expect(contrast(0.2, 0.2)).toBe(1);
  });

  it('reads the pixels over the card, transparent ones showing the card', () => {
    const card = [11, 21, 48];
    const clear = backdropOf(pixels([0, 0, 0, 0], [0, 0, 0, 0]), card)!;
    expect(clear.mean).toBeCloseTo(luminance(card));
    const half = backdropOf(pixels([255, 255, 255, 128]), [0, 0, 0])!;
    expect(half.mean).toBeCloseTo(luminance([128, 128, 128]), 2);
    expect(backdropOf([], card)).toBeNull();
    // Tails: the darkest and brightest tenths of a mixed backdrop.
    const mixed = backdropOf(pixels(...Array.from({ length: 10 }, (_, i) => [i * 28, i * 28, i * 28])), card)!;
    expect(mixed.low).toBeLessThan(mixed.mean);
    expect(mixed.high).toBeGreaterThan(mixed.mean);
  });

  it('keeps white text over a dark sky', () => {
    const sky = { mean: 0.03, low: 0.01, high: 0.06 };
    expect(pickInk(sky, 'light', inks)).toEqual({ ink: 'light', strong: false });
    expect(inkScore(inks.light, sky)).toBeGreaterThan(INK_CONTRAST);
  });

  it('turns the text navy over bright snow (spring snow in full sun)', () => {
    const snow = { mean: 0.61, low: 0.45, high: 0.8 };
    expect(pickInk(snow, 'light', inks)).toEqual({ ink: 'dark', strong: false });
    // In light mode the navy text is already the tile's own.
    expect(pickInk(snow, 'dark', inks).ink).toBe('dark');
  });

  it('keeps white over a blue sky, and on a mixed backdrop unless navy is clearly better', () => {
    expect(pickInk({ mean: 0.17, low: 0.12, high: 0.3 }, 'light', inks)).toEqual({ ink: 'light', strong: false });
    // Dark rocks and bright snow under one line: neither reads well, white stays with a strong halo.
    expect(pickInk({ mean: 0.2, low: 0.05, high: 0.45 }, 'light', inks)).toEqual({ ink: 'light', strong: true });
  });
});
