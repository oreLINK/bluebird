/**
 * Styled titles of ranking tiles (tile `title_style` in config/tiles.yaml,
 * TILES.md §3), drawn by tiles/ranking/TileTitleStyled.svelte in the site's
 * font: the editorial title of a `full` tile, the emblem and edge of a
 * `banner` tile.
 */
import type { TitleStyle } from './generated/tiles';

export type StyleId = Exclude<TitleStyle, null>;

/**
 * The two lines of an editorial danger title: a small upper line and the
 * strong word ("Risque d'" / "avalanche", "Avalanche " / "danger",
 * "Peligro de " / "aludes"). Splits after the last apostrophe, else before
 * the last word. The space stays at the end of the first line, so the text
 * still reads whole ("Avalanche danger") for screen readers and copy.
 */
export function splitSignTitle(text: string): [string, string] {
  const words = text.trim();
  const apostrophe = Math.max(words.lastIndexOf("'"), words.lastIndexOf('’'));
  if (apostrophe > 0 && apostrophe < words.length - 1) {
    return [words.slice(0, apostrophe + 1), words.slice(apostrophe + 1)];
  }
  const space = words.lastIndexOf(' ');
  if (space > 0) return [words.slice(0, space + 1), words.slice(space + 1)];
  return ['', words];
}
