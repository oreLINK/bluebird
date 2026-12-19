/*
 * The sideways track of a tile's panels (its periods), shared by the solo
 * tiles (TileSolo.svelte), the ranking tiles (ranking/Tile*.svelte) and the
 * headers of their expanded views (TileSoloExpanded.svelte,
 * TileRankingExpanded.svelte): the panel shown, whether there is one on each
 * side, the slot arrows, and the day jumps of a split track (a day with
 * several panels, `splitsDays`): the top half of its box jumps days
 * (`dayStep`), the bottom half scrolls through every panel (CSS scroll
 * snap). The arrows and the day layer are drawn by TileArrows.svelte.
 */
import { prefersReducedMotion } from 'svelte/motion';
import { type DayPanel, dayStep, splitsDays } from '../../lib/stationPage';

export class TileTrack {
  /** The scrolling element (one panel per width). */
  el = $state<HTMLElement>();
  /** Panel shown. */
  index = $state(0);
  canPrev = $state(false);
  canNext = $state(false);

  readonly #panels: () => readonly DayPanel[];
  #swipe: { id: number; x: number; y: number } | null = null;
  #swiped = false;

  constructor(panels: () => readonly DayPanel[]) {
    this.#panels = panels;
  }

  get panels(): readonly DayPanel[] {
    return this.#panels();
  }

  /** Day jumps in the top half: only when a day has several panels. */
  get split(): boolean {
    return splitsDays(this.panels);
  }

  get prevDay(): number | null {
    return this.split ? dayStep(this.panels, this.index, -1) : null;
  }

  get nextDay(): number | null {
    return this.split ? dayStep(this.panels, this.index, 1) : null;
  }

  measure = () => {
    const el = this.el;
    if (!el) return;
    const width = el.clientWidth || 1;
    this.index = Math.max(0, Math.min(this.panels.length - 1, Math.round(el.scrollLeft / width)));
    this.canPrev = el.scrollLeft > 4;
    this.canNext = el.scrollLeft + width < el.scrollWidth - 4;
  };

  /** Measures now and on every resize; call in an `$effect` (returns the cleanup). */
  observe(): (() => void) | undefined {
    void this.panels.length;
    this.measure();
    const el = this.el;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(this.measure);
    observer.observe(el);
    return () => observer.disconnect();
  }

  /** Shows panel `i` at once (the expanded tile opens on the panel tapped). */
  show(i: number) {
    const el = this.el;
    if (!el) return;
    el.scrollTo({ left: i * (el.clientWidth || 0), behavior: 'instant' });
    this.measure();
  }

  /** One panel to a side (the single arrows). */
  step(direction: -1 | 1) {
    this.el?.scrollBy({
      left: direction * (this.el.clientWidth || 0),
      behavior: prefersReducedMotion.current ? 'auto' : 'smooth',
    });
  }

  /*
   * A day jump never shows the time slots it skips: the track moves at once
   * to the day's panel, which then slides in from the side it comes from
   * (and fades in), as if the days were next to each other. Instant with
   * reduced motion.
   */
  jumpDay(i: number | null) {
    const el = this.el;
    if (i === null || !el) return;
    const from = this.index;
    this.show(i);
    const landed = el.children[i];
    if (prefersReducedMotion.current || !(landed instanceof HTMLElement) || typeof landed.animate !== 'function') return;
    // Its content moves, not the panel: scroll snap would follow a moving
    // snap target and show the neighbouring time slot.
    const side = i > from ? 1 : -1;
    for (const part of landed.children) {
      part.animate(
        [
          { transform: `translateX(${side * 56}px)`, opacity: 0 },
          { transform: 'none', opacity: 1 },
        ],
        { duration: 320, easing: 'cubic-bezier(0.2, 0.7, 0.2, 1)' },
      );
    }
  }

  /*
   * The top half of a split track jumps days: a layer over it takes the
   * pointer (`touch-action: pan-y`: vertical moves still scroll the page,
   * sideways ones are its own). A swipe is mostly sideways and long enough;
   * a tap calls `ontap` (the tile opens its expanded view). A pointer layer
   * only: keyboards and screen readers use the double arrows, real buttons,
   * so the layer has no role. Returns the cleanup.
   */
  daySwipe(layer: HTMLElement, ontap?: () => void): () => void {
    const start = (e: PointerEvent) => {
      this.#swiped = false;
      this.#swipe = this.split && e.isPrimary ? { id: e.pointerId, x: e.clientX, y: e.clientY } : null;
    };
    const end = (e: PointerEvent) => {
      const s = this.#swipe;
      this.#swipe = null;
      if (!s || s.id !== e.pointerId) return;
      const dx = e.clientX - s.x;
      const dy = e.clientY - s.y;
      // Any real move is not a tap, even one too short to jump.
      this.#swiped = Math.hypot(dx, dy) > 10;
      if (Math.abs(dx) < 32 || Math.abs(dx) < 1.5 * Math.abs(dy)) return;
      this.jumpDay(dx < 0 ? this.nextDay : this.prevDay);
    };
    const cancel = () => (this.#swipe = null);
    const tap = () => {
      if (!this.#swiped) ontap?.();
      this.#swiped = false;
    };
    layer.addEventListener('pointerdown', start);
    layer.addEventListener('pointerup', end);
    layer.addEventListener('pointercancel', cancel);
    layer.addEventListener('click', tap);
    return () => {
      layer.removeEventListener('pointerdown', start);
      layer.removeEventListener('pointerup', end);
      layer.removeEventListener('pointercancel', cancel);
      layer.removeEventListener('click', tap);
    };
  }
}
