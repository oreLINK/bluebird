/**
 * Compact chrome (pure, unit-tested): while the page scrolls down, the
 * header's logo shrinks into its glass island and the bottom bar shrinks to
 * its current tab; both grow back as soon as the page scrolls up. One state
 * for both, kept by App.svelte.
 */

export interface ScrollState {
  /** The header and the bottom bar are shrunk. */
  collapsed: boolean;
  /**
   * Scroll position the next move is measured from: the lowest point reached
   * while open, the highest while folded, so small back-and-forth moves do
   * nothing.
   */
  anchor: number;
}

export interface ScrollOptions {
  /** Above this scroll position (px) nothing is shrunk. */
  minY: number;
  /** Distance (px) to scroll in one direction before shrinking or growing back. */
  threshold: number;
}

export const SCROLL_OPTIONS: ScrollOptions = { minY: 96, threshold: 12 };

/** Next state after the page scrolled to `y`. */
export function nextScrollState(
  state: ScrollState,
  y: number,
  options: ScrollOptions = SCROLL_OPTIONS,
): ScrollState {
  if (y <= options.minY) return { collapsed: false, anchor: y };
  const delta = y - state.anchor;
  if (!state.collapsed && delta > options.threshold) return { collapsed: true, anchor: y };
  if (state.collapsed && delta < -options.threshold) return { collapsed: false, anchor: y };
  // Follow the current direction: open → lowest point, folded → highest point.
  if (state.collapsed ? y > state.anchor : y < state.anchor) return { ...state, anchor: y };
  return state;
}
