import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { docs, firstVisitDoc, menuDocs, siteStations } from './config';
import type { MassifDaily } from './data';
import {
  INTRO_DONE,
  detectDevice,
  docChoice,
  docPageIndex,
  docPageTitle,
  docPages,
  kpiLeader,
  offersIntro,
  rankingDeck,
  soloTileOf,
  spotSample,
} from './docs';
import { HOME } from './routes';

const demo = JSON.parse(
  readFileSync(new URL('../../public/data/diamond/pyrenees/latest.json', import.meta.url), 'utf8'),
) as MassifDaily;
/** The demo refresh: 2027-01-15, 06:00 Paris; two hours later. */
const NOW = Date.parse('2027-01-15T07:00:00Z');

describe('docs config', () => {
  it('lists the docs of the Menu and offers one on the first visit', () => {
    expect(menuDocs.map((d) => d.id)).toEqual(['first-steps', 'guide', 'install']);
    expect(firstVisitDoc?.id).toBe('first-steps');
    for (const doc of docs) {
      const runs = doc.platforms?.length ? doc.platforms.flatMap((p) => p.browsers.map((b) => b.pages)) : [doc.pages ?? []];
      for (const page of runs.flat()) expect(!!page.text !== !!page.steps?.length).toBe(true);
    }
  });
});

describe('offersIntro', () => {
  it('shows the prompt until it is answered, never over a page', () => {
    expect(offersIntro(null, HOME, firstVisitDoc)).toBe(true);
    expect(offersIntro(INTRO_DONE, HOME, firstVisitDoc)).toBe(false);
    expect(offersIntro(null, { kind: 'page', page: 'legal' }, firstVisitDoc)).toBe(false);
    expect(offersIntro(null, HOME, undefined)).toBe(false);
  });
});

describe('docPageIndex', () => {
  it('finds a page by id, else the first one', () => {
    const guide = docs.find((d) => d.id === 'guide');
    expect(guide).toBeDefined();
    if (!guide) return;
    expect(docPageIndex(guide, 'time-badge')).toBe((guide.pages ?? []).findIndex((p) => p.id === 'time-badge'));
    expect(docPageIndex(guide, 'nope')).toBe(0);
    expect(docPageIndex(guide, null)).toBe(0);
  });
});

describe('rankingDeck', () => {
  it('draws a ranking tile on its whole day, ranked, without a webcam', () => {
    const deck = rankingDeck('millesime', demo, NOW);
    expect(deck?.tile.id).toBe('millesime');
    expect(deck?.panels.length).toBeGreaterThan(0);
    const first = deck?.panels[deck.start];
    expect(first?.time?.moment).toBeNull();
    expect(first?.webcam).toBeNull();
    expect(first?.view.kind === 'live' && first.view.items.length).toBeGreaterThan(1);
  });

  it('is null while the data load or for an unknown tile', () => {
    expect(rankingDeck('millesime', null, NOW)).toBeNull();
    expect(rankingDeck('nope', demo, NOW)).toBeNull();
  });
});

describe('soloTileOf', () => {
  it('draws a station tile of the resort leading its KPI', () => {
    const found = soloTileOf('station_millesime', demo, NOW);
    expect(found?.solo.tile.id).toBe('station_millesime');
    expect(found?.solo.panels.length).toBeGreaterThan(0);
    expect(siteStations.some((s) => s.id === found?.station.id)).toBe(true);
  });

  it('is null while the data load', () => {
    expect(soloTileOf('station_millesime', null, NOW)).toBeNull();
  });
});

describe('kpiLeader', () => {
  it('reads the leader of a KPI from its ranking tile', () => {
    const found = kpiLeader('snowfall_chance', demo, NOW);
    expect(found?.view.kpi.id).toBe('snowfall_chance');
    expect(found?.item).toBe(found?.view.items[0]);
    expect(kpiLeader('nope', demo, NOW)).toBeNull();
  });
});

