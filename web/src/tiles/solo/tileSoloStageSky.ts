/**
 * Stage scenes of the solo tiles (tiles/solo/tileSoloStage.ts). Sky: the whiteout (marker poles in the white) and the Milky Way.
 * Drawn on the stage design (`STAGE_W` × `STAGE_H`).
 */
import {
  type StageFactory,
  across,
  alpine,
  cached,
  clamp,
  facets,
  grad,
  grain,
  lerp,
  noise,
  poly,
  radial,
  range,
  scroll,
  seeded,
  veil,
  STAGE_W,
  STAGE_H,
} from './tileSoloStageKit';

const W = STAGE_W;
const H = STAGE_H;

// ------------------------------------------------------------ 8. Jour blanc
// Real mountains behind the markers, fainter and fainter in the white.
export const whiteoutStage: StageFactory = (l) => {
  const poles: { x: number; y: number; h: number; d: number }[] = [];
  for (let i = 0; i < 9; i++) {
    const d = i / 8;
    const k = (1 - d) ** 1.8;
    poles.push({ x: lerp(232, 318, k), y: lerp(112, 168, k), h: lerp(9, 104, k), d });
  }
  const range = cached((c) => {
    alpine(c, { seed: 301, ctrl: [[-10, 110], [50, 74], [120, 92], [190, 52], [260, 82], [320, 60], [370, 76]], snowTop: '#f4f7fd', snowFoot: '#a9bbdb', shade: 'rgba(55,78,135,0.55)', rock: '#3f465c', rockAmt: 0.55, rim: 'rgba(255,255,255,0.85)', haze: '#d6e0ef' });
    alpine(c, { seed: 303, ctrl: [[-10, 116], [90, 98], [200, 106], [300, 92], [370, 100]], rough: 8, snowTop: '#e9eff8', snowFoot: '#b7c6de', shade: 'rgba(60,84,140,0.45)', rock: '#4a5266', rockAmt: 0.3, rim: 'rgba(255,255,255,0.7)', haze: '#dfe6f1' });
  });
  const ground = cached((c) => {
    poly(c, [
      [-10, 116],
      [372, 108],
      [372, H + 2],
      [-10, H + 2],
    ]);
    c.fillStyle = grad(c, 0, 108, 0, H, [
      [0, '#e8eef7'],
      [1, '#b9c7dd'],
    ]);
    c.fill();
    c.fillStyle = grain(c, 0.3) ?? '';
    c.fillRect(0, 108, W, H - 108);
    c.globalAlpha = 1;
  });
  const fogTex = noise('overcast', 320, 120, '#eef2f7', 131);
  const fogTex2 = noise('broken', 300, 100, '#f4f7fb', 137);
  const dense = across(l, [0, 0.35, 0.7, 1]);
  const peaks = across(l, [1, 0.55, 0.2, 0.03]);
  return {
    draw(c, t) {
      c.globalAlpha = peaks;
      c.drawImage(range, 0, 0, W, H);
      c.globalAlpha = 1;
      c.drawImage(ground, 0, 0, W, H);
      const shade = across(l, [0.5, 0.3, 0.1, 0]);
      for (let i = poles.length - 1; i >= 0; i--) {
        const p = poles[i]!;
        const vis = clamp(1 - p.d * across(l, [0, 0.9, 1.6, 2.6]));
        if (vis <= 0.01) continue;
        const w = Math.max(1, p.h * 0.055);
        if (shade > 0.02) {
          c.globalAlpha = shade * vis;
          c.fillStyle = 'rgba(70,90,140,0.6)';
          c.beginPath();
          c.ellipse(p.x - p.h * 0.25, p.y + 1, p.h * 0.3, w * 0.7, -0.08, 0, Math.PI * 2);
          c.fill();
        }
        c.globalAlpha = vis;
        for (let k = 0; k < 6; k++) {
          c.fillStyle = k % 2 ? '#1c1f2a' : '#ff7a1a';
          c.fillRect(p.x - w / 2, p.y - p.h + (p.h * k) / 6, w, p.h / 6 + 0.3);
        }
        c.globalAlpha = 1;
      }
      if (dense > 0.01) {
        c.globalAlpha = dense * 0.9;
        scroll(c, fogTex, 0, 30, 420, 160, -t * 7);
        c.globalAlpha = dense * 0.7;
        scroll(c, fogTex2, 0, 60, 380, 130, -t * 13);
        c.globalAlpha = 1;
        c.fillStyle = `rgba(226,232,240,${0.55 * dense ** 1.4})`;
        c.fillRect(0, 0, W, H);
      }
      const p = poles[0]!;
      const w = p.h * 0.055;
      for (let k = 0; k < 6; k++) {
        c.fillStyle = k % 2 ? '#1c1f2a' : '#ff7a1a';
        c.fillRect(p.x - w / 2, p.y - p.h + (p.h * k) / 6, w, p.h / 6 + 0.3);
      }
      veil(c, 0.3 + 0.5 * dense);
    },
  };
};

