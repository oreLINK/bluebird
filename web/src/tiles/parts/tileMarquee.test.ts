import { describe, expect, it } from 'vitest';
import {
  MARQUEE_HOLD,
  MARQUEE_MOVE_MAX,
  MARQUEE_MOVE_MIN,
  MARQUEE_SPEED,
  marqueeDuration,
  overflows,
} from './tileMarquee';

describe('overflows', () => {
  it('is true only past the box and its rounding margin', () => {
    expect(overflows(182, 162)).toBe(true);
    expect(overflows(162.6, 162)).toBe(false);
    expect(overflows(120, 162)).toBe(false);
  });

  it('is false for a box not laid out yet', () => {
    expect(overflows(182, 0)).toBe(false);
    expect(overflows(Number.NaN, 162)).toBe(false);
  });
});

describe('marqueeDuration', () => {
  it('slides at the average speed, then adds the pause', () => {
    const distance = 240;
    const move = (distance / MARQUEE_SPEED) * 1000;
    expect(marqueeDuration(distance)).toBe(Math.round(move / (1 - MARQUEE_HOLD)));
  });

  it('keeps the slide between its bounds', () => {
    expect(marqueeDuration(10)).toBe(Math.round(MARQUEE_MOVE_MIN / (1 - MARQUEE_HOLD)));
    expect(marqueeDuration(5000)).toBe(Math.round(MARQUEE_MOVE_MAX / (1 - MARQUEE_HOLD)));
    expect(marqueeDuration(-4)).toBe(marqueeDuration(0));
  });

  it('grows with the distance', () => {
    expect(marqueeDuration(300)).toBeGreaterThan(marqueeDuration(200));
  });
});
