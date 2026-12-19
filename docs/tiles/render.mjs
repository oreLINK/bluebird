#!/usr/bin/env node
/**
 * Renders the mockups of TILES.md into docs/tiles/*.svg.
 *
 *   node docs/tiles/render.mjs
 *
 * Every mockup is built from the same parts and the same example data (the
 * bluebird day of a January morning in the Pyrenees), so two pictures differ
 * only by the axis value they illustrate (the `scale` display uses the
 * avalanche danger instead, whose values are levels). Colours are the light-mode tokens
 * of web/src/styles/tokens.css (design "Nuit étoilée", TILES.md §9). The texts
 * are the French UI, as on the site.
 * Generated files: edit this script, never the SVGs.
 */
import { writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = dirname(fileURLToPath(import.meta.url));

// ------------------------------------------------------------- tokens (light)
const C = {
  page: '#e9eef7',
  surface: '#fbfcfe',
  line: '#d8e0ee',
  ink: '#0a1630',
  inkFaint: '#56688a',
  brand: '#0a1f5c',
  link: '#1d4ed8',
  glassEdge: '#ffffff',
  pillBg: '#e7edfa', // --pill-bg at 62 % over the card
  pillInk: '#0a1f5c',
  pillBorder: '#cfdcf6',
  probHigh: '#1d4ed8',
  track: '#dce4f2',
  rewind: '#c8102e',
  rewindInk: '#b00d27',
  live: '#d0021b',
  staleMark: '#e86a00',
  planned: '#8a99ad',
  whenToday: '#0b3b66', // --when-today (day cell of the time badge, white text)
  whenTomorrow: '#0f4c45', // --when-tomorrow
  verified: '#1d6ff2', // --verified-bg (certified rosette)
  // --danger-<n>-bg / -ink: European avalanche danger scale (`display: scale`).
  danger: {
    1: ['#3fa34d', '#06200c'],
    2: ['#ffe11a', '#3a2f00'],
    3: ['#ff9317', '#331800'],
    4: ['#dc0712', '#ffffff'],
    5: ['#dc0712', '#ffffff'],
  },
  danger5Alt: '#120a0a', // --danger-5-alt: checkerboard, outline and plate of level 5
};

// ------------------------------------------------------------- example data
const TITLE = 'Bluebird'; // the period is on the time badge, never in the title
// A whole day: the time badge shows the day alone, in the colour of the day.
const TODAY = { day: 'AUJ.', color: C.whenToday };
const TOMORROW = { day: 'DEM.', color: C.whenTomorrow };
const LIVE = [
  { name: 'Cauterets', value: '82 %', share: 0.82 },
  { name: 'Gourette', value: '64 %', share: 0.64 },
  { name: 'Peyragudes', value: '41 %', share: 0.41 },
];
// A `scale` display (avalanche danger): the level on the colour of its step.
const AVALANCHE_TITLE = "Risque d'avalanche";
const AVALANCHE = [
  { name: 'Cauterets', value: '4', level: 4, step: 'FORT' },
  { name: 'Gourette', value: '4', level: 4, step: 'FORT' },
  { name: 'Peyragudes', value: '3', level: 3, step: 'MARQUÉ' },
];
const REWIND = [
  { name: 'Cauterets', value: '4,43 m', share: 1 },
  { name: 'Gourette', value: '3,90 m', share: 0.88 },
  { name: 'Peyragudes', value: '3,12 m', share: 0.7 },
];

// ------------------------------------------------------------- geometry
const W = 320;
const H = 340;
const X = 16; // card left
const Y = 16; // card top
const CW = 288; // card width
const R = 24; // card radius (--radius-l)
const RI = 12; // podium row radius (--radius-m, scaled)
const FONT = "Sora, 'Segoe UI', Helvetica, Arial, sans-serif";
const DISPLAY = FONT;

const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** A rectangle with all four corners rounded. */
const rounded = (x, y, w, h, r) =>
  `M${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h - r} Q${x + w},${y + h} ${x + w - r},${y + h} H${x + r} Q${x},${y + h} ${x},${y + h - r} V${y + r} Q${x},${y} ${x + r},${y} Z`;

/** Rounded top corners only (for an image band at the top of the card). */
const topRounded = (x, y, w, h, r) =>
  `M${x},${y + h} V${y + r} Q${x},${y} ${x + r},${y} H${x + w - r} Q${x + w},${y} ${x + w},${y + r} V${y + h} Z`;

function text(x, y, s, { size = 11, weight = 500, fill = C.ink, anchor = 'middle', display = false } = {}) {
  const family = display ? DISPLAY : FONT;
  const tracking = display ? ` letter-spacing="${(-0.02 * size).toFixed(2)}"` : '';
  return `<text x="${x}" y="${y}" font-family="${family}" font-size="${size}" font-weight="${display ? 700 : weight}"${tracking} fill="${fill}" text-anchor="${anchor}">${esc(s)}</text>`;
}

/** The glass card: near-white surface, light edge, soft shadow (`.card-body`). */
function card(h) {
  return `<defs><filter id="sh" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="8" stdDeviation="9" flood-color="#0f172a" flood-opacity=".10"/></filter></defs>
  <rect x="${X}" y="${Y}" width="${CW}" height="${h}" rx="${R}" fill="${C.surface}" stroke="${C.line}" filter="url(#sh)"/>
  <path d="M${X + R},${Y + 1} H${X + CW - R}" stroke="${C.glassEdge}" stroke-width="1.5"/>`;
}

// ------------------------------------------------------------- images
let uid = 0;
/** Illustration (`visual: scene`): flat ridges and snow, like TileArt.svelte. */
function scene(y, h, clip) {
  const id = `s${++uid}`;
  const b = y + h;
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#123b7a"/><stop offset="1" stop-color="#2f6fc0"/></linearGradient></defs>
  <g clip-path="url(#${clip})">
    <rect x="${X}" y="${y}" width="${CW}" height="${h}" fill="url(#${id})"/>
    <circle cx="${X + 236}" cy="${y + h * 0.42}" r="13" fill="#dbe9fb"/>
    <path d="M${X},${b - h * 0.42} L${X + 40},${b - h * 0.55} L${X + 78},${b - h * 0.46} L${X + 120},${b - h * 0.62} L${X + 150},${b - h * 0.5} L${X + 196},${b - h * 0.66} L${X + 240},${b - h * 0.48} L${X + CW},${b - h * 0.56} V${b} H${X} Z" fill="#8cc4f5"/>
    <path d="M${X},${b - h * 0.2} L${X + 50},${b - h * 0.27} L${X + 100},${b - h * 0.21} L${X + 150},${b - h * 0.3} L${X + 210},${b - h * 0.22} L${X + CW},${b - h * 0.28} V${b} H${X} Z" fill="#eaf3fd"/>
  </g>`;
}

/** Photo (`visual: photo`): a sunny snowy peak, shaded like a picture. */
function photo(y, h, clip) {
  const id = `p${++uid}`;
  const b = y + h;
  return `<defs>
    <linearGradient id="${id}a" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1f5fbf"/><stop offset="1" stop-color="#7fb6ec"/></linearGradient>
    <linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#e9eef5"/><stop offset="1" stop-color="#9fb2c9"/></linearGradient>
  </defs>
  <g clip-path="url(#${clip})">
    <rect x="${X}" y="${y}" width="${CW}" height="${h}" fill="url(#${id}a)"/>
    <path d="M${X},${b} L${X + 70},${b - h * 0.45} L${X + 150},${y + h * 0.16} L${X + 230},${b - h * 0.5} L${X + CW},${b - h * 0.3} V${b} Z" fill="url(#${id}b)"/>
    <path d="M${X + 150},${y + h * 0.16} L${X + 168},${b - h * 0.48} L${X + 190},${b - h * 0.38} L${X + 230},${b - h * 0.5} L${X + 150},${y + h * 0.16} Z" fill="#7f93ad" opacity=".55"/>
    <path d="M${X + 96},${b - h * 0.3} L${X + 104},${b - h * 0.36} L${X + 112},${b - h * 0.29} M${X + 40},${b - h * 0.12} L${X + 120},${b - h * 0.2} L${X + 200},${b - h * 0.1}" stroke="#5e7088" stroke-width="1.4" fill="none" opacity=".7"/>
    <rect x="${X}" y="${b - h * 0.14}" width="${CW}" height="${h * 0.14}" fill="#f7fafd" opacity=".85"/>
  </g>`;
}

/** Webcam still (`visual: webcam`, planned): a 360° panorama strip with its time stamp. */
function webcam(y, h, clip) {
  const id = `w${++uid}`;
  const b = y + h;
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#1d63d6"/><stop offset="1" stop-color="#9cc7f0"/></linearGradient></defs>
  <g clip-path="url(#${clip})">
    <rect x="${X}" y="${y}" width="${CW}" height="${h}" fill="url(#${id})"/>
    <circle cx="${X + 222}" cy="${y + 28}" r="9" fill="#fff8d8"/>
    <circle cx="${X + 222}" cy="${y + 28}" r="19" fill="none" stroke="#fff8d8" stroke-opacity=".45"/>
    <path d="M${X},${b - h * 0.36} L${X + 30},${y + h * 0.18} L${X + 58},${b - h * 0.5} L${X + 92},${b - h * 0.42} L${X + 130},${b - h * 0.6} L${X + 176},${b - h * 0.44} L${X + 214},${b - h * 0.5} L${X + 252},${b - h * 0.38} L${X + CW},${b - h * 0.52} V${b} H${X} Z" fill="#c7d3e1"/>
    <path d="M${X},${b - h * 0.18} Q${X + 140},${b - h * 0.34} ${X + CW},${b - h * 0.16} V${b} H${X} Z" fill="#f6f9fc"/>
    <path d="M${X + 70},${b} L${X + 92},${b - h * 0.44} M${X + 92},${b - h * 0.44} L${X + 150},${b - h * 0.28}" stroke="#55606e" stroke-width="2"/>
    <rect x="${X + 10}" y="${b - 22}" width="112" height="16" rx="3" fill="#000" opacity=".45"/>
    ${text(X + 16, b - 10, 'Les Crêtes · 10:00', { size: 9, fill: '#fff', anchor: 'start', weight: 600 })}
  </g>`;
}

const IMAGES = { scene, photo, webcam };

// ------------------------------------------------------------- parts
function badge(x, y, label, { bg, ink = '#fff', dot = false, icon = '' }) {
  const w = 18 + label.length * 6.4 + (dot ? 10 : 0) + (icon ? 14 : 0);
  let cx = x + 9;
  let parts = '';
  if (dot) {
    parts += `<circle cx="${cx + 3}" cy="${y + 10}" r="3" fill="${ink}"/>`;
    cx += 10;
  }
  if (icon === 'webcam') {
    parts += `<g fill="none" stroke="${ink}" stroke-width="1.3"><circle cx="${cx + 5}" cy="${y + 9}" r="4"/><circle cx="${cx + 5}" cy="${y + 9}" r="1.4"/><path d="M${cx + 2.5},${y + 13} l-1,3 h7 l-1,-3"/></g>`;
    cx += 14;
  }
  if (icon === 'rewind') {
    parts += `<path d="M${cx + 6},${y + 6} l-4,4 4,4 M${cx + 11},${y + 6} l-4,4 4,4" stroke="${ink}" stroke-width="1.5" fill="none"/>`;
    cx += 14;
  }
  if (icon === 'clock') {
    parts += `<g fill="none" stroke="${ink}" stroke-width="1.3"><circle cx="${cx + 5}" cy="${y + 10}" r="4.5"/><path d="M${cx + 5},${y + 7.5} v2.8 l2,1"/></g>`;
    cx += 14;
  }
  return `<g><rect x="${x}" y="${y}" width="${w}" height="20" rx="10" fill="${bg}"/>${parts}${text(cx, y + 14, label, { size: 9, weight: 800, fill: ink, anchor: 'start' })}</g>`;
}

/**
 * Time badge (BadgeTime.svelte) of a whole-day tile: the short day label in
 * the dark colour of the day (88 % over the card, 80 % on an image), white
 * text. Moments ("Dem. | Matin") add a soft second cell, not drawn here.
 */
function ticket(x, y, { day, color }, onImage) {
  const w = 12 + day.length * 6;
  return `<g><rect x="${x}" y="${y}" width="${w}" height="17" rx="4" fill="${color}" opacity="${onImage ? 0.8 : 0.88}"/>
  ${text(x + 6, y + 12, day, { size: 8.5, weight: 800, fill: '#fff', anchor: 'start' })}</g>`;
}

/** The reliability dots (ReliabilityDots.svelte): `filled` of three. */
function dots(x, y, ink, empty, filled = 3, r = 2.2) {
  return [0, 1, 2].map((d) => `<circle cx="${x + r + d * (r * 2 + 2.4)}" cy="${y}" r="${r}" fill="${d < filled ? ink : empty}"/>`).join('');
}

/** "82 %" → number and unit, as the leader's value shows them (`splitValue`). */
const split = (value) => {
  const m = /^(-?[\d,.]+)\s*(.*)$/.exec(value);
  return m ? { number: m[1], unit: m[2] } : { number: value, unit: '' };
};

/**
 * The leader of the podium (TileRanking.svelte): its value large with a small
 * unit, or a level of an official scale on its colour square ("4/5"), then
 * its step name, its short name and the reliability dots.
 */
function lead(y, item, { ink, empty, size = 40, rewind = false, filled = false }) {
  const x = X + 20;
  let out = '';
  let right;
  if (item.level && !filled) {
    // Number, "/5" and step name on their own line, on the level's colour;
    // the resort and its dots on the line below (never all on one line).
    const [bg, lvInk] = C.danger[item.level];
    const w = 52 + item.step.length * 7.5;
    out += `<rect x="${x}" y="${y - 58}" width="${w}" height="38" rx="${RI}" fill="${bg}"/>`;
    out += text(x + 8, y - 30, item.value, { size: 28, fill: lvInk, anchor: 'start', display: true });
    out += text(x + 25, y - 30, '/5', { size: 13, weight: 700, fill: lvInk, anchor: 'start' });
    out += text(x + 48, y - 30, item.step, { size: 11, weight: 800, fill: lvInk, anchor: 'start' });
    out += text(x, y - 2, item.name, { size: 13, weight: 700, fill: ink, anchor: 'start' });
    if (!rewind) out += dots(x + item.name.length * 7.4 + 8, y - 6, ink, empty);
    return out;
  }
  if (item.level) {
    // On a tile filled with the level's colour: the number, "/5" and step name.
    const stepW = item.step.length * 7.5;
    out += text(x, y - 4, item.value, { size: 28, fill: ink, anchor: 'start', display: true });
    out += text(x + 17, y - 4, '/5', { size: 13, weight: 700, fill: ink, anchor: 'start' });
    out += text(x + 40, y - 4, item.step, { size: 11, weight: 800, fill: ink, anchor: 'start' });
    right = x + 48 + stepW;
  } else {
    const { number, unit } = split(item.value);
    out += text(x, y, number, { size, fill: ink, anchor: 'start', display: true });
    const narrow = (number.match(/[,.]/g) ?? []).length;
    const nw = (number.length - narrow) * size * 0.6 + narrow * size * 0.25;
    if (unit) out += text(x + nw + 3, y, unit, { size: size * 0.5, weight: 700, fill: ink, anchor: 'start' });
    right = x + nw + (unit ? unit.length * size * 0.3 + 12 : 8);
  }
  out += text(right, y - 12, item.name, { size: 13, weight: 700, fill: ink, anchor: 'start' });
  if (!rewind) out += dots(right, y - 2, ink, empty);
  return out;
}

/**
 * The second and the third: `glass` rows on an image (`full`), `lined` rows
 * on the card (`banner`), or two short lines (`compact`).
 */
function podiumRows(y, items, { style, ink, empty, rewind = false }) {
  return items
    .map((it, i) => {
      const rowH = style === 'glass' ? 30 : style === 'lined' ? 38 : 16;
      const ry = y + i * (rowH + (style === 'glass' ? 7 : 0));
      const mid = ry + rowH / 2 + 4;
      let out = '';
      let fg = ink;
      if (style === 'glass') {
        const bg = rewind ? C.rewind : 'rgba(255,255,255,.18)';
        const edge = rewind ? C.rewind : 'rgba(255,255,255,.45)';
        out += `<rect x="${X + 20}" y="${ry}" width="${CW - 40}" height="${rowH}" rx="${RI}" fill="${bg}" stroke="${edge}"/>`;
        fg = '#fff';
      } else if (style === 'lined' && i === 0) {
        out += `<line x1="${X + 20}" y1="${ry + rowH}" x2="${X + CW - 20}" y2="${ry + rowH}" stroke="${C.line}"/>`;
      }
      const pad = style === 'glass' ? 12 : 0;
      const size = style === 'compact' ? 10.5 : 12;
      out += text(X + 20 + pad, mid, String(i + 2), { size, weight: 700, fill: fg, anchor: 'start' });
      let nx = X + 36 + pad;
      if (it.level) {
        const [bg, lvInk] = C.danger[it.level];
        out += `<rect x="${nx}" y="${mid - 11}" width="15" height="15" rx="4" fill="${bg}"/>${text(nx + 7.5, mid, it.value, { size: 9, weight: 800, fill: lvInk })}`;
        nx += 22;
      }
      out += text(nx, mid, it.name, { size, weight: 600, fill: style === 'compact' && ink === C.ink ? C.inkFaint : fg, anchor: 'start' });
      const vx = X + CW - 20 - pad;
      const value = it.level ? it.step : it.value;
      out += text(vx, mid, value, { size: it.level ? 9.5 : style === 'compact' ? 11.5 : 14, weight: 700, fill: fg, anchor: 'end', display: !it.level });
      if (!rewind && style !== 'compact') out += dots(vx - (it.level ? 70 : 58), mid - 4, fg, style === 'glass' ? 'rgba(255,255,255,.35)' : '#b9c7de', i === 0 ? 3 : 2, 2);
      return out;
    })
    .join('');
}

/** A thin edge arrow (TileArrows.svelte): more periods to the left. */
function arrow(y, ink) {
  return `<path d="M${X + CW - 12},${y - 6} l6,6 -6,6" fill="none" stroke="${ink}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity=".75"/>`;
}

/** The "certified" rosette (BadgeCertified.svelte): ten scallops, white check mark. */
function rosette(cx, cy, size = 18) {
  const k = size / 24;
  const points = [];
  for (let i = 0; i < 120; i++) {
    const a = (i / 120) * 2 * Math.PI;
    const r = 9.3 + 1.2 * Math.cos(10 * a);
    points.push(`${(cx + (r * Math.sin(a)) * k).toFixed(1)} ${(cy - (r * Math.cos(a)) * k).toFixed(1)}`);
  }
  const p = (dx, dy) => `${(cx + (dx - 12) * k).toFixed(1)} ${(cy + (dy - 12) * k).toFixed(1)}`;
  return `<path d="M${points.join('L')}Z" fill="${C.verified}"/><path d="M${p(7.7, 12.3)} L${p(10.6, 15.1)} L${p(16.3, 9.3)}" fill="none" stroke="#fff" stroke-width="${(2.3 * k).toFixed(2)}" stroke-linecap="round" stroke-linejoin="round"/>`;
}

/** The small yellow danger sign of `danger_sign`, or the rising sun of `sunrise`, at (x, y) top left. */
function emblem(style, x, y, size) {
  const k = size / 24;
  const p = (dx, dy) => `${(x + dx * k).toFixed(1)} ${(y + dy * k).toFixed(1)}`;
  if (style === 'danger_sign') {
    return `<path d="M${p(12, 2.6)} L${p(22.4, 20.8)} L${p(1.6, 20.8)}Z" fill="#ffd400" stroke="#111" stroke-width="${(1.6 * k).toFixed(2)}" stroke-linejoin="round"/><path d="M${p(12, 9.2)} L${p(12, 14.8)} M${p(12, 17.4)} L${p(12, 17.7)}" stroke="#111" stroke-width="${(2.4 * k).toFixed(2)}" stroke-linecap="round"/>`;
  }
  return `<path d="M${p(6.2, 18.5)} A${(5.8 * k).toFixed(1)} ${(5.8 * k).toFixed(1)} 0 0 1 ${p(17.8, 18.5)}Z" fill="#ffd166"/><path d="M${p(12, 4.5)} L${p(12, 6.7)} M${p(5, 8.2)} L${p(6.5, 9.7)} M${p(19, 8.2)} L${p(17.5, 9.7)} M${p(2.5, 18.5)} L${p(21.5, 18.5)}" stroke="#ffd166" stroke-width="${(2 * k).toFixed(2)}" stroke-linecap="round"/>`;
}

/**
 * Editorial title of a `full` tile (TileTitleStyled.svelte): `danger_sign`
 * = a small capital line with the danger sign, then the strong word large;
 * `sunrise` = the word large, white warming to gold. Sora 800.
 * Returns the markup and the right end of the large word (for the rosette).
 */
function editorialTitle(style, small, large) {
  const x = X + 20;
  let out = '';
  let y = Y + 38;
  let fill = '#fff';
  if (small) {
    out += emblem(style, x, Y + 13, 12);
    out += text(x + 16, Y + 23, small.toUpperCase(), { size: 8.5, weight: 700, fill: '#fff', anchor: 'start' }).replace('<text ', '<text letter-spacing="1.3" ');
    y = Y + 48;
  } else {
    const id = `sunrise${++uid}`;
    out += `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff"/><stop offset=".6" stop-color="#ffd166"/><stop offset="1" stop-color="#fb8500"/></linearGradient></defs>`;
    fill = `url(#${id})`;
  }
  out += text(x, y, large, { size: 25, weight: 800, fill, anchor: 'start', display: true });
  return { out, end: x + large.length * 14.6, y };
}

function caption(s, planned) {
  const tag = planned ? `  ·  PLANNED` : '';
  return text(W / 2, H - 10, s + tag, {
    size: 10,
    weight: 600,
    fill: planned ? C.planned : C.inkFaint,
  });
}

function svg(body, label) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(label)}">
<rect width="${W}" height="${H}" rx="14" fill="${C.page}"/>
${body}
</svg>
`;
}

// ------------------------------------------------------------- tiles
/**
 * One mockup. `format`: full | banner | compact | solo; `scope`: ranking | station;
 * `visual`: scene | photo | webcam; `kind`: live | season; `badge`:
 * webcam | stale | undefined; `planned`: grey caption tag.
 */
/**
 * A `solo` tile of the station page (TileSolo.svelte), the same height for
 * all: title on the left and time badge on the right, the resort's value,
 * its sentence (`verdicts`, two lines at most), the reliability dots alone,
 * the thin arrow of the next period, centred on the height, and the share
 * button at the bottom right, left of the arrow column. Effect
 * `snow` at steady snow: flakes on three depths. `scale`: the special tile
 * of an official scale: level colour, number with "/5" and step name
 * beside it, sentence (the gauge is in the expanded tile).
 */
function solo(scale) {
  const h = 172;
  const [bg, ink] = scale ? C.danger[4] : [C.surface, C.ink];
  let body = card(h);
  if (scale) {
    body += `<rect x="${X}" y="${Y}" width="${CW}" height="${h}" rx="${R}" fill="${bg}"/>`;
  } else {
    // Effect `snow`: flakes on three depths (far ones small and faint).
    body += [[120, 30, 1.2, 0.3], [220, 40, 2.6, 0.6], [252, 70, 1.4, 0.35], [196, 96, 3.6, 0.75], [270, 118, 1.6, 0.4], [238, 150, 2.8, 0.6], [284, 52, 3.8, 0.8], [212, 132, 1.3, 0.3], [160, 140, 2.2, 0.5], [150, 66, 1.2, 0.3]]
      .map(([x, y, r, o]) => `<circle cx="${X + x - 16}" cy="${Y + y}" r="${r}" fill="#3876be" opacity="${o}"/>`)
      .join('');
  }
  body += text(X + 22, Y + 30, scale ? "⚠  Risque d'avalanche" : '❄  Chutes de neige', { size: 13.5, weight: 700, fill: ink, anchor: 'start' });
  if (scale) body += rosette(X + 180, Y + 26, 13);
  body += ticket(X + CW - 16 - (12 + TODAY.day.length * 6), Y + 17, TODAY, false);
  if (scale) {
    // The level at the size of the other values, "/5" small after it, the
    // step name on its right (the gauge of the scale is in the expanded tile).
    body += text(X + 22, Y + 84, '4', { size: 38, fill: ink, anchor: 'start', display: true });
    body += text(X + 46, Y + 84, '/5', { size: 17, weight: 700, fill: ink, anchor: 'start' });
    body += text(X + 68, Y + 77, 'FORT', { size: 17, weight: 700, fill: ink, anchor: 'start' });
    // The sentence of the level (step `verdict`): the official advice condensed.
    body += text(X + 22, Y + 108, 'Hors-piste très déconseillé : restez sur', { size: 12.5, weight: 650, fill: ink, anchor: 'start' });
    body += text(X + 22, Y + 124, 'les pistes.', { size: 12.5, weight: 650, fill: ink, anchor: 'start' });
  } else {
    body += text(X + 22, Y + 84, '12 cm', { size: 38, fill: ink, anchor: 'start', display: true });
    body += text(X + 22, Y + 108, 'Une belle couche de fraîche.', { size: 12.5, weight: 650, fill: ink, anchor: 'start' });
  }
  body += [0, 1, 2].map((d) => `<circle cx="${X + 25 + d * 9}" cy="${Y + 150}" r="3" fill="${scale ? ink : C.probHigh}"/>`).join('');
  body += `<path d="M${X + CW - 16},${Y + h / 2 - 6} l6,6 -6,6" fill="none" stroke="${ink}" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" opacity=".6"/>`;
  // The share button, bottom right, just left of the arrow column: the
  // share icon alone, in the text colour.
  const sx = X + CW - 26 - 16;
  const sy = Y + h - 6 - 16;
  body += `<g transform="translate(${sx - 8.5} ${sy - 8.5}) scale(.708)" opacity=".75" fill="none" stroke="${ink}" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12"/><path d="m7.5 7.5 4.5-4.5 4.5 4.5"/><path d="M6 11H5a1.5 1.5 0 0 0-1.5 1.5v7A1.5 1.5 0 0 0 5 21h14a1.5 1.5 0 0 0 1.5-1.5v-7A1.5 1.5 0 0 0 19 11h-1"/></g>`;
  return body;
}

