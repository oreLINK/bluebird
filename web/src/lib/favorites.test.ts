import { describe, expect, it } from 'vitest';
import { favoriteKey, parseFavoriteKey, readFavorites, toggleFavorite, writeFavorites } from './favorites';

const known = new Set(['pyrenees/cauterets', 'pyrenees/grand-tourmalet', 'pyrenees/saint-lary']);

describe('favorites', () => {
  it('keys a place by its massif', () => {
    expect(favoriteKey('pyrenees', 'cauterets')).toBe('pyrenees/cauterets');
    expect(parseFavoriteKey('pyrenees/cauterets')).toEqual({ massifId: 'pyrenees', id: 'cauterets' });
    expect(parseFavoriteKey('cauterets')).toBeNull();
    expect(parseFavoriteKey('a/b/c')).toBeNull();
  });

  it('reads the known places once, in their order', () => {
    expect(readFavorites(null, known)).toEqual([]);
    expect(readFavorites('pyrenees/saint-lary,alps/val,pyrenees/cauterets,pyrenees/saint-lary', known)).toEqual([
      'pyrenees/saint-lary',
      'pyrenees/cauterets',
    ]);
  });

  it('adds at the end and removes on a second toggle', () => {
    const one = toggleFavorite([], 'pyrenees/cauterets');
    const two = toggleFavorite(one, 'pyrenees/grand-tourmalet');
    expect(two).toEqual(['pyrenees/cauterets', 'pyrenees/grand-tourmalet']);
    expect(toggleFavorite(two, 'pyrenees/cauterets')).toEqual(['pyrenees/grand-tourmalet']);
    expect(readFavorites(writeFavorites(two), known)).toEqual(two);
  });
});
