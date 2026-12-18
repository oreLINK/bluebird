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
  staleBg: '#fff1d6',
  staleInk: '#7a4b00',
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
  { name: 'Cauterets', value: '5', share: 1, level: 5 },
  { name: 'Gourette', value: '4', share: 0.8, level: 4 },
  { name: 'Peyragudes', value: '3', share: 0.6, level: 3 },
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
const RI = 14; // odds button radius (--radius-m, scaled)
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
/** Illustration (`visual: scene`): flat ridges and snow, like BannerArt.svelte. */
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
function helpButton(x, y, onImage) {
  const fill = onImage ? 'rgba(255,255,255,.24)' : C.pillBg;
  const ink = onImage ? '#fff' : C.pillInk;
  return `<circle cx="${x}" cy="${y}" r="13" fill="${fill}" stroke="${onImage ? 'rgba(255,255,255,.6)' : C.pillBorder}"/>${text(x, y + 4, '?', { size: 12, weight: 700, fill: ink })}`;
}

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
 * Time badge (TimeBadge.svelte) of a whole-day tile: the short day label in
 * the dark colour of the day (88 % over the card, 80 % on an image), white
 * text. Moments ("Dem. | Matin") add a soft second cell, not drawn here.
 */
function ticket(x, y, { day, color }, onImage) {
  const w = 12 + day.length * 6;
  return `<g><rect x="${x}" y="${y}" width="${w}" height="17" rx="4" fill="${color}" opacity="${onImage ? 0.8 : 0.88}"/>
  ${text(x + 6, y + 12, day, { size: 8.5, weight: 800, fill: '#fff', anchor: 'start' })}</g>`;
}

/** The three best stations as odds buttons, with their bars. */
function odds(y, items, { compact = false, rewind = false, overlay = false } = {}) {
  const boxH = compact ? 40 : 54;
  // Glass buttons; white glass on an image (full tiles); solid red for a Rewind.
  const bg = rewind ? C.rewind : overlay ? 'rgba(255,255,255,.2)' : C.pillBg;
  const border = rewind ? C.rewind : overlay ? 'rgba(255,255,255,.45)' : C.glassEdge;
  const ink = rewind || overlay ? '#fff' : C.pillInk;
  const bar = rewind ? C.rewind : C.probHigh;
  return items
    .map((it, i) => {
      const x = X + 16 + i * 88;
      if (it.level) return scaleOdds(x, y, it, boxH, compact);
      const dots = rewind
        ? ''
        : [0, 1, 2]
            .map((d) => `<circle cx="${x + 34 + d * 6}" cy="${y + boxH - 7}" r="2" fill="${d < 2 || i === 0 ? ink : overlay ? 'rgba(255,255,255,.35)' : '#9fb6d3'}"/>`)
            .join('');
      const name = text(x + 40, y + (compact ? 13 : 16), it.name, { size: 9.5, weight: 500, fill: ink });
      const value = text(x + 40, y + (compact ? 29 : 36), it.value, { size: compact ? 14 : 17, fill: ink, display: true });
      const trackFill = overlay ? 'rgba(255,255,255,.35)' : C.track;
      return `<rect x="${x}" y="${y}" width="80" height="${boxH}" rx="${RI}" fill="${bg}" stroke="${border}"/>${name}${value}${dots}
      <rect x="${x + 6}" y="${y + boxH + 7}" width="68" height="3" rx="1.5" fill="${trackFill}"/>
      <rect x="${x + 6}" y="${y + boxH + 7}" width="${68 * it.share}" height="3" rx="1.5" fill="${overlay ? '#fff' : bar}"/>`;
    })
    .join('');
}

/**
 * One odds button of a `scale` display: filled with the colour of the level
 * (`data-scale`), level 5 a red and black checkerboard with the number
 * outlined and the name and dots on a dark plate.
 */
function scaleOdds(x, y, it, boxH, compact) {
  const [bg, ink] = C.danger[it.level];
  const five = it.level === 5;
  const id = `k${++uid}`;
  const fill = five ? `url(#${id})` : bg;
  const pattern = five
    ? `<defs><pattern id="${id}" width="12" height="12" patternUnits="userSpaceOnUse"><rect width="12" height="12" fill="${bg}"/><rect width="6" height="6" fill="${C.danger5Alt}"/><rect x="6" y="6" width="6" height="6" fill="${C.danger5Alt}"/></pattern></defs>`
    : '';
  const nameY = y + (compact ? 13 : 16);
  const valueY = y + (compact ? 27 : 36);
  const plate = five
    ? `<rect x="${x + 12}" y="${nameY - 10}" width="56" height="13" rx="4" fill="${C.danger5Alt}" opacity=".84"/>${compact ? '' : `<rect x="${x + 27}" y="${y + boxH - 12}" width="26" height="10" rx="5" fill="${C.danger5Alt}" opacity=".84"/>`}`
    : '';
  const outline = five ? ` stroke="${C.danger5Alt}" stroke-width="3" paint-order="stroke"` : '';
  const value = `<text x="${x + 40}" y="${valueY}" font-family="${DISPLAY}" font-size="${compact ? 14 : 18}" font-weight="700" fill="${ink}" text-anchor="middle"${outline}>${esc(it.value)}</text>`;
  const dots = [0, 1, 2].map((d) => `<circle cx="${x + 34 + d * 6}" cy="${y + boxH - 7}" r="2" fill="${ink}"/>`).join('');
  return `${pattern}<rect x="${x}" y="${y}" width="80" height="${boxH}" rx="${RI}" fill="${fill}" stroke="${five ? C.danger5Alt : bg}"/>${plate}
  ${text(x + 40, nameY, it.name, { size: 9.5, weight: 600, fill: ink })}${value}${dots}
  <rect x="${x + 6}" y="${y + boxH + 7}" width="68" height="3" rx="1.5" fill="rgba(255,255,255,.35)"/>
  <rect x="${x + 6}" y="${y + boxH + 7}" width="${68 * it.share}" height="3" rx="1.5" fill="${bg}"/>`;
}