// ---------------------------------------------------------------- 9. Nuit étoilée
// Voie lactée: the Milky Way rising over the crest, thousands of stars,
// clouds clearing band by band, a shooting star on a pure night.
export const milkyWayStage: StageFactory = (l) => {
  const clear = across(l, [0.05, 0.4, 0.75, 1]);
  const sky = cached((c) => {
    c.fillStyle = grad(c, 0, 0, 0, H, [
      [0, '#02040f'],
      [0.7, '#0a1434'],
      [1, '#1b2350'],
    ]);
    c.fillRect(0, 0, W, H);
    // The Milky Way: a soft diagonal band, a warm core, dark dust lanes.
    c.save();
    c.translate(290, 80);
    c.rotate(-1.05);
    const band = noise('broken', 360, 90, '#d9d2ff', 141);
    c.globalCompositeOperation = 'screen';
    c.globalAlpha = 0.55 * clear;
    c.drawImage(band, -180, -40, 360, 80);
    c.globalAlpha = 0.35 * clear;
    c.fillStyle = radial(c, 60, 0, 90, [
      [0, '#ffe1c4'],
      [1, 'rgba(255,225,196,0)'],
    ]);
    c.fillRect(-60, -50, 220, 100);
    c.globalCompositeOperation = 'source-over';
    const lanes = noise('cirrus', 360, 60, '#02040f', 143);
    c.globalAlpha = 0.6 * clear;
    c.drawImage(lanes, -180, -20, 360, 34);
    c.restore();
    // Star field, thicker along the band.
    const r = seeded(147);
    const n = Math.round(400 + 1600 * clear);
    for (let i = 0; i < n; i++) {
      let x = r() * W;
      let y = r() * 150;
      if (r() < 0.5) {
        const k = r();
        x = 290 + Math.cos(-1.05) * (k - 0.5) * 340 + (r() - 0.5) * 40;
        y = 80 + Math.sin(-1.05) * (k - 0.5) * 340 + (r() - 0.5) * 40;
      }
      const s = 0.25 + r() ** 4 * 1.2;
      c.fillStyle = `rgba(${220 + r() * 35},${225 + r() * 30},255,${0.3 + 0.7 * r() ** 2})`;
      c.fillRect(x, y, s, s);
    }
  });
  const ridge = cached((c) => {
    const near = range(c, [[-10, 150], [90, 132], [170, 140], [260, 112], [330, 126], [370, 118]], 12, 149, '#3c4a80', '#0b1029', 'rgba(170,190,255,0.55)');
    facets(c, near, 'rgba(5,8,25,0.6)', 40);
  });
  const r = seeded(151);
  const bright = Array.from({ length: 40 }, () => ({ x: r() * W, y: r() * 120, s: 0.7 + r() * 1.1, p: 1.5 + 3 * r(), ph: r() * 6 }));
  const clouds = noise('broken', 360, 110, '#2d3657', 153);
  return {
    draw(c, t) {
      c.drawImage(sky, 0, 0, W, H);
      for (const s of bright) {
        const tw = 0.55 + 0.45 * Math.sin(t * s.p + s.ph);
        c.globalAlpha = clear * tw;
        c.fillStyle = radial(c, s.x, s.y, s.s * 2.4, [
          [0, '#ffffff'],
          [0.3, 'rgba(220,230,255,0.6)'],
          [1, 'rgba(220,230,255,0)'],
        ]);
        c.fillRect(s.x - 3, s.y - 3, 6, 6);
      }
      c.globalAlpha = 1;
      // A shooting star now and then on the clearest nights.
      if (l > 0.6) {
        const k = (t % 9) / 0.9;
        if (k < 1) {
          const x = 330 - k * 90;
          const y = 18 + k * 34;
          c.strokeStyle = grad(c, x, y, x + 34, y - 13, [
            [0, `rgba(255,255,255,${0.9 * (1 - k)})`],
            [1, 'rgba(255,255,255,0)'],
          ]);
          c.lineWidth = 1.1;
          c.beginPath();
          c.moveTo(x, y);
          c.lineTo(x + 34, y - 13);
          c.stroke();
        }
      }
      // Clouds lit by the snow below, thinning band by band.
      const cover = across(l, [0.95, 0.6, 0.28, 0]);
      if (cover > 0.01) {
        c.globalAlpha = cover;
        scroll(c, clouds, 0, -10, 400, 150, t * 5);
        c.globalAlpha = cover * 0.6;
        scroll(c, clouds, 0, 20, 300, 120, -t * 3);
        c.globalAlpha = 1;
      }
      c.drawImage(ridge, 0, 0, W, H);
    },
  };
};

