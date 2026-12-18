import { describe, expect, it } from 'vitest';
import { STAKE, stakeDepth, stakeSurface, surfaceAt } from './tileSoloStake';

describe('snow stake', () => {
  const W = 358;
  const H = 172;
  const pole = W - STAKE.right;
  const top = H - STAKE.length;

  it('leaves the stake whole without snow and its tip alone at the top band', () => {
    expect(stakeDepth(0)).toBe(0);
    expect(stakeDepth(1)).toBe(STAKE.deepest);
    expect(stakeDepth(2)).toBe(STAKE.deepest);
    // No snow: a thin line along the bottom.
    const bare = stakeSurface(W, H, 0);
    for (const [, y] of bare) expect(y).toBeCloseTo(H - 1.5);
    // Deepest, at the base and in the summit's wind: the tip still shows.
    for (const wind of [1, 1.6]) {
      const deep = stakeSurface(W, H, stakeDepth(1), wind);
      const atPole = surfaceAt(deep, pole);
      expect(atPole).toBeGreaterThanOrEqual(top + STAKE.tip);
      expect(atPole).toBeLessThan(top + 40);
      for (const [, y] of deep) expect(y).toBeGreaterThanOrEqual(top + STAKE.tip);
    }
  });

  it('sinks the stake deeper and deeper as the snow grows', () => {
    const heights = [0, 0.25, 0.5, 0.75, 1].map((d) => surfaceAt(stakeSurface(W, H, stakeDepth(d)), pole));
    heights.slice(1).forEach((y, i) => expect(y).toBeLessThan(heights[i]!));
  });

  it('keeps the snow lower on the left, under the text', () => {
    const deep = stakeSurface(W, H, stakeDepth(1));
    expect(surfaceAt(deep, 10)).toBeGreaterThan(surfaceAt(deep, pole - 40) + 30);
  });

  it('draws the same snow at every frame', () => {
    expect(stakeSurface(W, H, 60)).toEqual(stakeSurface(W, H, 60));
  });

  it('reads a surface between its points', () => {
    const line: [number, number][] = [
      [0, 10],
      [10, 20],
      [20, 0],
    ];
    expect(surfaceAt(line, 5)).toBe(15);
    expect(surfaceAt(line, 15)).toBe(10);
    expect(surfaceAt(line, 20)).toBe(0);
  });
});
