/**
 * Stage scenes of the solo tiles: realistic paintings in front of the
 * painted sky of `SoloCanvas` (tiles/solo/tileSoloScene.ts) and behind its
 * flakes, one per effect kind (`STAGES`): a spruce loaded with snow, a snow
 * lance, corduroy, fresh tracks, corn snow, hoarfrost, wet snow, the
 * piste-colour totem, marker poles in the white, the Milky Way, a deckchair,
 * a car and its chains, spindrift off a summit cross.
 *
 * Each scene is written once on a fixed design (`STAGE_W` × `STAGE_H`, the
 * tile at a 390 px wide screen) for a level 0..1 (the band's position,
 * `effectStrength`) and the band's index; `StageScene` builds it for the
 * level shown, scales it to cover the tile anchored on its bottom right
 * corner (the subjects stand on the right, clear of the text), and fades
 * from the former level to the new one when another period is swiped in.
 * The scenes are painted like photographs: the same in light and dark mode
 * (the tile takes the dark appearance, `data-appearance`).
 */
import { type Fg, STAGE_H, STAGE_W, type StageFactory, setResolution } from './tileSoloStageKit';
import { deckchairStage, chainsStage, spindriftStage } from './tileSoloStageMountain';
import { milkyWayStage, whiteoutStage } from './tileSoloStageSky';
import { snowGunStage, spruceStage } from './tileSoloStageSnow';
import {
  cornStage,
  corduroyStage,
  freshTracksStage,
  hoarfrostStage,
  pisteTotemStage,
  wetSnowStage,
} from './tileSoloStageGlide';

export { STAGE_H, STAGE_W };

/** The stage scenes by effect kind (`effect` of a solo tile), and how many bands their KPI has. */
export const STAGES = {
  spruce: { factory: spruceStage, bands: 4 },
  snow_gun: { factory: snowGunStage, bands: 4 },
  corduroy: { factory: corduroyStage, bands: 4 },
  fresh_tracks: { factory: freshTracksStage, bands: 4 },
  corn: { factory: cornStage, bands: 4 },
  hoarfrost: { factory: hoarfrostStage, bands: 3 },
  wet_snow: { factory: wetSnowStage, bands: 4 },
  piste_totem: { factory: pisteTotemStage, bands: 4 },
  whiteout: { factory: whiteoutStage, bands: 4 },
  milky_way: { factory: milkyWayStage, bands: 4 },
  deckchair: { factory: deckchairStage, bands: 4 },
  chains: { factory: chainsStage, bands: 3 },
  spindrift: { factory: spindriftStage, bands: 3 },
} as const satisfies Record<string, { factory: StageFactory; bands: number }>;

export type StageKind = keyof typeof STAGES;
export const STAGE_KINDS = Object.keys(STAGES) as StageKind[];

export function isStageKind(kind: string): kind is StageKind {
  return Object.hasOwn(STAGES, kind);
}

/** The number of a stage kind in a `Scene` (`stageKind`: 1 and up; 0 = none). */
export function stageNumber(kind: StageKind): number {
  return STAGE_KINDS.indexOf(kind) + 1;
}

/** The band index of a level on a stage of `bands` bands (0 at the bottom band). */
export function bandAt(level: number, bands: number): number {
  return Math.round(Math.max(0, Math.min(1, level)) * Math.max(0, bands - 1));
}

/**
 * How the design covers a box `width` × `height`: its scale and the offset of
 * its top left corner, anchored on the bottom right (pure, tested).
 */
export function coverBox(width: number, height: number): { scale: number; x: number; y: number } {
  const scale = Math.max(width / STAGE_W, height / STAGE_H);
  return { scale, x: width - STAGE_W * scale, y: height - STAGE_H * scale };
}

/** Seconds of motion run before a scene is first shown, so it starts full (a plume already out). */
const WARM_STEPS = 80;
const WARM_DT = 0.05;
/** Seconds of the fade from the former level to the new one. */
const FADE_S = 0.5;

