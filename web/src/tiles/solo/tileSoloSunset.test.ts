import { describe, expect, it } from 'vitest';
import { CLOUDS, DUSK, DuskScene, cloudTexture, duskColours, duskLandscape, ridgeLine, sunHeight } from './tileSoloSunset';

describe('sunset landscape', () => {
  it('is the same at every load', () => {
    expect(duskLandscape()).toEqual(duskLandscape());
    expect(ridgeLine([[0, 10], [100, 20]], 8, 3, 5)).toEqual(ridgeLine([[0, 10], [100, 20]], 8, 3, 5));
  });

  it('keeps the control points of a ridge and halves its segments at each pass', () => {
    const line = ridgeLine([[0, 50], [100, 40], [200, 60]], 10, 3, 1);
    expect(line).toHaveLength(2 * 2 ** 3 + 1);
    expect(line[0]).toEqual([0, 50]);
    expect(line[8]).toEqual([100, 40]);
    expect(line[16]).toEqual([200, 60]);
  });

  it('spans the tile, ranges stacked back to front', () => {
    const { far, main, mid, near } = duskLandscape();
    const mean = (line: readonly (readonly [number, number])[]) => line.reduce((s, [, y]) => s + y, 0) / line.length;
    for (const line of [far, main, mid, near]) {
      expect(line[0]![0]).toBeLessThanOrEqual(0);
      expect(line.at(-1)![0]).toBeGreaterThanOrEqual(DUSK.width);
      for (const [, y] of line) expect(y).toBeGreaterThan(40);
    }
    expect(mean(far)).toBeLessThan(mean(mid));
    expect(mean(mid)).toBeLessThan(mean(near));
    // The main range towers over the far one on the left, and leaves the col open for the sun.
    expect(Math.min(...main.slice(0, 120).map(([, y]) => y))).toBeLessThan(80);
    const col = main.filter(([x]) => Math.abs(x - DUSK.sunX) < 6).map(([, y]) => y);
    expect(Math.min(...col)).toBeGreaterThan(sunHeight(1));
  });

  it('lights the face right of each peak (turned to the setting sun), shades the left one', () => {
    const { facets } = duskLandscape();
    expect(facets.length % 2).toBe(0);
    for (let i = 0; i < facets.length; i += 2) {
      const shade = facets[i]!;
      const lit = facets[i + 1]!;
      expect(shade.lit).toBe(false);
      expect(lit.lit).toBe(true);
      expect(lit.light).toBeGreaterThan(0);
      expect(lit.light).toBeLessThanOrEqual(1);
      const centre = (f: typeof lit) => f.points.reduce((s, [x]) => s + x, 0) / f.points.length;
      expect(centre(lit)).toBeGreaterThan(centre(shade));
    }
  });

  it('lowers the sun onto the far crest as the light turns to fire', () => {
    expect(sunHeight(0)).toBeLessThan(sunHeight(0.5));
    expect(sunHeight(0.5)).toBeLessThan(sunHeight(1));
    expect(sunHeight(2)).toBe(sunHeight(1));
  });
});

describe('cloud textures', () => {
  const cover = (kind: keyof typeof CLOUDS) => {
    const alpha = cloudTexture(kind, 180, 60);
    return alpha.reduce((s, a) => s + a, 0) / (alpha.length * 255);
  };

  it('covers most of the sky with the deck, less with broken clouds and cirrus', () => {
    expect(cover('overcast')).toBeGreaterThan(cover('broken'));
    expect(cover('broken')).toBeGreaterThan(0.03);
    expect(cover('cirrus')).toBeGreaterThan(0.01);
    expect(cover('overcast')).toBeGreaterThan(0.3);
  });

  it('fades out at the top and the bottom of its band', () => {
    const w = 120;
    const alpha = cloudTexture('overcast', w, 40);
    const row = (y: number) => alpha.slice(y * w, (y + 1) * w).reduce((s, a) => s + a, 0);
    expect(row(0)).toBe(0);
    expect(row(20)).toBeGreaterThan(row(1));
  });

  it('scrolls without a seam: its left and right edges meet', () => {
    const w = 200;
    const h = 50;
    const alpha = cloudTexture('broken', w, h);
    let jump = 0;
    let step = 0;
    for (let y = 0; y < h; y++) {
      jump += Math.abs(alpha[y * w]! - alpha[y * w + w - 1]!);
      step += Math.abs(alpha[y * w + 100]! - alpha[y * w + 101]!);
    }
    expect(jump).toBeLessThan(step * 3 + 200);
  });
});

describe('sunset colours', () => {
  it('reads every --solo-dusk-* token', () => {
    const names: string[] = [];
    const colours = duskColours((name) => {
      names.push(name);
      return '#123456';
    });
    expect(names.every((n) => n.startsWith('dusk-'))).toBe(true);
    expect(colours.sky).toHaveLength(5);
    expect(colours.veil).toBe('#123456');
  });

  it('draws nothing without a canvas document (tests, server)', () => {
    expect(() => new DuskScene()).not.toThrow();
  });
});
