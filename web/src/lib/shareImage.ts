/**
 * The share image of a solo tile (TILES.md §2): pure parts, tested. The
 * drawing itself is tiles/tileSoloShareRender.ts.
 *
 * Two formats: `post` (4:5, messages and feeds) and `story` (9:16, full
 * screen). Both keep the same order: the scene of the tile's effect fading
 * into the page at the top, with the logo, the resort and its massif over
 * it; then, on the plain background, the KPI title, the value large, its
 * sentence, the time badge with the exact date and the reliability, and a
 * footer with the site address and the sources.
 */
import type { ViewSource } from './kpiView';

export type ShareFormat = 'post' | 'story';

export const SHARE_FORMATS: readonly ShareFormat[] = ['post', 'story'];

/** Sizes of one format, in image pixels. */
export interface ShareLayout {
  width: number;
  height: number;
  /** Height of the scene band at the top, and where it starts and ends fading into the page. */
  scene: number;
  fade: readonly [number, number];
  /** Padding: top, sides, bottom (the story keeps clear of the apps' top and bottom bars). */
  pad: { top: number; x: number; bottom: number };
  logo: number;
  station: number;
  massif: number;
  /** Gap between the logo and the resort's name. */
  headGap: number;
  title: number;
  value: number;
  unit: number;
  verdict: number;
  /** Most lines of the sentence. */
  verdictLines: number;
  badge: { height: number; font: number };
  meta: number;
  dots: number;
  footer: number;
  /** Gap between the blocks of the bottom part. */
  gap: number;
}

export const SHARE_LAYOUTS: Record<ShareFormat, ShareLayout> = {
  post: {
    width: 1080,
    height: 1350,
    scene: 720,
    fade: [420, 720],
    pad: { top: 56, x: 64, bottom: 52 },
    logo: 58,
    station: 92,
    massif: 33,
    headGap: 38,
    title: 40,
    value: 210,
    unit: 72,
    verdict: 46,
    verdictLines: 2,
    badge: { height: 56, font: 26 },
    meta: 26,
    dots: 16,
    footer: 22,
    gap: 28,
  },
  story: {
    width: 1080,
    height: 1920,
    scene: 1000,
    fade: [620, 1000],
    pad: { top: 150, x: 72, bottom: 250 },
    logo: 66,
    station: 108,
    massif: 39,
    headGap: 48,
    title: 44,
    value: 250,
    unit: 84,
    verdict: 52,
    verdictLines: 3,
    badge: { height: 64, font: 30 },
    meta: 30,
    dots: 18,
    footer: 26,
    gap: 34,
  },
};

/**
 * Image pixels per CSS pixel of the scene: the effect is drawn at the
 * tile's own proportions (360 px wide), then scaled, so the stake, the
 * frost and the flakes keep their sizes relative to the text.
 */
export const SCENE_SCALE = 3;

/** The CSS size the scene of a format is drawn at. */
export function sceneBox(format: ShareFormat): { width: number; height: number } {
  const layout = SHARE_LAYOUTS[format];
  return { width: layout.width / SCENE_SCALE, height: Math.round(layout.scene / SCENE_SCALE) };
}

/**
 * The figures of a value label and the rest ("22 cm" → "22", "cm"; "82 %",
 * "−15 °C", "1 250 m"). A label without leading figures ("Oui", "—") is
 * all `number`, with no unit.
 */
export function splitValue(label: string): { number: string; unit: string } {
  const match = label.trim().match(/^([+\-−]?\d(?:[\d.,   ]*\d)?)[\s  ]*(.*)$/u);
  if (!match) return { number: label.trim(), unit: '' };
  return { number: match[1] ?? '', unit: (match[2] ?? '').trim() };
}

/**
 * The whole part of a number label and its decimals with their separator:
 * "9,3" → "9" and ",3", "7.25" → "7" and ".25", "7" → "7" and "". The value
 * of a band with a tone (the Millésime) draws the decimals small
 * (tiles/parts/TileValue.svelte).
 */
export function splitDecimals(number: string): { whole: string; fraction: string } {
  const match = number.match(/^(.*\d)([.,]\d+)$/u);
  return match ? { whole: match[1] ?? number, fraction: match[2] ?? '' } : { whole: number, fraction: '' };
}

/**
 * The sources line of the footer, longest first: names with their licence
 * ("Open-Meteo (CC BY 4.0)"), then names alone; one name per provider (the
 * part before a parenthesis: "Open-Meteo (ECMWF IFS ENS, DWD ICON-EPS)"
 * and "Open-Meteo (Météo-France AROME / ARPEGE)" are one Open-Meteo).
 */