export class StageScene {
  private key = '';
  private fg: Fg | null = null;
  private previous: { fg: Fg; alpha: number } | null = null;
  private layer: HTMLCanvasElement | null = null;

  /**
   * Builds the scene of stage `number` (`stageNumber`) at `level` for a box
   * drawn at `pixels` device pixels per design pixel, if it changed; a new
   * level fades in over the former one (`fade`), a new size does not.
   */
  set(number: number, level: number, pixels: number, fade = true): void {
    const kind = STAGE_KINDS[number - 1];
    if (!kind) {
      this.key = '';
      this.fg = null;
      this.previous = null;
      return;
    }
    const resolution = Math.min(4, Math.max(1, Math.ceil(pixels * 2) / 2));
    const scene = `${kind}|${level.toFixed(3)}`;
    const key = `${scene}|${resolution}`;
    if (key === this.key) return;
    const sameScene = this.key.startsWith(`${scene}|`);
    const stage = STAGES[kind];
    setResolution(resolution);
    const fg = stage.factory(level, bandAt(level, stage.bands));
    for (let i = 0; i < WARM_STEPS; i++) fg.step?.(WARM_DT);
    this.previous = this.fg && fade && !sameScene ? { fg: this.fg, alpha: 1 } : null;
    this.fg = fg;
    this.key = key;
  }

  /** Advances the scene (and the fading one) by `dt` seconds. */
  step(dt: number): void {
    this.fg?.step?.(dt);
    if (this.previous) {
      this.previous.fg.step?.(dt);
      this.previous.alpha -= dt / FADE_S;
      if (this.previous.alpha <= 0) this.previous = null;
    }
  }

  /** A still frame: no fade. */
  settle(): void {
    this.previous = null;
  }

  /** Draws the scene in a box `w` × `h` (CSS px) at `time` (s), its pixels `ratio` per CSS px. */
  draw(c: CanvasRenderingContext2D, w: number, h: number, time: number, ratio: number): void {
    if (!this.fg) return;
    this.paint(c, w, h, (k) => this.fg?.draw(k, time));
    const previous = this.previous;
    if (previous) {
      // The former level on top, fading out: drawn apart, since a scene sets its own alpha.
      const layer = this.layerOf(w, h, ratio);
      const k = layer.getContext('2d');
      if (!k) return;
      k.setTransform(ratio, 0, 0, ratio, 0, 0);
      k.clearRect(0, 0, w, h);
      this.paint(k, w, h, (kk) => previous.fg.draw(kk, time));
      c.save();
      c.setTransform(1, 0, 0, 1, 0, 0);
      c.globalAlpha = Math.max(0, previous.alpha);
      c.drawImage(layer, 0, 0);
      c.restore();
    }
  }

  /** Draws what goes over the flakes (drops on the lens of the wet snow). */
  drawOver(c: CanvasRenderingContext2D, w: number, h: number, time: number): void {
    const over = this.fg?.over;
    if (over) this.paint(c, w, h, (k) => over(k, time));
  }

  private paint(c: CanvasRenderingContext2D, w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
    const box = coverBox(w, h);
    c.save();
    c.beginPath();
    c.rect(0, 0, w, h);
    c.clip();
    c.translate(box.x, box.y);
    c.scale(box.scale, box.scale);
    draw(c);
    c.restore();
    c.globalAlpha = 1;
    c.globalCompositeOperation = 'source-over';
  }

  private layerOf(w: number, h: number, ratio: number): HTMLCanvasElement {
    const width = Math.max(1, Math.round(w * ratio));
    const height = Math.max(1, Math.round(h * ratio));
    if (!this.layer) this.layer = document.createElement('canvas');
    if (this.layer.width !== width || this.layer.height !== height) {
      this.layer.width = width;
      this.layer.height = height;
    }
    return this.layer;
  }
}