/** The "certified" rosette (CertifiedBadge.svelte): ten scallops, white check mark. */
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

/**
 * Styled title `danger_sign` (StyledTitle.svelte): a yellow danger sign tilted
 * by -4deg, black Oswald capitals on two lines, two bolts. Drawn in a fallback
 * face where the viewer lacks Oswald.
 */
function dangerSignTitle(y, small, large) {
  const cx = X + CW / 2;
  const face = "Oswald, 'Arial Narrow', 'Helvetica Neue', Arial, sans-serif";
  return `<g transform="rotate(-4 ${cx} ${y})">
    <rect x="${cx - 74}" y="${y - 34}" width="148" height="56" rx="5" fill="#ffd400" stroke="#111" stroke-width="2.5"/>
    <circle cx="${cx - 66}" cy="${y - 27}" r="2.2" fill="#3a3f47"/><circle cx="${cx + 66}" cy="${y - 27}" r="2.2" fill="#3a3f47"/>
    <text x="${cx}" y="${y - 16}" font-family="${face}" font-weight="700" font-size="10" letter-spacing="1" fill="#111" text-anchor="middle">${esc(small)}</text>
    <text x="${cx}" y="${y + 13}" font-family="${face}" font-weight="700" font-size="25" fill="#111" text-anchor="middle">${esc(large)}</text>
  </g>`;
}