describe('spotSample', () => {
  it('draws the Spot page from the first starting city', () => {
    const sample = spotSample(demo, NOW);
    expect(sample?.day).toBe(0); // today, a falsy offset
    expect(sample?.skiDay).toBe('2027-01-15');
    expect(sample?.hero?.card.stationId).toBeTruthy();
    expect(sample?.alerts.length).toBeGreaterThan(0);
    expect(spotSample(null, NOW)).toBeNull();
  });
});

const install = docs.find((d) => d.id === 'install')!;
const firstSteps = docs.find((d) => d.id === 'first-steps')!;
const UA = {
  iphoneSafari:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Mobile/15E148 Safari/604.1',
  iphoneChrome:
    'Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/143.0.7499.92 Mobile/15E148 Safari/604.1',
  ipad: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.1 Safari/605.1.15',
  pixelChrome:
    'Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36',
  samsung:
    'Mozilla/5.0 (Linux; Android 16; SM-S931B) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/29.0 Chrome/136.0.0.0 Mobile Safari/537.36',
  firefoxAndroid: 'Mozilla/5.0 (Android 16; Mobile; rv:146.0) Gecko/146.0 Firefox/146.0',
  edgeAndroid:
    'Mozilla/5.0 (Linux; Android 16; Pixel 9) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Mobile Safari/537.36 EdgA/143.0.0.0',
  mac: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/143.0.0.0 Safari/537.36',
};

describe('detectDevice', () => {
  it('reads the phone and the browser from the user agent', () => {
    expect(detectDevice(UA.iphoneSafari)).toEqual({ platform: 'ios', browser: 'safari' });
    expect(detectDevice(UA.iphoneChrome)).toEqual({ platform: 'ios', browser: 'chrome' });
    expect(detectDevice(UA.ipad, 5)).toEqual({ platform: 'ios', browser: 'safari' });
    expect(detectDevice(UA.pixelChrome)).toEqual({ platform: 'android', browser: 'chrome' });
    expect(detectDevice(UA.samsung)).toEqual({ platform: 'android', browser: 'samsung' });
    expect(detectDevice(UA.firefoxAndroid)).toEqual({ platform: 'android', browser: 'firefox' });
    expect(detectDevice(UA.edgeAndroid)).toEqual({ platform: 'android', browser: 'edge' });
  });

  it('is null on a computer', () => {
    expect(detectDevice(UA.mac)).toBeNull();
    expect(detectDevice(UA.ipad, 0)).toBeNull();
  });
});

describe('docChoice and docPages', () => {
  it('open the install doc on the visitor\'s browser, else the first one', () => {
    expect(docChoice(install, { platform: 'android', browser: 'samsung' })).toEqual({ platform: 'android', browser: 'samsung' });
    expect(docChoice(install, { platform: 'ios', browser: 'samsung' })).toEqual({ platform: 'ios', browser: 'safari' });
    expect(docChoice(install, null)).toEqual({ platform: 'ios', browser: 'safari' });
    expect(docChoice(firstSteps, null)).toBeNull();
  });

  it('give each browser its steps, ending on the home screen', () => {
    for (const platform of install.platforms ?? []) {
      for (const browser of platform.browsers) {
        const pages = docPages(install, { platform: platform.id, browser: browser.id });
        expect(pages.length, `${platform.id}/${browser.id}`).toBeGreaterThanOrEqual(3);
        expect(pages.at(-1)?.screen?.kind).toBe('home');
        expect(pages.slice(0, -1).every((p) => p.screen && p.screen.kind !== 'home')).toBe(true);
      }
    }
    expect(docPages(firstSteps, null)).toBe(firstSteps.pages);
  });

  it('number the steps of a numbered doc, never the last page', () => {
    expect(docPageTitle(install, 0, 5, 'Touche')).toBe('1. Touche');
    expect(docPageTitle(install, 4, 5, 'C’est installé')).toBe('C’est installé');
    expect(docPageTitle(firstSteps, 0, 10, 'Bienvenue')).toBe('Bienvenue');
  });
});
