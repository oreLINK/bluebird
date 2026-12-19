import { describe, expect, it } from 'vitest';
import { splitSignTitle } from './titleStyles';

describe('the two lines of an editorial danger title', () => {
  it('splits after the apostrophe, else before the last word, keeping the space', () => {
    expect(splitSignTitle("Risque d'avalanche")).toEqual(["Risque d'", 'avalanche']);
    expect(splitSignTitle('Risque d’avalanche')).toEqual(['Risque d’', 'avalanche']);
    expect(splitSignTitle('Avalanche danger')).toEqual(['Avalanche ', 'danger']);
    expect(splitSignTitle('Peligro de aludes')).toEqual(['Peligro de ', 'aludes']);
    expect(splitSignTitle('Avalanche')).toEqual(['', 'Avalanche']);
  });

  it('reads whole once the lines are joined', () => {
    for (const title of ["Risque d'avalanche", 'Avalanche danger', 'Peligro de aludes']) {
      expect(splitSignTitle(title).join('')).toBe(title);
    }
  });
});
