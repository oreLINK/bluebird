import { describe, expect, it } from 'vitest';
import { formatShortDate } from './format';
import {
  cssShadow,
  cssGradient,
  gradientLine,
  SCENE_SCALE,
  SHARE_FORMATS,
  SHARE_LAYOUTS,
  fitSize,
  luminance,
  menuPosition,
  sceneBox,
  shareFileName,
  siteAddress,
  sourceLines,
  splitDecimals,
  splitValue,
  wrapLines,
} from './shareImage';

/** A monospace font: 10 px per character. */
const mono = (text: string) => text.length * 10;

describe('share image layouts', () => {
  it('are 4:5 and 9:16, 1080 px wide, with the scene at the tile proportions', () => {
    expect(SHARE_FORMATS).toEqual(['post', 'story']);
    expect(SHARE_LAYOUTS.post.width / SHARE_LAYOUTS.post.height).toBeCloseTo(4 / 5);
    expect(SHARE_LAYOUTS.story.width / SHARE_LAYOUTS.story.height).toBeCloseTo(9 / 16);
    for (const format of SHARE_FORMATS) {
      const layout = SHARE_LAYOUTS[format];
      expect(layout.width).toBe(1080);
      expect(sceneBox(format).width * SCENE_SCALE).toBe(layout.width);
      expect(layout.fade[0]).toBeLessThan(layout.fade[1]);
      expect(layout.fade[1]).toBeLessThanOrEqual(layout.scene);
    }
    expect(sceneBox('post')).toEqual({ width: 360, height: 240 });
  });

  it('keep the story clear of the top and bottom bars of the apps', () => {
    expect(SHARE_LAYOUTS.story.pad.top).toBeGreaterThanOrEqual(140);
    expect(SHARE_LAYOUTS.story.pad.bottom).toBeGreaterThanOrEqual(220);
  });
});

describe('splitDecimals', () => {
  it('splits the decimals off a number, in any locale', () => {
    expect(splitDecimals('9,3')).toEqual({ whole: '9', fraction: ',3' });
    expect(splitDecimals('7.25')).toEqual({ whole: '7', fraction: '.25' });
    expect(splitDecimals('10')).toEqual({ whole: '10', fraction: '' });
    expect(splitDecimals('−1,5')).toEqual({ whole: '−1', fraction: ',5' });
  });
});

describe('splitValue', () => {
  it('splits the figures from the unit', () => {
    expect(splitValue('22 cm')).toEqual({ number: '22', unit: 'cm' });
    expect(splitValue('82 %')).toEqual({ number: '82', unit: '%' });
    expect(splitValue('−15 °C')).toEqual({ number: '−15', unit: '°C' });
    expect(splitValue('1 250 m')).toEqual({ number: '1 250', unit: 'm' });
    expect(splitValue('12,5 km/h')).toEqual({ number: '12,5', unit: 'km/h' });
    expect(splitValue('4')).toEqual({ number: '4', unit: '' });
  });

  it('keeps a word whole', () => {
    expect(splitValue('Possible')).toEqual({ number: 'Possible', unit: '' });
    expect(splitValue('—')).toEqual({ number: '—', unit: '' });
  });
});

describe('sourceLines', () => {
  const om = { id: 'a', name: 'Open-Meteo (ECMWF IFS ENS, DWD ICON-EPS)', url: 'x', license: 'CC BY 4.0' };
  const om2 = { id: 'b', name: 'Open-Meteo (Météo-France AROME / ARPEGE)', url: 'x', license: 'CC BY 4.0' };
  const mf = { id: 'c', name: "Météo-France (bulletins d'estimation du risque d'avalanche)", url: 'x', license: null };

  it('names each provider once, with its licence first', () => {
    expect(sourceLines([om, om2])).toEqual(['Open-Meteo (CC BY 4.0)', 'Open-Meteo']);
    expect(sourceLines([mf, om])).toEqual(['Météo-France · Open-Meteo (CC BY 4.0)', 'Météo-France · Open-Meteo']);
  });

  it('gives one line without licences, none without sources', () => {
    expect(sourceLines([mf])).toEqual(['Météo-France']);
    expect(sourceLines([])).toEqual([]);
  });
});

describe('siteAddress and shareFileName', () => {
  it('writes the address without its protocol', () => {
    expect(siteAddress('https://orelink.github.io', '/bluebird/')).toBe('orelink.github.io/bluebird');
    expect(siteAddress('http://localhost:5173', '/')).toBe('localhost:5173');
  });

  it('names the file after the resort, the KPI and the period', () => {
    expect(shareFileName('cauterets', 'snowfall_chance', 'morning@2026-12-16', 'post')).toBe(
      'bluebird-cauterets-snowfall_chance-morning-2026-12-16.png',
    );
    expect(shareFileName('font-romeu', 'avalanche_risk', 'day@2026-12-16', 'story')).toBe(
      'bluebird-font-romeu-avalanche_risk-day-2026-12-16-story.png',
    );
  });
});

