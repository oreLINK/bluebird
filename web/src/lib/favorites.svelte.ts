/**
 * The visitor's favourite resorts and ski areas (lib/favorites.ts), one
 * reactive list for every view: the star of the station page toggles it,
 * the rankings, the Spot cards and the list of all resorts mark it, and the
 * Spot page has a row of them. Preference `favorites`.
 */
import { siteSkiAreas, siteStations } from './config';
import { favoriteKey, readFavorites, toggleFavorite, writeFavorites } from './favorites';
import { readPref, writePref } from './prefs';

const KNOWN = new Set([
  ...siteStations.map((s) => favoriteKey(s.massifId, s.id)),
  ...siteSkiAreas.map((a) => favoriteKey(a.massifId, a.id)),
]);

class Favorites {
  keys = $state<string[]>(readFavorites(readPref('favorites'), KNOWN));

  has(massifId: string, id: string): boolean {
    return this.keys.includes(favoriteKey(massifId, id));
  }

  toggle(massifId: string, id: string): void {
    this.keys = toggleFavorite(this.keys, favoriteKey(massifId, id));
    writePref('favorites', writeFavorites(this.keys));
  }
}

export const favorites = new Favorites();