function tile({ format = 'banner', visual = 'scene', kind = 'live', badge: corner, time = TODAY, planned = false, display = 'percent', titleStyle = null }) {
  const rewind = kind === 'season';
  const scale = display === 'scale'; // avalanche danger: certified, levels in colour
  if (format === 'solo') return solo(scale);
  const items = rewind ? REWIND : scale ? AVALANCHE : LIVE;
  const title = rewind ? 'Le plus de neige' : scale ? AVALANCHE_TITLE : TITLE;
  const clip = `c${++uid}`;
  // Same proportions as the site: one compact tile is as tall as a solo
  // tile; two compact tiles and the gap make one full or banner tile; the
  // image band of a banner holds the head and the leader.
  const cardH = format === 'compact' ? 140 : 292;
  const imageH = 202; // --tile-banner-h: the card less two 3rem rows
  let body = card(cardH);
  const clipPath = format === 'full' ? rounded(X, Y, CW, cardH, R) : topRounded(X, Y, CW, imageH, R);
  body += `<defs><clipPath id="${clip}"><path d="${clipPath}"/></clipPath></defs>`;
  const onImage = format !== 'compact';
  // A compact tile of a scale KPI is filled with the leader's level.
  const filled = format === 'compact' && scale;
  const [fillBg, fillInk] = filled ? C.danger[items[0].level] : [null, null];
  if (filled) body += `<rect x="${X}" y="${Y}" width="${CW}" height="${cardH}" rx="${R}" fill="${fillBg}"/>`;

  /** The image under its shade (darker behind the head and the values). */
  const image = (h) => {
    let out = IMAGES[visual](Y, h, clip);
    out += `<defs><linearGradient id="${clip}g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#030c1e" stop-opacity=".4"/><stop offset=".3" stop-color="#030c1e" stop-opacity="0"/><stop offset=".62" stop-color="#030c1e" stop-opacity=".45"/><stop offset="1" stop-color="#030c1e" stop-opacity=".85"/></linearGradient></defs>`;
    out += `<path d="${format === 'full' ? rounded(X, Y, CW, h, R) : topRounded(X, Y, CW, h, R)}" fill="url(#${clip}g)"/>`;
    return out;
  };

  /** Head: the title on the left (the rosette after it), the badges stacked on the right. */
  const head = (ink) => {
    let out = '';
    // A styled title: editorial on `full`, led by its emblem on `banner`.
    let rosetteAt = [X + 20 + title.length * 7.6 + 12, Y + 24];
    if (titleStyle && format === 'full') {
      const split = titleStyle === 'danger_sign' ? ["Risque d'", 'Avalanche'] : ['', title];
      const styled = editorialTitle(titleStyle, split[0], split[1]);
      out += styled.out;
      rosetteAt = [styled.end + 10, styled.y - 16];
    } else if (titleStyle) {
      out += emblem(titleStyle, X + 20, Y + 16, 15);
      out += text(X + 40, Y + 28, title, { size: 13.5, fill: ink, anchor: 'start', display: true });
      rosetteAt = [X + 40 + title.length * 7.6 + 12, Y + 24];
    } else out += text(X + 20, Y + 28, title, { size: 13.5, fill: rewind && !onImage ? C.rewindInk : ink, anchor: 'start', display: true });
    if (scale) out += rosette(rosetteAt[0], rosetteAt[1], 14);
    const right = X + CW - 14;
    let y = Y + 15;
    if (!rewind) {
      const tx = right - (12 + time.day.length * 6);
      out += ticket(tx, y, time, onImage);
      // Values of an earlier refresh: an orange clock left of the time badge.
      if (corner === 'stale') out += `<g fill="none" stroke="${C.staleMark}" stroke-width="1.5"><circle cx="${tx - 10}" cy="${y + 8.5}" r="5.5"/><path d="M${tx - 10},${y + 5.5} v3.2 l2.2,1.2"/></g>`;
      y += 23;
    }
    const at = (label, options) => badge(right - (18 + label.length * 6.4 + (options.dot ? 10 : 0) + (options.icon ? 14 : 0)), y, label, options);
    if (rewind) out += at('REWIND 25/26', { bg: C.rewind, icon: 'rewind' });
    if (corner === 'webcam') out += at('LIVE', { bg: C.live, dot: true, icon: 'webcam' });
    return out;
  };

  if (format === 'compact') {
    const ink = filled ? fillInk : C.ink;
    body += head(ink);
    body += lead(Y + 86, items[0], { ink, empty: filled ? 'rgba(255,255,255,.35)' : '#b9c7de', size: 32, rewind, filled });
    body += podiumRows(Y + 98, items.slice(1), { style: 'compact', ink, empty: '#b9c7de', rewind });
    body += arrow(Y + cardH / 2, ink);
  } else if (format === 'full') {
    body += image(cardH);
    body += head('#fff');
    body += lead(Y + 192, items[0], { ink: '#fff', empty: 'rgba(255,255,255,.35)', rewind });
    body += podiumRows(Y + 208, items.slice(1), { style: 'glass', ink: '#fff', empty: 'rgba(255,255,255,.35)', rewind });
    body += arrow(Y + cardH / 2, '#fff');
  } else {
    body += image(imageH);
    // The edge of a styled banner: hazard stripes or a dawn gradient.
    if (titleStyle === 'danger_sign') {
      const id = `edge${++uid}`;
      body += `<defs><pattern id="${id}" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="5" height="10" fill="#ffd400"/><rect x="5" width="5" height="10" fill="#111"/></pattern></defs><rect x="${X}" y="${Y + imageH - 4}" width="${CW}" height="4" fill="url(#${id})"/>`;
    } else if (titleStyle === 'sunrise') {
      const id = `edge${++uid}`;
      body += `<defs><linearGradient id="${id}"><stop offset="0" stop-color="#fb8500"/><stop offset=".5" stop-color="#ffd166"/><stop offset="1" stop-color="#1d4ed8"/></linearGradient></defs><rect x="${X}" y="${Y + imageH - 4}" width="${CW}" height="4" fill="url(#${id})"/>`;
    }
    body += head('#fff');
    body += lead(Y + imageH - 16, items[0], { ink: '#fff', empty: 'rgba(255,255,255,.35)', rewind });
    body += podiumRows(Y + imageH + 7, items.slice(1), { style: 'lined', ink: C.ink, empty: '#b9c7de', rewind });
    body += arrow(Y + cardH / 2, '#fff');
  }
  return body;
}

