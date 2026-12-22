/**
 * Draws the share image of a solo tile on a canvas (TILES.md §2), on the
 * device: nothing is sent anywhere. Layout and sizes: lib/shareImage.ts.
 *
 * Colours come from the tokens computed on the tile (`host`), so the image
 * follows the appearance shown (light or dark) and the scale level of the
 * panel; texts come from the caller, in the language of the site. The
 * scene is the tile's own effect (SoloCanvas) drawn still at the tile's
 * proportions and scaled (`SCENE_SCALE`), the overcast sky of the snow
 * painted here (it is CSS on the tile). Icons, the rosette and the logo
 * mark are the site's own components, rendered off screen and drawn as
 * images with their colours resolved.
 */
import { flushSync, mount, unmount } from 'svelte';
import BadgeCertified from '../parts/BadgeCertified.svelte';
import Icon from '../../components/Icon.svelte';
import AppLogoMark from '../../components/AppLogoMark.svelte';
import {
  SCENE_SCALE,
  SHARE_LAYOUTS,
  type ShareFormat,
  type ShareLayout,
  cssGradient,
  cssShadow,
  fitSize,
  gradientLine,
  luminance,
  sceneBox,
  wrapLines,
} from '../../lib/shareImage';
import type { DayPhase } from '../../lib/timeOfDay';
import { fade, mix, rgbaOf } from './tileSoloColour';
import { SoloCanvas, isSceneKind, paintsSky, sceneColours, sceneOf } from './tileSoloScene';
import { backdropOf, luminance as inkLuminance, pickInk } from './tileSoloInk';

/** Everything the image shows, already in the language of the site. */
export interface ShareContent {
  format: ShareFormat;
  station: string;
  massif: string;
  title: string;
  /** Icon of the tile (config/tiles.yaml `icon`), if any. */
  icon?: string | null;
  certified: boolean;
  /** The value: its figures and its unit ("22", "cm"); a scale level: "4", "/5". */
  value: { number: string; unit: string };
  /** A scale level: its name ("Fort"), drawn in a pill of the level's colour. */
  step?: string | null;
  /**
   * A band with a medal tone (a Millésime cru): its name, drawn on its medal
   * beside the value, the value in the band's metal (tokens read on the
   * tile, whose `data-band` sets them), as on the solo tile.
   */
  band?: { tone: string; name: string } | null;
  verdict: string;
  /** Day cell: the exact date ("Sam. 16 janv."), coloured as the day (`when`). */
  day: { text: string; when: string };
  /** Moment cell, for a time slot: its name and tone ("Matin", morning). */
  moment?: { text: string; tone: string; icon: string } | null;
  /** Reliability: 1 to 3 dots and its text ("Fiabilité élevée"). */
  reliability?: { dots: number; text: string } | null;
  address: string;
  /** Sources lines, longest first (`sourceLines`): the first one that fits is drawn. */
  sources: string[];
  /** Effect of the tile and its strength; `scale` for an official scale level. */
  effect: { kind: string; strength: number | null };
  scale: boolean;
  phase: DayPhase;
}

/** The tokens the image reads, from the tile (light or dark, scale level). */
function tokensOf(host: HTMLElement) {
  const style = getComputedStyle(host);
  const get = (name: string, fallback = '#ffffff') => style.getPropertyValue(`--${name}`).trim() || fallback;
  return { get, style };
}

/** A sans-serif CSS font shorthand for the canvas. */
const font = (weight: number | string, size: number, family: string) => `${weight} ${Math.round(size)}px ${family}`;

/** Letter spacing on the canvas, where supported (Chrome, Safari 18). */
function track(ctx: CanvasRenderingContext2D, em: number, size: number) {
  if ('letterSpacing' in ctx) (ctx as { letterSpacing: string }).letterSpacing = `${(em * size).toFixed(2)}px`;
}

/**
 * An SVG of the page as an image: a copy whose colours are those computed
 * on the original (tokens, `currentColor`), `size` px square.
 */
