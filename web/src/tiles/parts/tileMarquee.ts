/**
 * Timing of a long name scrolling in its box (`TileMarquee.svelte`,
 * TILES.md §9 "Long names"). A name that fits stays still; one that does
 * not waits, then slides left with a slow start, a faster middle and a slow
 * end, until its copy that follows takes its place, and starts again: a
 * continuous loop. Pure, tested in `tileMarquee.test.ts`.
 */

/** Share of a cycle spent still before the name moves (the keyframes' 35 %). */
export const MARQUEE_HOLD = 0.35;

/** Space between the name and its copy, in em of the name's font. */
export const MARQUEE_GAP_EM = 2.5;

/** Average speed of the slide, in px per second (about twice that at its peak). */
export const MARQUEE_SPEED = 60;

/** Shortest and longest slide, in ms. */
export const MARQUEE_MOVE_MIN = 2000;
export const MARQUEE_MOVE_MAX = 8000;

/** Width over the box that still counts as fitting (sub-pixel rounding). */
const TOLERANCE = 1;

/** True when a name of `textWidth` px does not fit a box of `boxWidth` px. */
export function overflows(textWidth: number, boxWidth: number): boolean {
  if (!(boxWidth > 0) || !Number.isFinite(textWidth)) return false;
  return textWidth > boxWidth + TOLERANCE;
}

/**
 * Length of one cycle in ms, for a slide of `distance` px (the name's width
 * plus the gap): the slide at `MARQUEE_SPEED`, bounded, then the pause.
 */
export function marqueeDuration(distance: number): number {
  const move = Math.min(
    MARQUEE_MOVE_MAX,
    Math.max(MARQUEE_MOVE_MIN, (Math.max(0, distance) / MARQUEE_SPEED) * 1000),
  );
  return Math.round(move / (1 - MARQUEE_HOLD));
}