// ------------------------------------------------------------- files
const FILES = {
  banner: [{}, 'format: banner · visual: scene · kind: live'],
  full: [{ format: 'full', visual: 'photo' }, 'format: full · visual: photo'],
  compact: [{ format: 'compact' }, 'format: compact (no image)'],
  'visual-photo': [{ visual: 'photo' }, 'visual: photo'],
  'visual-webcam': [{ visual: 'webcam', planned: true }, 'visual: webcam', true],
  'scope-station': [{ scope: 'station', format: 'solo' }, 'scope: station · format: solo'],
  'solo-scale': [{ scope: 'station', format: 'solo', display: 'scale' }, 'format: solo · display: scale'],
  rewind: [{ kind: 'season' }, 'kind: season (Rewind)'],
  'badge-time': [{ time: TOMORROW }, 'time badge: tomorrow (its colour)'],
  'badge-webcam': [{ visual: 'photo', badge: 'webcam' }, 'webcam rule: LIVE badge'],
  'badge-stale': [{ badge: 'stale' }, 'stale values: an orange clock left of the time badge'],
  'display-scale': [{ format: 'full', display: 'scale' }, 'display: scale · certified (full)'],
  'title-sunrise': [{ format: 'full', visual: 'photo', titleStyle: 'sunrise' }, 'title_style: sunrise (full)'],
  'title-danger-sign': [{ format: 'full', visual: 'photo', display: 'scale', titleStyle: 'danger_sign' }, 'title_style: danger_sign (full)'],
  'title-banner-edge': [{ format: 'banner', visual: 'photo', display: 'scale', titleStyle: 'danger_sign' }, 'title_style: danger_sign (banner)'],
  'display-scale-compact': [{ format: 'compact', display: 'scale' }, 'display: scale · certified (compact)'],
};

for (const [name, [options, label, planned]] of Object.entries(FILES)) {
  uid = 0;
  const body = tile(options) + caption(label, planned);
  writeFileSync(join(OUT, `${name}.svg`), svg(body, label));
}
console.log(`wrote ${Object.keys(FILES).length} mockups to ${OUT}`);