export function sourceLines(sources: readonly ViewSource[]): string[] {
  const seen = new Map<string, string | null | undefined>();
  for (const source of sources) {
    const name = source.name.split(' (')[0]?.trim() || source.name;
    if (!seen.has(name)) seen.set(name, source.license);
  }
  if (seen.size === 0) return [];
  const names = [...seen.keys()];
  const withLicence = [...seen].map(([name, licence]) => (licence ? `${name} (${licence})` : name));
  return withLicence.join(' · ') === names.join(' · ') ? [names.join(' · ')] : [withLicence.join(' · '), names.join(' · ')];
}

/** "orelink.github.io/bluebird" from the page origin and the base path. */
export function siteAddress(origin: string, base: string): string {
  const host = origin.replace(/^[a-z]+:\/\//i, '');
  const path = base.replace(/^\/+|\/+$/g, '');
  return path ? `${host}/${path}` : host;
}

/** `bluebird-cauterets-snowfall_chance-morning-2026-12-16.png`, `…-story.png` for a story. */
export function shareFileName(stationId: string, kpiId: string, slotKey: string, format: ShareFormat): string {
  const safe = (text: string) =>
    text
      .toLowerCase()
      .replace(/[^a-z0-9_]+/g, '-')
      .replace(/^-+|-+$/g, '');
  const parts = ['bluebird', safe(stationId), safe(kpiId), safe(slotKey)];
  if (format === 'story') parts.push('story');
  return `${parts.join('-')}.png`;
}

/**
 * Lines of a text at most `maxWidth` wide (`measure` gives a text's width),
 * balanced: the narrowest width that still needs as few lines as a greedy
 * fill, so a two-line sentence is cut near its middle. A space before
 * French punctuation (: ; ! ? ») becomes a no-break space. Past `maxLines`
 * the last line ends with an ellipsis.
 */
export function wrapLines(
  text: string,
  measure: (text: string) => number,
  maxWidth: number,
  maxLines = Infinity,
): string[] {
  // French punctuation keeps its space but never starts a line ("skier :
  // restez" never breaks before the colon); « never ends one.
  const words: string[] = [];
  for (const word of text.trim().split(/\s+/).filter(Boolean)) {
    const previous = words[words.length - 1];
    if (previous !== undefined && (/^[:;!?»%]/.test(word) || previous === '«')) {
      words[words.length - 1] = `${previous}\u00a0${word}`;
    } else words.push(word);
  }
  if (words.length === 0) return [];
  const fill = (width: number): string[] => {
    const lines: string[] = [];
    let line = '';
    for (const word of words) {
      const next = line ? `${line} ${word}` : word;
      if (line && measure(next) > width) {
        lines.push(line);
        line = word;
      } else line = next;
    }
    if (line) lines.push(line);
    return lines;
  };
  const greedy = fill(maxWidth);
  let lines = greedy;
  if (greedy.length > 1) {
    // Narrow the width while the line count holds (a word wider than the
    // box keeps its own line, never more lines).
    let low = 0;
    let high = maxWidth;
    for (let i = 0; i < 16; i++) {
      const mid = (low + high) / 2;
      if (fill(mid).length > greedy.length) low = mid;
      else high = mid;
    }
    lines = fill(high);
  }
  if (lines.length <= maxLines) return lines;
  const kept = fill(maxWidth).slice(0, maxLines);
  let last = kept[maxLines - 1] ?? '';
  while (last.includes(' ') && measure(`${last}…`) > maxWidth) last = last.slice(0, last.lastIndexOf(' '));
  kept[maxLines - 1] = `${last}…`;
  return kept;
}

/**
 * The largest size from `start` down to `min` (steps of 1) at which a text
 * fits `maxWidth` (`measure(size)` gives its width at a size); `min` when
 * none does.
 */
export function fitSize(measure: (size: number) => number, maxWidth: number, start: number, min: number): number {
  for (let size = start; size > min; size--) {
    if (measure(size) <= maxWidth) return size;
  }
  return min;
}

/** A CSS `linear-gradient()` read for a canvas: its angle and colour stops. */
export interface CssGradient {
  /** CSS angle in degrees: 0 = to the top, 90 = to the right, 180 = to the bottom. */
  angle: number;
  stops: { colour: string; at: number }[];
}

/**
 * Reads a token holding a `linear-gradient(<angle>deg, <colour> [<n>%], …)`
 * (the band metals and medals of the Millésime) so the share image paints
 * the same gradient; stops without a position are spread evenly, as in CSS.
 * Null for anything else (a plain colour: paint it as is).
 */
export function cssGradient(value: string): CssGradient | null {
  const match = /^\s*linear-gradient\((.*)\)\s*$/s.exec(value);
  if (!match?.[1]) return null;
  // Split on the commas outside parentheses (rgba(…) keeps its own).
  const parts: string[] = [];
  let depth = 0;
  let current = '';
  for (const char of match[1]) {
    if (char === '(') depth++;
    if (char === ')') depth--;
    if (char === ',' && depth === 0) {
      parts.push(current.trim());
      current = '';
    } else current += char;
  }
  parts.push(current.trim());
  let angle = 180;
  const first = /^(-?[\d.]+)deg$/.exec(parts[0] ?? '');
  if (first) {
    angle = Number(first[1]);
    parts.shift();
  }
  if (parts.length < 2) return null;
  const read = parts.map((part) => {
    const at = /\s(-?[\d.]+)%$/.exec(part);
    return { colour: at ? part.slice(0, at.index).trim() : part, at: at ? Number(at[1]) / 100 : null };
  });
  const stops = read.map((stop, i) => ({
    colour: stop.colour,
    at: stop.at ?? (i === 0 ? 0 : i === read.length - 1 ? 1 : i / (read.length - 1)),
  }));
  return { angle, stops };
}

/**
 * The two ends of the gradient line of a CSS angle over a box, as CSS draws
 * it: through the centre, long enough for the corners to take the end colours.
 */
export function gradientLine(
  angle: number,
  box: { x: number; y: number; width: number; height: number },
): [number, number, number, number] {
  const a = (angle * Math.PI) / 180;
  const dx = Math.sin(a);
  const dy = -Math.cos(a);
  const half = (Math.abs(box.width * dx) + Math.abs(box.height * dy)) / 2;
  const cx = box.x + box.width / 2;
  const cy = box.y + box.height / 2;
  return [cx - dx * half, cy - dy * half, cx + dx * half, cy + dy * half];
}

/**
 * A CSS shadow token read for a canvas: `drop-shadow(0 1px 8px rgba(…))`
 * (the metal of a value) or a `box-shadow` `0 2px 6px rgba(…)` (a medal).
 * Null for `none` or anything else.
 */
export function cssShadow(value: string): { x: number; y: number; blur: number; colour: string } | null {
  const inner = /^\s*drop-shadow\((.*)\)\s*$/s.exec(value)?.[1] ?? value;
  const match = /^\s*(-?[\d.]+)(?:px)?\s+(-?[\d.]+)(?:px)?\s+([\d.]+)(?:px)?\s+(.+?)\s*$/s.exec(inner);
  if (!match) return null;
  return { x: Number(match[1]), y: Number(match[2]), blur: Number(match[3]), colour: match[4] ?? '' };
}

/** Relative luminance (0 black … 1 white) of an `[r, g, b]` colour, WCAG formula. */
export function luminance([r, g, b]: readonly number[]): number {
  const channel = (c: number) => {
    const v = (c ?? 0) / 255;
    return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r ?? 0) + 0.7152 * channel(g ?? 0) + 0.0722 * channel(b ?? 0);
}

/**
 * Where a menu opens from its button: by default (the share menu) above
 * it, its right edge on the button's right edge, below the button when
 * there is no room above; `align: 'start'` lines up the left edges and
 * `prefer: 'below'` opens below unless only the room above fits (the place
 * menu under its header pill). Kept `margin` px inside the window;
 * coordinates of the window.
 */
export function menuPosition(
  button: { left: number; right: number; top: number; bottom: number },
  menu: { width: number; height: number },
  view: { width: number; height: number },
  gap = 10,
  margin = 8,
  { align = 'end', prefer = 'above' }: { align?: 'start' | 'end'; prefer?: 'above' | 'below' } = {},
): { left: number; top: number; above: boolean } {
  const edge = align === 'start' ? button.left : button.right - menu.width;
  const left = Math.max(margin, Math.min(view.width - margin - menu.width, edge));
  const roomAbove = button.top - gap - menu.height >= margin;
  const roomBelow = button.bottom + gap + menu.height <= view.height - margin;
  const above = prefer === 'above' ? roomAbove : !roomBelow && roomAbove;
  const top = above
    ? button.top - gap - menu.height
    : Math.min(view.height - margin - menu.height, button.bottom + gap);
  return { left, top: Math.max(margin, top), above };
}
