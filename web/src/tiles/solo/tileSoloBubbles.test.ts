import { describe, expect, it } from 'vitest';
import { BUBBLES, type Bubble, BubbleScene, bubbleAt, bubbleColours } from './tileSoloBubbles';
import { seeded } from './tileSoloScene';

const bubble = (rise: number): Bubble => ({ x: 200, rise, radius: 2, speed: 1, freq: 1, phase: 0, spark: 0 });

describe('champagne bubbles', () => {
  it('rise from under the bottom edge to above the top, growing on the way', () => {
    const start = bubbleAt(bubble(0), 172, 0, 1);
    const end = bubbleAt(bubble(1), 172, 0, 1);
    expect(start.y - start.r).toBeGreaterThanOrEqual(172);
    expect(end.y + end.r).toBeLessThanOrEqual(0);
    expect(end.r).toBeGreaterThan(start.r);
  });

  it('wobble a little more near the top', () => {
    const low = bubbleAt(bubble(0), 172, Math.PI / 2, 1);
    const high = bubbleAt(bubble(1), 172, Math.PI / 2, 1);
    expect(Math.abs(high.x - 200)).toBeGreaterThan(Math.abs(low.x - 200));
  });

  it('read their colours from the tokens', () => {
    expect(bubbleColours((name) => `--solo-${name}`)).toEqual({
      bubble: '--solo-bubble',
      glow: '--solo-bubble-glow',
      spark: '--solo-bubble-spark',
      shine: '--solo-bubble-shine',
    });
  });

  it('keep every bubble on the right of the text and in the tile while rising', () => {
    const scene = new BubbleScene();
    const random = seeded(7);
    scene.populate(random, 358);
    for (let i = 0; i < 400; i++) scene.step(1 / 60, 172, 56, random);
    const bubbles = (scene as unknown as { bubbles: Bubble[] }).bubbles;
    expect(bubbles).toHaveLength(BUBBLES.max);
    for (const b of bubbles) {
      expect(b.x).toBeGreaterThanOrEqual(BUBBLES.left * 358 - 0.5);
      expect(b.x).toBeLessThanOrEqual(358);
      expect(b.rise).toBeGreaterThanOrEqual(0);
      expect(b.rise).toBeLessThanOrEqual(1);
    }
  });
});