function seeAll(y, onImage = false) {
  const line = onImage ? 'rgba(255,255,255,.3)' : C.line;
  return `<line x1="${X + 14}" y1="${y}" x2="${X + CW - 14}" y2="${y}" stroke="${line}"/>
  ${text(X + CW / 2, y + 21, 'Voir les 18 stations  ⌄', { size: 11, weight: 700, fill: onImage ? '#fff' : C.link })}`;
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
 * `visual`: scene | photo | webcam; `kind`: live | historical; `badge`:
 * webcam | stale | undefined; `planned`: grey caption tag.
 */
/**
 * Styled title `sunrise` (StyledTitle.svelte): Righteous with three warm
 * stacked shadows, a sun behind the word. Drawn in a fallback face where the
 * viewer lacks Righteous.
 */
function sunriseTitle(y, title) {
  const id = `sun${++uid}`;
  const face = "Righteous, Sora, 'Segoe UI', Helvetica, Arial, sans-serif";
  const layer = (dx, fill) => `<text x="${X + CW / 2 + dx}" y="${y + dx}" font-family="${face}" font-size="27" fill="${fill}" text-anchor="middle">${esc(title)}</text>`;
  return `<defs><radialGradient id="${id}"><stop offset=".26" stop-color="#fffbe6"/><stop offset=".42" stop-color="#ffd166"/><stop offset=".6" stop-color="#ffb703" stop-opacity=".3"/><stop offset=".7" stop-color="#ffb703" stop-opacity="0"/></radialGradient></defs>
  <circle cx="${X + CW / 2}" cy="${y - 16}" r="40" fill="url(#${id})"/>
  ${layer(3, '#e85d04')}${layer(2, '#fb8500')}${layer(1, '#ffb703')}${layer(0, '#ffffff')}`;
}

/**
 * A `solo` tile of the station page (TileSolo.svelte), the same height for
 * all: title on the left and time badge on the right, the resort's value,
 * its sentence (`verdicts`, two lines at most), the reliability dots alone,
 * the thin arrow of the next period, centred on the height, and the share
 * button at the bottom right, left of the arrow column. Effect
 * `snow` at steady snow: flakes on three depths. `scale`: the special tile
 * of an official scale: level colour, number with "/5" and step name
 * beside it, sentence (the gauge is in the enlarged tile).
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
    // step name on its right (the gauge of the scale is in the enlarged tile).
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
  const rewind = kind === 'historical';
  const scale = display === 'scale'; // avalanche danger: certified, levels in colour
  if (format === 'solo') return solo(scale);
  const items = rewind ? REWIND : scale ? AVALANCHE : LIVE;
  const title = rewind ? 'Le plus de neige' : scale ? AVALANCHE_TITLE : TITLE;
  const titleInk = rewind ? C.rewindInk : C.ink;
  const clip = `c${++uid}`;
  // Same proportions as the site: image 13rem of a 23rem front (+ "see all"),
  // and one compact tile = half a banner tile minus half the gap.
  const cardH = format === 'compact' ? 140 : 292;
  const imageH = 150;
  let body = card(cardH);
  const clipPath = format === 'full' ? rounded(X, Y, CW, cardH, R) : topRounded(X, Y, CW, imageH, R);
  body += `<defs><clipPath id="${clip}"><path d="${clipPath}"/></clipPath></defs>`;

  /** Corner stack: time badge first (live tiles), then LIVE, Rewind or stale under it. */
  const corners = (onImage) => {
    const out = [];
    const x = X + 12;
    let y = Y + 12;
    if (!rewind) {
      out.push(ticket(x, y, time, onImage));
      y += 23;
    }
    // A certified KPI (the avalanche danger): the rosette under the time badge.
    if (scale) {
      out.push(rosette(x + 9, y + 9, 17));
      y += 23;
    }
    if (rewind) out.push(badge(x, y, 'REWIND 25/26', { bg: C.rewind, icon: 'rewind' }));
    if (corner === 'webcam') out.push(badge(x, y, 'LIVE', { bg: C.live, dot: true, icon: 'webcam' }));
    if (corner === 'stale') out.push(badge(x, y, 'Données de 06:00', { bg: C.staleBg, ink: C.staleInk, icon: 'clock' }));
    return out.join('');
  };

  if (format === 'compact') {
    // A badge row level with the "?" button, then the title, then the odds.
    body += rewind ? badge(X + 12, Y + 13, 'REWIND 25/26', { bg: C.rewind, icon: 'rewind' }) : ticket(X + 12, Y + 15, time, false);
    body += helpButton(X + CW - 22, Y + 23, false);
    body += text(X + 14, Y + 54, title, { size: 15, fill: titleInk, anchor: 'start', display: true });
    // The rosette after the time badge, on the same row (ticket width: 12 + 6 per letter).
    if (scale) body += rosette(X + 12 + (12 + time.day.length * 6) + 6 + 7.5, Y + 23.5, 15);
    body += odds(Y + 62, items, { compact: true, rewind });
    body += seeAll(Y + 114);
  } else if (format === 'full') {
    // The image runs down to the bottom of the card, under the "see all" bar.
    body += IMAGES[visual](Y, cardH, clip);
    body += `<defs><linearGradient id="${clip}g" x1="0" y1="0" x2="0" y2="1"><stop offset=".28" stop-color="#050b1e" stop-opacity="0"/><stop offset=".68" stop-color="#050b1e" stop-opacity=".62"/><stop offset="1" stop-color="#050b1e" stop-opacity=".88"/></linearGradient></defs>`;
    body += `<path d="${rounded(X, Y, CW, cardH, R)}" fill="url(#${clip}g)"/>`;
    body += helpButton(X + CW - 24, Y + 24, true) + corners(true);
    body += titleStyle === 'sunrise'
      ? sunriseTitle(Y + 164, title)
      : titleStyle === 'danger_sign'
        ? dangerSignTitle(Y + 150, "RISQUE D'", 'AVALANCHE')
        : text(X + CW / 2, Y + 162, title, { size: 17, fill: '#fff', display: true });
    body += odds(Y + 176, items, { rewind, overlay: true });
    body += seeAll(Y + 258, true);
  } else {
    body += IMAGES[visual](Y, imageH, clip);
    body += helpButton(X + CW - 24, Y + 24, true) + corners(true);
    body += text(X + CW / 2, Y + 178, title, { size: 16, fill: titleInk, display: true });
    body += odds(Y + 188, items, { rewind });
    body += seeAll(Y + 258);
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
  rewind: [{ kind: 'historical' }, 'kind: historical (Rewind)'],
  'badge-time': [{ time: TOMORROW }, 'time badge: tomorrow (its colour)'],
  'badge-webcam': [{ visual: 'photo', badge: 'webcam' }, 'webcam rule: LIVE badge'],
  'badge-stale': [{ badge: 'stale' }, 'stale values: "data from" badge'],
  'display-scale': [{ format: 'full', display: 'scale' }, 'display: scale · certified (full)'],
  'title-sunrise': [{ format: 'full', visual: 'photo', titleStyle: 'sunrise' }, 'title_style: sunrise (full)'],
  'title-danger-sign': [{ format: 'full', visual: 'photo', display: 'scale', titleStyle: 'danger_sign' }, 'title_style: danger_sign (full)'],
  'display-scale-compact': [{ format: 'compact', display: 'scale' }, 'display: scale · certified (compact)'],
};

for (const [name, [options, label, planned]] of Object.entries(FILES)) {
  uid = 0;
  const body = tile(options) + caption(label, planned);
  writeFileSync(join(OUT, `${name}.svg`), svg(body, label));
}
console.log(`wrote ${Object.keys(FILES).length} mockups to ${OUT}`);