describe('wrapLines', () => {
  it('keeps a short text on one line', () => {
    expect(wrapLines('Bonne base pour skier.', mono, 400)).toEqual(['Bonne base pour skier.']);
    expect(wrapLines('  ', mono, 400)).toEqual([]);
  });

  it('balances two lines instead of filling the first one', () => {
    const lines = wrapLines('Hors-piste très déconseillé : restez sur les pistes.', mono, 400);
    expect(lines).toHaveLength(2);
    const [a = '', b = ''] = lines;
    expect(Math.abs(a.length - b.length)).toBeLessThan(12);
    for (const line of lines) expect(mono(line)).toBeLessThanOrEqual(400);
  });

  it('never starts a line with French punctuation', () => {
    const lines = wrapLines('Hors-piste très déconseillé : restez sur les pistes.', mono, 290);
    for (const line of lines) expect(line).not.toMatch(/^[:;!?]/);
    expect(lines.join(' ')).toContain('déconseillé\u00a0:');
    expect(wrapLines('Frais ! Couvrez-vous.', mono, 1000)).toEqual(['Frais\u00a0! Couvrez-vous.']);
  });

  it('ends the last line allowed with an ellipsis', () => {
    const lines = wrapLines('un deux trois quatre cinq six sept huit neuf dix', mono, 100, 2);
    expect(lines).toHaveLength(2);
    expect(lines[1]?.endsWith('…')).toBe(true);
    for (const line of lines) expect(mono(line)).toBeLessThanOrEqual(100);
  });
});

describe('fitSize', () => {
  it('finds the largest size that fits, never below the minimum', () => {
    const width = (size: number) => size * 5;
    expect(fitSize(width, 1000, 210, 90)).toBe(200);
    expect(fitSize(width, 2000, 210, 90)).toBe(210);
    expect(fitSize(width, 10, 210, 90)).toBe(90);
  });
});

describe('luminance', () => {
  it('reads light and dark backgrounds', () => {
    expect(luminance([0, 0, 0])).toBe(0);
    expect(luminance([255, 255, 255])).toBeCloseTo(1);
    expect(luminance([5, 11, 24])).toBeLessThan(0.2);
    expect(luminance([233, 238, 247])).toBeGreaterThan(0.5);
  });
});

describe('menuPosition', () => {
  const view = { width: 390, height: 844 };
  const menu = { width: 236, height: 170 };

  it('opens above the button, right edges aligned', () => {
    const at = menuPosition({ left: 306, right: 338, top: 432, bottom: 464 }, menu, view);
    expect(at).toEqual({ left: 102, top: 252, above: true });
  });

  it('opens below a header pill, left edges aligned, when asked', () => {
    const at = menuPosition({ left: 16, right: 148, top: 78, bottom: 114 }, menu, view, 10, 8, {
      align: 'start',
      prefer: 'below',
    });
    expect(at).toEqual({ left: 16, top: 124, above: false });
  });

  it('opens below a button near the top, and stays inside the window', () => {
    const at = menuPosition({ left: 2, right: 34, top: 60, bottom: 92 }, menu, view);
    expect(at.above).toBe(false);
    expect(at.top).toBe(102);
    expect(at.left).toBe(8);
  });
});

describe('formatShortDate', () => {
  it('writes the day, its number and the month, capitalised', () => {
    expect(formatShortDate('2027-01-16', 'fr')).toBe('Sam. 16 janv.');
    expect(formatShortDate('2027-01-16', 'en')).toBe('Sat 16 Jan');
    expect(formatShortDate('2027-01-16', 'es')).toBe('Sáb, 16 ene');
  });
});

describe('cssGradient and gradientLine', () => {
  it('reads the angle and the stops of a band metal', () => {
    expect(cssGradient('linear-gradient(160deg, #fff3c4 0%, #f2cf62 35%, #c8961f 70%, #f6dc84 100%)')).toEqual({
      angle: 160,
      stops: [
        { colour: '#fff3c4', at: 0 },
        { colour: '#f2cf62', at: 0.35 },
        { colour: '#c8961f', at: 0.7 },
        { colour: '#f6dc84', at: 1 },
      ],
    });
  });

  it('spreads stops without positions and keeps rgba() whole', () => {
    expect(cssGradient('linear-gradient(160deg, rgba(1, 2, 3, 0.5), #e9c04f 55%, #c8961f)')?.stops).toEqual([
      { colour: 'rgba(1, 2, 3, 0.5)', at: 0 },
      { colour: '#e9c04f', at: 0.55 },
      { colour: '#c8961f', at: 1 },
    ]);
    expect(cssGradient('rgba(255, 255, 255, 0.18)')).toBeNull();
  });

  it('draws the gradient line through the centre of the box, as CSS does', () => {
    expect(gradientLine(180, { x: 0, y: 0, width: 100, height: 40 }).map((n) => Math.round(n) + 0)).toEqual([50, 0, 50, 40]);
    expect(gradientLine(90, { x: 0, y: 0, width: 100, height: 40 }).map((n) => Math.round(n) + 0)).toEqual([0, 20, 100, 20]);
  });
});

describe('cssShadow', () => {
  it('reads a drop-shadow and a box-shadow, not none', () => {
    expect(cssShadow('drop-shadow(0 1px 8px rgba(3, 12, 30, 0.55))')).toEqual({ x: 0, y: 1, blur: 8, colour: 'rgba(3, 12, 30, 0.55)' });
    expect(cssShadow('0 2px 6px rgba(3, 12, 30, 0.35)')).toEqual({ x: 0, y: 2, blur: 6, colour: 'rgba(3, 12, 30, 0.35)' });
    expect(cssShadow('none')).toBeNull();
  });
});