async function svgImage(svg: SVGSVGElement, size: number): Promise<HTMLImageElement> {
  const copy = svg.cloneNode(true) as SVGSVGElement;
  const from = [svg, ...svg.querySelectorAll('*')];
  const to = [copy, ...copy.querySelectorAll('*')];
  from.forEach((element, i) => {
    const target = to[i];
    if (!(target instanceof SVGElement)) return;
    const computed = getComputedStyle(element);
    for (const property of ['fill', 'stroke', 'stop-color', 'opacity', 'stroke-width']) {
      const value = computed.getPropertyValue(property);
      if (value) target.style.setProperty(property, /currentcolor/i.test(value) ? computed.color : value);
    }
  });
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  copy.setAttribute('width', String(size));
  copy.setAttribute('height', String(size));
  copy.removeAttribute('class');
  const image = new Image(size, size);
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(new XMLSerializer().serializeToString(copy))}`;
  await image.decode();
  return image;
}

/**
 * Renders a component off screen inside `host` (so it reads the same
 * tokens), in the text colour `colour`, and returns its SVG as an image.
 */
async function componentImage(
  host: HTMLElement,
  colour: string,
  size: number,
  render: (target: HTMLElement) => ReturnType<typeof mount>,
): Promise<HTMLImageElement | null> {
  const box = document.createElement('span');
  box.setAttribute('aria-hidden', 'true');
  box.style.cssText = `position:absolute;left:0;top:0;width:${size}px;height:${size}px;overflow:hidden;visibility:hidden;pointer-events:none;color:${colour}`;
  host.append(box);
  const app = render(box);
  try {
    flushSync();
    const svg = box.querySelector('svg');
    return svg ? await svgImage(svg, size) : null;
  } catch {
    return null;
  } finally {
    void unmount(app);
    box.remove();
  }
}

const iconImage = (host: HTMLElement, name: string, colour: string, size: number) =>
  componentImage(host, colour, size, (target) => mount(Icon, { target, props: { name, size } }));

/** The overcast sky, clouds and haze of the snow (CSS on the tile: TileSoloEffect.svelte). */
function drawOvercast(ctx: CanvasRenderingContext2D, w: number, h: number, sky: number, overcast: string, cloud: string) {
  if (sky <= 0.01) return;
  ctx.save();
  ctx.globalAlpha = sky;
  const top = ctx.createLinearGradient(0, 0, 0, h * 0.8);
  top.addColorStop(0, overcast);
  top.addColorStop(1, fade(overcast, 0));
  ctx.fillStyle = top;
  ctx.fillRect(0, 0, w, h);
  ctx.globalAlpha = sky * 0.7;
  const haze = ctx.createLinearGradient(0, h, 0, h * 0.5);
  haze.addColorStop(0, overcast);
  haze.addColorStop(1, fade(overcast, 0));
  ctx.fillStyle = haze;
  ctx.fillRect(0, h * 0.5, w, h * 0.5);
  // Low clouds: soft lobes along the top edge.
  const lobes: [number, number, number, number, number][] = [
    [0.05, -0.05, 0.34, 0.2, 0.9],
    [0.3, -0.08, 0.3, 0.18, 0.8],
    [0.55, -0.06, 0.32, 0.2, 0.75],
    [0.8, -0.05, 0.34, 0.2, 0.85],
    [1.02, -0.02, 0.28, 0.17, 0.8],
  ];
  for (const [x, y, rx, ry, alpha] of lobes) {
    ctx.globalAlpha = sky * alpha;
    ctx.save();
    ctx.translate(x * w, y * h + ry * h);
    ctx.scale(1, ry / rx);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, rx * w);
    g.addColorStop(0, cloud);
    g.addColorStop(1, fade(cloud, 0));
    ctx.fillStyle = g;
    ctx.fillRect(-rx * w, -rx * w, 2 * rx * w, 2 * rx * w);
    ctx.restore();
  }
  ctx.restore();
}

/** The tile's effect, still, at the tile's proportions, scaled to the band. */
function sceneCanvas(host: HTMLElement, content: ShareContent): HTMLCanvasElement | null {
  const { kind, strength } = content.effect;
  if (!isSceneKind(kind)) return null;
  const box = sceneBox(content.format);
  const canvas = document.createElement('canvas');
  const painter = new SoloCanvas(canvas);
  const { get } = tokensOf(host);
  painter.colours = sceneColours((name) => get(`solo-${name}`), kind);
  painter.scene = sceneOf(kind, strength);
  painter.resize(box.width, box.height, SCENE_SCALE);
  painter.draw();
  return canvas;
}

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** A colour token, or a CSS linear gradient token painted over `box`. */
function paintOf(
  ctx: CanvasRenderingContext2D,
  value: string,
  box: { x: number; y: number; width: number; height: number },
): string | CanvasGradient {
  const gradient = cssGradient(value);
  if (!gradient) return value;
  const paint = ctx.createLinearGradient(...gradientLine(gradient.angle, box));
  for (const stop of gradient.stops) paint.addColorStop(Math.min(1, Math.max(0, stop.at)), stop.colour);
  return paint;
}

/** Sets the canvas shadow from a CSS shadow token, its lengths times `scale`. */
function applyShadow(ctx: CanvasRenderingContext2D, value: string, scale: number) {
  const shadow = cssShadow(value);
  if (!shadow) return;
  ctx.shadowColor = shadow.colour;
  ctx.shadowOffsetX = shadow.x * scale;
  ctx.shadowOffsetY = shadow.y * scale;
  ctx.shadowBlur = shadow.blur * scale;
}

/** Draws the image and returns it as a PNG. */
export async function renderShare(host: HTMLElement, content: ShareContent): Promise<Blob> {
  const L: ShareLayout = SHARE_LAYOUTS[content.format];
  const { get } = tokensOf(host);
  const sans = get('font-display', 'sans-serif');
  const logoFamily = get('font-logo', 'sans-serif');
  await Promise.all(
    [font(700, 100, sans), font(600, 100, sans), `italic ${font(800, 100, logoFamily)}`].map((f) =>
      document.fonts.load(f).catch(() => []),
    ),
  );

  const canvas = document.createElement('canvas');
  canvas.width = L.width;
  canvas.height = L.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('No 2D canvas');
  const W = L.width;

  // ---- Colours.
  const bg = get('bg');
  const surface = get('surface');
  const ink = get('ink');
  const soft = get('ink-soft');
  const faint = get('ink-faint');
  const line = get('line');
  const scaleBg = get('scale-bg', get('danger-4-bg'));
  const scaleInk = get('scale-ink', '#ffffff');
  // Over the scene: white in dark mode, the page ink in light mode, the
  // ink of the level over a scale colour; a soft shadow under light ink.
  let overInk = content.scale ? scaleInk : ink;
  let lightInk = luminance(rgbaOf(overInk)) > 0.5;
  let shadow = lightInk ? fade(get('scrim-solid', 'rgba(1, 6, 16, 0.85)'), 0.55) : 'transparent';

  // ---- Background, scene band and its fade into the page.
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, L.height);
  const [fadeFrom, fadeTo] = L.fade;
  if (content.scale) {
    const g = ctx.createLinearGradient(0, 0, 0, L.scene);
    g.addColorStop(0, scaleBg);
    g.addColorStop(fadeFrom / L.scene, scaleBg);
    g.addColorStop(1, bg);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, L.scene);
  } else {
    ctx.fillStyle = mix(bg, surface, 0.78);
    ctx.fillRect(0, 0, W, L.scene);
    if (content.effect.kind === 'snow') {
      ctx.save();
      ctx.scale(SCENE_SCALE, SCENE_SCALE);
      const box = sceneBox(content.format);
      drawOvercast(
        ctx,
        box.width,
        box.height,
        sceneOf('snow', content.effect.strength).sky,
        get('solo-overcast'),
        get('solo-cloud'),
      );
      ctx.restore();
    }
    const scene = sceneCanvas(host, content);
    if (scene) ctx.drawImage(scene, 0, 0, W, (scene.height / scene.width) * W);
    // Light mode over a painted sky: a veil of the page at the top, so the
    // logo and the resort read on the blue (dark ink, as on the tile).
    if (!lightInk && paintsSky(content.effect.kind)) {
      const veil = ctx.createLinearGradient(0, 0, 0, L.scene * 0.5);
      veil.addColorStop(0, fade(bg, 0.62));
      veil.addColorStop(0.6, fade(bg, 0.3));
      veil.addColorStop(1, fade(bg, 0));
      ctx.fillStyle = veil;
      ctx.fillRect(0, 0, W, L.scene * 0.5);
    }
    const g = ctx.createLinearGradient(0, fadeFrom, 0, fadeTo);
    g.addColorStop(0, fade(bg, 0));
    g.addColorStop(1, bg);
    ctx.fillStyle = g;
    ctx.fillRect(0, fadeFrom, W, fadeTo - fadeFrom + 1);
  }

  // Over a painted scene, the resort's name takes the ink that stands out on
  // the pixels under it, as the texts of the tile do (tileSoloInk.ts).
  if (!content.scale && paintsSky(content.effect.kind)) {
    const top = L.pad.top + L.logo + L.headGap;
    const height = L.station + L.massif * 1.8;
    const under = backdropOf(ctx.getImageData(L.pad.x, top, W - 2 * L.pad.x, height).data, rgbaOf(surface));
    if (under) {
      const tone = (name: string, fallback: string) => {
        const [r, g, b] = rgbaOf(get(name, fallback));
        return inkLuminance([r, g, b]);
      };
      const inks = { light: tone('solo-ink-light', '#ffffff'), dark: tone('solo-ink-dark', '#0b1530') };
      const { ink: chosen } = pickInk(under, lightInk ? 'light' : 'dark', inks);
      lightInk = chosen === 'light';
      overInk = get(lightInk ? 'solo-ink-light' : 'solo-ink-dark', lightInk ? '#ffffff' : '#0b1530');
      shadow = lightInk
        ? fade(get('scrim-solid', 'rgba(1, 6, 16, 0.85)'), 0.55)
        : fade(get('solo-ink-light', '#ffffff'), 0.7);
    }
  }

  // A medal tone: a wash of its chip from the top right corner, as on the
  // tile (`radial-gradient(130% 100% at 100% 0%, chip, transparent 70%)`).
  const band = content.band && !content.step ? content.band : null;
  if (band) {
    const chip = get('band-chip', 'transparent');
    ctx.save();
    ctx.translate(W, 0);
    ctx.scale(1.3 * W, L.height);
    const wash = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
    wash.addColorStop(0, chip);
    wash.addColorStop(0.7, fade(chip, 0));
    ctx.fillStyle = wash;
    ctx.fillRect(-1, 0, 1, 1);
    ctx.restore();
  }

  const x0 = L.pad.x;
  const maxWidth = W - 2 * L.pad.x;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';

  // ---- Top: the logo, the resort and its massif, over the scene.
  ctx.save();
  if (shadow !== 'transparent') {
    ctx.shadowColor = shadow;
    ctx.shadowBlur = 18;
    ctx.shadowOffsetY = 2;
  }
  let y = L.pad.top;
  const markColour = content.scale ? scaleInk : get('logo-frame');
  const mark = await componentImage(host, markColour, L.logo, (target) =>
    mount(AppLogoMark, { target, props: { phase: content.phase } }),
  );
  if (mark) ctx.drawImage(mark, x0, y, L.logo, L.logo);
  const wordSize = L.logo * 0.82;
  ctx.font = `italic ${font(800, wordSize, logoFamily)}`;
  track(ctx, -0.025, wordSize);
  const wordX = x0 + L.logo + L.logo * 0.22;
  const metrics = ctx.measureText('Bluebird');
  const wordBase = y + L.logo / 2 + (metrics.actualBoundingBoxAscent - metrics.actualBoundingBoxDescent) / 2;
  const blueWidth = ctx.measureText('Blue').width;
  const birdWidth = ctx.measureText('bird').width;
  const logoA = content.scale ? scaleInk : get('logo-a');
  const logoB = content.scale ? scaleInk : get('logo-b');
  const skyTone = content.scale ? scaleInk : get('sky');
  ctx.fillStyle = logoA;
  ctx.fillText('Blue', wordX, wordBase);
  const bird = ctx.createLinearGradient(wordX + blueWidth, 0, wordX + blueWidth + birdWidth, 0);
  bird.addColorStop(0.2, logoB);
  bird.addColorStop(1, skyTone);
  ctx.fillStyle = bird;
  ctx.fillText('bird', wordX + blueWidth, wordBase);
  // The underline swoosh under "bird", slanted like the italic.
  const lineY = wordBase + wordSize * 0.1;
  const thick = wordSize * 0.1;
  const left = wordX + blueWidth + wordSize * 0.06;
  const right = wordX + blueWidth + birdWidth - wordSize * 0.02;
  const slant = thick * Math.tan((18 * Math.PI) / 180);
  const swoosh = ctx.createLinearGradient(left, 0, right, 0);
  swoosh.addColorStop(0, logoB);
  swoosh.addColorStop(1, skyTone);
  ctx.fillStyle = swoosh;
  ctx.beginPath();
  ctx.moveTo(left + slant, lineY);
  ctx.lineTo(right + slant, lineY);
  ctx.lineTo(right, lineY + thick);
  ctx.lineTo(left, lineY + thick);
  ctx.closePath();
  ctx.fill();

  y += L.logo + L.headGap;
  const stationSize = fitSize(
    (size) => {
      ctx.font = font(700, size, sans);
      track(ctx, -0.025, size);
      return ctx.measureText(content.station).width;
    },
    maxWidth,
    L.station,
    Math.round(L.station * 0.6),
  );
  ctx.font = font(700, stationSize, sans);
  track(ctx, -0.025, stationSize);
  ctx.fillStyle = overInk;
  y += stationSize * 0.82;
  ctx.fillText(content.station, x0, y);
  y += L.massif * 0.6 + L.massif;
  ctx.font = font(600, L.massif, sans);
  track(ctx, 0, L.massif);
  ctx.fillStyle = fade(overInk, 0.86);
  ctx.fillText(content.massif, x0, y);
  ctx.restore();

  // ---- Bottom, on the plain background, from the bottom up.
  let bottom = L.height - L.pad.bottom;

  // Footer: the address, the sources, a thin line above.
  ctx.font = font(700, L.footer, sans);
  track(ctx, 0, L.footer);
  const addressWidth = ctx.measureText(content.address).width;
  ctx.fillStyle = soft;
  const footerBase = bottom - L.footer * 0.25;
  ctx.fillText(content.address, x0, footerBase);
  const room = maxWidth - addressWidth - 32;
  let sourceText = '';
  let sourceSize = L.footer;
  for (const candidate of content.sources) {
    ctx.font = font(400, L.footer, sans);
    if (ctx.measureText(candidate).width <= room) {
      sourceText = candidate;
      break;
    }
  }
  if (!sourceText && content.sources.length) {
    sourceText = content.sources[content.sources.length - 1] ?? '';
    sourceSize = fitSize(
      (size) => {
        ctx.font = font(400, size, sans);
        return ctx.measureText(sourceText).width;
      },
      room,
      L.footer,
      Math.round(L.footer * 0.7),
    );
  }
  if (sourceText) {
    ctx.font = font(400, sourceSize, sans);
    ctx.fillStyle = faint;
    ctx.textAlign = 'right';
    ctx.fillText(sourceText, W - L.pad.x, footerBase);
    ctx.textAlign = 'left';
  }
  bottom -= L.footer * 1.3 + 22;
  ctx.fillStyle = line;
  ctx.fillRect(x0, bottom, maxWidth, 1.5);
  bottom -= L.gap;

  // Time badge (exact date, moment) and reliability, on one row.
  const badgeH = L.badge.height;
  const badgeTop = bottom - badgeH;
  const badgeFont = L.badge.font;
  const pad = 18;
  ctx.font = font(700, badgeFont, sans);
  track(ctx, 0.02, badgeFont);
  const textMid = badgeTop + badgeH / 2;
  const dayWidth = ctx.measureText(content.day.text).width + 2 * pad;
  const momentIcon = content.moment
    ? await iconImage(host, content.moment.icon, get(`tone-${content.moment.tone}-text`), badgeFont)
    : null;
  const momentWidth = content.moment
    ? ctx.measureText(content.moment.text).width + 2 * pad + (momentIcon ? badgeFont + 8 : 0)
    : 0;
  ctx.save();
  roundRect(ctx, x0, badgeTop, dayWidth + momentWidth, badgeH, 14);
  ctx.clip();
  ctx.fillStyle = mix(surface, get(`when-${content.day.when}`, get('when-today')), 0.88);
  ctx.fillRect(x0, badgeTop, dayWidth, badgeH);
  ctx.fillStyle = get('when-ink');
  ctx.textBaseline = 'middle';
  ctx.fillText(content.day.text, x0 + pad, textMid + 1);
  if (content.moment) {
    const mx = x0 + dayWidth;
    ctx.fillStyle = mix(surface, get(`tone-${content.moment.tone}-bg`), 0.24);
    ctx.fillRect(mx, badgeTop, momentWidth, badgeH);
    let tx = mx + pad;
    if (momentIcon) {
      ctx.drawImage(momentIcon, tx, textMid - badgeFont / 2, badgeFont, badgeFont);
      tx += badgeFont + 8;
    }
    ctx.fillStyle = get(`tone-${content.moment.tone}-text`);
    ctx.fillText(content.moment.text, tx, textMid + 1);
  }
  ctx.restore();
  if (content.reliability) {
    ctx.font = font(600, L.meta, sans);
    track(ctx, 0, L.meta);
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'right';
    ctx.fillStyle = soft;
    const right = W - L.pad.x;
    ctx.fillText(content.reliability.text, right, textMid + 1);
    const textWidth = ctx.measureText(content.reliability.text).width;
    ctx.textAlign = 'left';
    const d = L.dots;
    let dx = right - textWidth - 14 - (3 * d + 2 * d * 0.5);
    for (let i = 0; i < 3; i++) {
      ctx.fillStyle = i < content.reliability.dots ? get('prob-high') : fade(ink, 0.22);
      ctx.beginPath();
      ctx.arc(dx + d / 2, textMid, d / 2, 0, Math.PI * 2);
      ctx.fill();
      dx += d * 1.5;
    }
  }
  ctx.textBaseline = 'alphabetic';
  bottom = badgeTop - L.gap - (content.format === 'post' ? 12 : 24);

  // The sentence, balanced, at most `verdictLines` lines.
  ctx.font = font(600, L.verdict, sans);
  track(ctx, 0, L.verdict);
  const lines = wrapLines(content.verdict, (text) => ctx.measureText(text).width, maxWidth, L.verdictLines);
  const lineHeight = L.verdict * 1.22;
  ctx.fillStyle = ink;
  lines.forEach((text, i) => {
    const base = bottom - (lines.length - 1 - i) * lineHeight - L.verdict * 0.28;
    ctx.fillText(text, x0, base);
  });
  bottom -= lines.length * lineHeight + L.gap;

  // The value, large, its unit (or "/5" and the level's name) beside it.
  // A band with a medal tone: the figures and the unit in the band's metal,
  // the unit at 0.3em (TileValue), the band's medal beside them
  // (BadgeMedal: 0.27 of the value's size, as 12px beside 44px on the tile).
  const unitRatio = band ? 0.3 : L.unit / L.value;
  const unitGap = content.scale || band ? 0 : 16;
  const medalText = band ? band.name.toLocaleUpperCase() : '';
  const medalOf = (size: number) => {
    const text = size * 0.27;
    ctx.font = font(700, text, sans);
    track(ctx, 0.08, text);
    const padX = text * 0.83;
    return { text, padX, width: ctx.measureText(medalText).width + 2 * padX, height: text * 1.97, gap: size * 0.32 };
  };
  const measureValue = (size: number) => {
    ctx.font = font(700, size, sans);
    track(ctx, -0.035, size);
    const number = ctx.measureText(content.value.number).width;
    ctx.font = font(600, unitRatio * size, sans);
    track(ctx, 0, size);
    const unit = content.value.unit ? ctx.measureText(content.value.unit).width + unitGap : 0;
    if (band) {
      const medal = medalOf(size);
      return number + unit + medal.gap + medal.width;
    }
    if (!content.step) return number + unit;
    ctx.font = font(700, (L.unit * size) / L.value, sans);
    return number + unit + 28 + ctx.measureText(content.step).width + 56;
  };
  const valueSize = fitSize(measureValue, maxWidth, L.value, Math.round(L.value * 0.45));
  const unitSize = unitRatio * valueSize;
  ctx.font = font(700, valueSize, sans);
  track(ctx, -0.035, valueSize);
  const figures = ctx.measureText(content.value.number);
  const valueBase = bottom;
  const capHeight = figures.actualBoundingBoxAscent;
  ctx.font = font(600, unitSize, sans);
  track(ctx, 0, unitSize);
  const unitWidth = content.value.unit ? ctx.measureText(content.value.unit).width : 0;
  const valueBox = {
    x: x0,
    y: valueBase - capHeight,
    width: figures.width + unitGap + unitWidth,
    height: capHeight,
  };
  ctx.save();
  if (band) applyShadow(ctx, get('band-ink-shadow', 'none'), valueSize / 44);
  ctx.font = font(700, valueSize, sans);
  track(ctx, -0.035, valueSize);
  ctx.fillStyle = band ? paintOf(ctx, get('band-ink-metal', ink), valueBox) : ink;
  ctx.fillText(content.value.number, x0, valueBase);
  let vx = x0 + figures.width;
  if (content.value.unit) {
    ctx.font = font(600, unitSize, sans);
    track(ctx, 0, unitSize);
    ctx.fillStyle = band ? paintOf(ctx, get('band-ink-metal', ink), valueBox) : soft;
    vx += unitGap;
    ctx.fillText(content.value.unit, vx, valueBase);
    vx += unitWidth;
  }
  ctx.restore();
  if (band) {
    // The medal, centred on the figures: plain-card colours where the tone
    // sets them (`--band-ink-medal*`, the neutral medal), else the medal's.
    const medal = medalOf(valueSize);
    const scale = medal.text / 12;
    const box = {
      x: vx + medal.gap,
      y: valueBase - capHeight / 2 - medal.height / 2,
      width: medal.width,
      height: medal.height,
    };
    ctx.save();
    applyShadow(ctx, get('band-medal-shadow', 'none'), scale);
    ctx.fillStyle = paintOf(ctx, get('band-ink-medal', get('band-medal')), box);
    roundRect(ctx, box.x, box.y, box.width, box.height, box.height / 2);
    ctx.fill();
    ctx.restore();
    ctx.lineWidth = Math.max(1, scale);
    ctx.strokeStyle = get('band-ink-medal-edge', get('band-medal-edge'));
    roundRect(ctx, box.x + ctx.lineWidth / 2, box.y + ctx.lineWidth / 2, box.width - ctx.lineWidth, box.height - ctx.lineWidth, box.height / 2);
    ctx.stroke();
    ctx.font = font(700, medal.text, sans);
    track(ctx, 0.08, medal.text);
    ctx.fillStyle = get('band-ink-medal-ink', get('band-medal-ink'));
    ctx.textBaseline = 'middle';
    ctx.fillText(medalText, box.x + medal.padX, box.y + box.height / 2 + scale);
    ctx.textBaseline = 'alphabetic';
  }
  if (content.step) {
    ctx.font = font(700, unitSize, sans);
    track(ctx, 0.02, unitSize);
    const pillH = unitSize * 1.4;
    const pillW = ctx.measureText(content.step).width + 56;
    const pillX = vx + 28;
    const pillY = valueBase - capHeight / 2 - pillH / 2;
    ctx.fillStyle = scaleBg;
    roundRect(ctx, pillX, pillY, pillW, pillH, 18);
    ctx.fill();
    ctx.fillStyle = scaleInk;
    ctx.textBaseline = 'middle';
    ctx.fillText(content.step, pillX + 28, pillY + pillH / 2 + 2);
    ctx.textBaseline = 'alphabetic';
  }
  bottom = valueBase - capHeight - L.gap - 6;

  // The KPI: its icon, its title, the rosette of a certified value.
  ctx.font = font(600, L.title, sans);
  track(ctx, -0.01, L.title);
  const titleMid = bottom - L.title * 0.65;
  let tx = x0;
  if (content.icon) {
    const icon = await iconImage(host, content.icon, soft, L.title);
    if (icon) {
      ctx.drawImage(icon, tx, titleMid - L.title / 2, L.title, L.title);
      tx += L.title + 14;
    }
  }
  ctx.fillStyle = soft;
  ctx.textBaseline = 'middle';
  const titleRoom = W - L.pad.x - tx - (content.certified ? L.title + 14 : 0);
  let title = content.title;
  while (title.length > 1 && ctx.measureText(title).width > titleRoom) title = `${title.slice(0, -2).trimEnd()}…`;
  ctx.fillText(title, tx, titleMid + 1);
  tx += ctx.measureText(title).width + 14;
  if (content.certified) {
    const rosette = await componentImage(host, soft, L.title, (target) =>
      mount(BadgeCertified, { target, props: { size: L.title } }),
    );
    if (rosette) ctx.drawImage(rosette, tx, titleMid - L.title / 2, L.title, L.title);
  }

  return new Promise((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('No image'))), 'image/png'),
  );
}
