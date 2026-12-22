/**
 * Favourite resorts and ski areas (pure, tested). A favourite is a place of
 * a massif, a station or a ski area, keyed `<massif>/<id>`; the list keeps
 * the order in which they were added. Stored on the device only (preference
 * `favorites`, ids joined with commas), never sent. A ski area is a
 * favourite of its own: its stations do not become favourites with it.
 */

/** The key of a place: `<massif>/<id>`. */
export function favoriteKey(massifId: string, id: string): string {
  return `${massifId}/${id}`;
}

/** The massif and id of a key, or null for a malformed one. */
export function parseFavoriteKey(key: string): { massifId: string; id: string } | null {
  const [massifId, id, ...rest] = key.split('/');
  return massifId && id && rest.length === 0 ? { massifId, id } : null;
}

/** The stored list, without duplicates nor keys the site does not know (`known`). */
export function readFavorites(stored: string | null, known: ReadonlySet<string>): string[] {
  const keys = (stored ?? '').split(',').filter((key) => known.has(key));
  return [...new Set(keys)];
}

/** The stored value of a list. */
export function writeFavorites(keys: readonly string[]): string {
  return keys.join(',');
}

/** The list with `key` added at the end, or removed when it was there. */
export function toggleFavorite(keys: readonly string[], key: string): string[] {
  return keys.includes(key) ? keys.filter((k) => k !== key) : [...keys, key];
}
