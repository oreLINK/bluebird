import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { type Tile, filters, kpis, rewindPayload, rewinds } from '../lib/config';
import type { MassifDaily } from '../lib/data';
import { liveView, viewFor } from '../lib/kpiView';
import { payloadSlots } from '../lib/periods';
import { tileModel, tileTheme } from './tileModel';

const demo = JSON.parse(
  readFileSync(new URL('../../public/data/diamond/pyrenees/latest.json', import.meta.url), 'utf8'),
) as MassifDaily;

const live = kpis.find((k) => k.id === 'offpiste_powder_chance')!;
const season = kpis.find((k) => k.id === 'season_total_snowfall')!;
const tile: Tile = { id: 't', format: 'banner', kpis: ['x'] };
/** The first period of the KPI in the demo payload. */
const slot = payloadSlots(demo, 0).find((s) => s.key === demo.kpis[live.id]!.periods[0]!.key)!;

describe('tileModel', () => {
  it('flags live values kept from an earlier refresh', () => {
    const fresh = tileModel(tile, liveView(live, demo, slot));
    expect(fresh.staleSince).toBeNull();
    const older = structuredClone(demo);
    older.kpis[live.id]!.periods[0]!.generated_at = '2027-01-14T23:07:00Z';
    expect(tileModel(tile, liveView(live, older, slot)).staleSince).toBe('2027-01-14T23:07:00Z');
  });

  it('puts the leader and two more stations on the podium', () => {
    const model = tileModel(tile, liveView(live, demo, slot));
    expect(model.items.length).toBeGreaterThan(3);
    expect(model.top).toEqual(model.items.slice(0, 3));
  });

  it('dresses season tiles in their Rewind theme with a badge', () => {
    const view = viewFor(season, 'pyrenees', null, rewinds, rewindPayload);
    expect(view?.kind).toBe('season');
    const model = tileModel(tile, view!);
    expect(model.theme).toBe('rewind');
    expect(model.badge?.fr).toBe('Rewind 25/26');
    expect(model.emptyMessage).toBe('rewind.noData');
  });

  it('shows the illustration unless the tile asks for a photo', () => {
    const view = liveView(live, demo, slot);
    expect(tileModel(tile, view).photo).toBeUndefined();
    expect(tileModel({ ...tile, visual: 'scene' }, view).photo).toBeUndefined();
  });

  it('lets the tile option override the theme', () => {
    const view = liveView(live, demo, slot);
    expect(tileTheme({ options: { theme: 'rewind' } }, view, filters)).toBe('rewind');
    expect(tileTheme({ options: { theme: 'nope' } }, view, filters)).toBe('default');
  });
});
