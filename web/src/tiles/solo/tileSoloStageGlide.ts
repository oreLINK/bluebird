/**
 * Stage scenes of the solo tiles (tiles/solo/tileSoloStage.ts). Snow quality: corduroy, fresh tracks, corn snow, hoarfrost, wet snow, the piste-colour totem.
 * Drawn on the stage design (`STAGE_W` × `STAGE_H`).
 */
import {
  type Pt,
  type Particle,
  type StageFactory,
  across,
  alpine,
  cached,
  cornSnow,
  curve,
  flash,
  glint,
  grad,
  grain,
  grains,
  lerp,
  mix,
  noise,
  poly,
  radial,
  rgba,
  rnd,
  seeded,
  surfaceY,
  veil,
  STAGE_W,
  STAGE_H,
} from './tileSoloStageKit';

const W = STAGE_W;
const H = STAGE_H;

// ------------------------------------------------------------ 3. Poudreuse sur piste
// The piste meets the forest between the value and the sentence; long blue
// shadows of the firs lie across it, the sun rakes the corduroy on the
// right; the fresh snow covers the ribs band by band.
export const corduroyStage: StageFactory = (l) => {
  const fresh = across(l, [0, 0.3, 0.62, 0.92]);
  const horizon = 90;
  const vp: Pt = [262, horizon];
  const half = (y: number) => lerp(10, 250, (y - horizon) / (H - horizon));
  const scene = cached((c) => {
    alpine(c, { seed: 221, ctrl: [[-10, 82], [60, 56], [130, 72], [200, 46], [280, 66], [370, 52]], snowTop: '#f2f6ff', snowFoot: '#a8bde2', shade: 'rgba(60,84,140,0.55)', rock: '#4a5470', rockAmt: 0.35, rim: 'rgba(255,255,255,0.8)', haze: '#c3d4ef' });
    // The untouched snow either side.
    c.fillStyle = grad(c, 0, horizon, 0, H, [
      [0, '#e6eefb'],
      [1, '#bfcfe8'],
    ]);
    c.fillRect(0, horizon, W, H - horizon);
    // The groomed piste and its corduroy.
    const edgeL = (y: number) => vp[0] - half(y);
    const edgeR = (y: number) => vp[0] + half(y);
    poly(c, [
      [edgeL(horizon), horizon],
      [edgeR(horizon), horizon],
      [edgeR(H), H],
      [edgeL(H), H],
    ]);
    c.save();
    c.clip();
    c.fillStyle = '#dfe8f6';
    c.fillRect(0, horizon, W, H - horizon);
    const ribs = 150;
    for (let i = 0; i <= ribs; i++) {
      const u = -1 + (2 * i) / ribs;
      c.beginPath();
      c.moveTo(vp[0] + u * half(horizon), horizon);
      c.lineTo(vp[0] + u * half(H), H);
      c.strokeStyle = `rgba(120,145,190,${0.55 * (1 - fresh)})`;
      c.lineWidth = 0.9;
      c.stroke();
      c.beginPath();
      c.moveTo(vp[0] + u * half(horizon) + 0.3, horizon);
      c.lineTo(vp[0] + u * half(H) + 1.4, H);
      c.strokeStyle = `rgba(255,255,255,${0.8 * (1 - fresh)})`;
      c.lineWidth = 0.7;
      c.stroke();
    }
    c.fillStyle = grad(c, 0, horizon, 0, H, [
      [0, `rgba(170,205,255,${0.3 * (1 - fresh)})`],
      [1, 'rgba(170,205,255,0)'],
    ]);
    c.fillRect(0, horizon, W, H - horizon);
    c.restore();
    // Berms along the edges.
    for (const e of [edgeL, edgeR]) {
      c.beginPath();
      c.moveTo(e(horizon), horizon);
      c.lineTo(e(H), H);
      c.strokeStyle = 'rgba(255,255,255,0.7)';
      c.lineWidth = 1.4;
      c.stroke();
    }
    // Fresh snow over everything, grained.
    if (fresh > 0.02) {
      const g = grains((x) => horizon + 0 * x, { far: 0.5, near: 2.4, lit: '#ffffff', shade: '#cfdcf2', crevice: '#b4c6e6', wet: 0, seed: 223, ratio: 1 });
      c.globalAlpha = fresh;
      c.drawImage(g, 0, 0, W, H);
      c.globalAlpha = 1;
    }
    // The forest along the horizon, and the long shadows of its firs
    // running towards us (the sun is ahead, high in the sky): they cross
    // the piste and darken the snow under the sentence.
    const r = seeded(225);
    const trees: [number, number, number][] = [];
    for (let x = -6; x < W + 6; x += 1.5 + r() * 3.5) {
      if (x > edgeL(horizon) - 2 && x < edgeR(horizon) + 2) continue;
      trees.push([x, 8 + r() * 14, horizon + 1 + r() * 2]);
    }
    const sun: Pt = [190, 24];
    let last = -99;
    for (const [x, h, y] of trees) {
      if (x - last < 18 + r() * 30 || h < 13) continue;
      last = x;
      const k = (H + 4 - y) / (y - sun[1]);
      const ex = x + (x - sun[0]) * k * 0.9;
      const wEnd = 3 + h * 0.45;
      for (const [grow, a] of [
        [2.2, 0.08],
        [1.3, 0.16],
      ] as const) {
        c.fillStyle = grad(c, 0, y, 0, H, [
          [0, `rgba(40,66,130,${a * 1.4})`],
          [1, `rgba(40,66,130,${a})`],
        ]);
        poly(c, [
          [x - 1.2 * grow, y],
          [x + 1.2 * grow, y],
          [ex + wEnd * grow, H + 4],
          [ex - wEnd * grow, H + 4],
        ]);
        c.fill();
      }
    }
    for (const [x, h, y] of trees) {
      const g = r();
      // A jagged fir: tiers of drooping branches, snow on their tops.
      for (let k = 0; k < 5; k++) {
        const ty = y - h + h * (0.08 + k * 0.2);
        const tw = h * 0.28 * (0.25 + k * 0.19);
        c.fillStyle = mix('#0b1f16', '#1a3a2b', g);
        poly(c, [
          [x, ty - h * 0.12],
          [x + tw, ty + h * 0.13],
          [x + tw * 0.4, ty + h * 0.1],
          [x - tw * 0.45, ty + h * 0.12],
          [x - tw, ty + h * 0.14],
        ]);
        c.fill();
        c.fillStyle = 'rgba(240,246,255,0.8)';
        poly(c, [
          [x, ty - h * 0.1],
          [x + tw * 0.75, ty + h * 0.07],
          [x + tw * 0.2, ty + h * 0.03],
          [x - tw * 0.6, ty + h * 0.08],
        ]);
        c.fill();
      }
      c.fillStyle = '#0b1f16';
      c.fillRect(x - 0.5, y - h * 0.1, 1, h * 0.12);
    }
  });
  const r = seeded(227);
  const sparkles = Array.from({ length: Math.round(10 + 40 * fresh) }, () => {
    const y = horizon + 6 + (H - horizon - 6) * r() ** 0.6;
    return { x: 230 + r() * 128, y, s: 0.8 + 2.2 * ((y - horizon) / (H - horizon)), p: 1.2 + 2.6 * r(), ph: r() };
  });
  return {
    draw(c, t) {
      c.drawImage(scene, 0, 0, W, H);
      for (const s of sparkles) glint(c, s.x, s.y, s.s, flash(t, s.p, s.ph), '#ffffff');
      veil(c, 0.45);
    },
  };
};

// ------------------------------------------------------------ 4. Poudreuse hors-piste
// No skier: a big virgin face under the crest (rock where it is steep), the
// tracks of the first ones in it, in perspective (fine at the top, deep
// trenches in front), spindrift off the crest, a cloud shadow sliding by.
export const freshTracksStage: StageFactory = (l) => {
  const depth = across(l, [0.3, 0.9, 1.6, 2.4]);
  const ctrl: Pt[] = [[120, 176], [176, 128], [222, 96], [262, 58], [292, 40], [318, 52], [340, 34], [372, 46]];
  let face: Pt[] = [];
  const scene = cached((c) => {
    // A farther range on the left, hazy.
    alpine(c, { seed: 249, ctrl: [[-10, 120], [40, 98], [90, 110], [140, 90], [200, 112]], rough: 8, snowTop: '#e6eefb', snowFoot: '#aebfdd', shade: 'rgba(70,95,150,0.4)', rock: '#5b6680', rockAmt: 0.35, rim: 'rgba(255,255,255,0.6)', haze: '#cbd8ee' });
    face = alpine(c, { seed: 241, ctrl, rough: 9, snowTop: '#ffffff', snowFoot: '#c3d2ea', shade: 'rgba(70,96,160,0.5)', rock: '#2c3349', rockAmt: 0.7, rim: 'rgba(255,255,255,0.95)', lit: '#fff6e8', foot: 176 });
    c.save();
    poly(c, [...face, [372, H + 4], [120, H + 4]]);
    c.clip();
    c.globalAlpha = 0.3;
    c.drawImage(noise('overcast', 220, 140, '#8fa7d3', 243), 150, 50, 220, 130);
    c.globalAlpha = 1;
    // Wind crust ripples where the snow is thin (low bands).
    if (l < 0.4) {
      const r = seeded(245);
      c.strokeStyle = 'rgba(110,135,185,0.4)';
      c.lineWidth = 0.6;
      for (let i = 0; i < 60; i++) {
        const x = 170 + r() * 200;
        const y = surfaceY(face, x) + 8 + r() * 110;
        const s = 0.4 + (y - 40) / 140;
        c.beginPath();
        c.moveTo(x, y);
        c.quadraticCurveTo(x + 6 * s, y - 1.5 * s, x + (12 + r() * 8) * s, y + 0.5);
        c.stroke();
      }
    }
    // The tracks: perspective S curves, a shaded trench, a lit lip, spray
    // fans at the turns.
    for (const [x0, amp, turns, y0] of [
      [300, 7, 6, 52],
      [330, 6, 7, 44],
    ] as const) {
      let prev: Pt | null = null;
      for (let i = 0; i <= 120; i++) {
        const k = i / 120;
        const y = y0 + k * (178 - y0);
        const s = 0.25 + 0.75 * k ** 1.2;
        const x = x0 - k * 90 + Math.sin(k ** 0.8 * Math.PI * turns) * amp * (0.3 + 2.2 * k);
        if (y < surfaceY(face, x) + 4) {
          prev = null;
          continue;
        }
        if (prev) {
          c.lineCap = 'round';
          c.strokeStyle = 'rgba(70,100,170,0.5)';
          c.lineWidth = (0.6 + depth) * s * 1.6;
          c.beginPath();
          c.moveTo(...prev);
          c.lineTo(x, y);
          c.stroke();
          c.strokeStyle = 'rgba(255,255,255,0.95)';
          c.lineWidth = 0.4 + 0.5 * s;
          c.beginPath();
          c.moveTo(prev[0] - depth * s * 0.6, prev[1] - depth * s * 0.4);
          c.lineTo(x - depth * s * 0.6, y - depth * s * 0.4);
          c.stroke();
          if (l > 0.4 && i % 10 === 5) {
            c.fillStyle = radial(c, x + 4 * s, y, (5 + 6 * l) * s, [
              [0, 'rgba(120,150,205,0.22)'],
              [1, 'rgba(120,150,205,0)'],
            ]);
            c.fillRect(x - 12, y - 12, 28, 24);
          }
        }
        prev = [x, y];
      }
    }
    c.restore();
  });
  const r = seeded(247);
  const glints = Array.from({ length: Math.round(10 + 30 * l) }, () => {
    const x = 200 + r() * 160;
    return { x, y: surfaceY(face, x) + 8 + r() * 100, p: 1.4 + 2.6 * r(), ph: r() };
  });
  const drift: Particle[] = [];
  return {
    step(dt) {
      if (face.length && rnd() < dt * 40)
        for (let i = 0; i < 2; i++) {
          const x = 250 + rnd() * 120;
          drift.push({ x, y: surfaceY(face, x) - 1, vx: -(12 + rnd() * 18), vy: -(2 + rnd() * 5), life: 1.6 + rnd(), age: 0, r: 0.4 + rnd() * 0.7, a: 0.8 });
        }
      for (const p of drift) {
        p.age += dt;
        p.vy += 6 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      for (let i = drift.length - 1; i >= 0; i--) if (drift[i]!.age > drift[i]!.life) drift.splice(i, 1);
    },
    draw(c, t) {
      c.drawImage(scene, 0, 0, W, H);
      const cx = 440 - ((t * 9) % 380);
      c.save();
      poly(c, [...face, [372, H + 4], [120, H + 4]]);
      c.clip();
      c.fillStyle = radial(c, cx, 110, 70, [
        [0, 'rgba(50,75,130,0.2)'],
        [1, 'rgba(50,75,130,0)'],
      ]);
      c.fillRect(cx - 70, 30, 140, 150);
      c.restore();
      for (const g of glints) glint(c, g.x, g.y, 1.6, flash(t, g.p, g.ph), '#ffffff');
      c.fillStyle = '#ffffff';
      for (const p of drift) {
        c.globalAlpha = p.a * (1 - p.age / p.life);
        c.beginPath();
        c.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        c.fill();
      }
      c.globalAlpha = 1;
      veil(c, 0.35);
    },
  };
};

// ------------------------------------------------------------ 5. Neige de printemps
// A spring slope at midday, seen low: sun cups (shallow bowls, bright rims)
// and corn grain sparkling at the good bands; grey, smoothed, wet slush
// with deep ruts at the bad one. Rock shows on the range behind.
export const cornStage: StageFactory = (l) => {
  const slush = across(l, [1, 0.45, 0.15, 0]);
  const corn = 1 - slush;
  const surface = (x: number) => 110 - x * 0.05;
  const scene = cached((c) => {
    alpine(c, { seed: 261, ctrl: [[-10, 104], [50, 84], [110, 96], [170, 70], [220, 84], [280, 62], [330, 80], [372, 72]], snowTop: '#f7f4ee', snowFoot: '#c4c9d6', shade: 'rgba(70,85,130,0.45)', rock: '#4a4650', rockAmt: 0.85, rim: 'rgba(255,250,240,0.85)', haze: '#dfe3ec', lit: '#fff1dc' });
    c.drawImage(cornSnow(surface, { cup: [1, across(l, [9, 12, 14, 15])], slush, seed: 263 }), 0, 0, W, H);
    // Soft undulations of the slope.
    c.save();
    c.globalCompositeOperation = 'multiply';
    c.globalAlpha = 0.18;
    c.drawImage(noise('overcast', 240, 80, '#9fb0cf', 267), -20, 104, W + 40, H - 100);
    c.restore();
    // Ski tracks: pairs of thin grooves, perspective, a lit lip; wide grey
    // ruts in slush.
    for (const [x0, x1, bend] of [
      [200, 80, 50],
      [286, 210, 30],
      [244, 340, -24],
    ] as const) {
      for (const off of [-1, 1]) {
        const at = (t: number): Pt => {
          const y = surface(x0) + 2 + t * (H + 2 - surface(x0) - 2);
          const s = 0.2 + 0.8 * t;
          const x = (1 - t) ** 2 * x0 + 2 * (1 - t) * t * ((x0 + x1) / 2 + bend) + t * t * x1 + off * s * (2.2 + 1.5 * slush);
          return [x, y];
        };
        for (const [t0, t1] of [
          [0, 0.35],
          [0.35, 0.7],
          [0.7, 1],
        ] as const) {
          const s = 0.2 + 0.8 * ((t0 + t1) / 2);
          const line = (dx: number, dy: number) => {
            c.beginPath();
            for (let i = 0; i <= 12; i++) {
              const [x, y] = at(t0 + ((t1 - t0) * i) / 12);
              if (i) c.lineTo(x + dx, y + dy);
              else c.moveTo(x + dx, y + dy);
            }
          };
          c.lineCap = 'butt';
          line(0, 0);
          c.strokeStyle = `rgba(95,105,140,${(0.18 + 0.3 * slush) * (0.5 + 0.5 * s)})`;
          c.lineWidth = (0.5 + 1.6 * slush) * s * 1.6;
          c.stroke();
          line(-0.9 * s, 0.6 * s);
          c.strokeStyle = `rgba(255,253,248,${0.5 * s})`;
          c.lineWidth = 0.5 * s + 0.2;
          c.stroke();
        }
      }
    }
    if (slush > 0.05) {
      c.save();
      c.globalCompositeOperation = 'multiply';
      c.fillStyle = `rgba(170,172,185,${0.5 * slush})`;
      c.fillRect(0, 100, W, H - 100);
      c.globalCompositeOperation = 'screen';
      for (let i = 0; i < 5; i++) {
        c.fillStyle = radial(c, 140 + i * 40, 128 + (i % 2) * 18, 26, [
          [0, `rgba(255,250,240,${0.3 * slush})`],
          [1, 'rgba(255,250,240,0)'],
        ]);
        c.save();
        c.translate(0, 0);
        c.fillRect(100 + i * 40, 110, 80, 50);
        c.restore();
      }
      c.restore();
    }
    // A wet sheen in slush, a warm light on good corn.
    c.save();
    c.globalCompositeOperation = 'screen';
    c.fillStyle = radial(c, 200, 112, 180, [
      [0, `rgba(255,236,200,${0.12 + 0.18 * corn + 0.2 * slush})`],
      [1, 'rgba(255,236,200,0)'],
    ]);
    c.fillRect(0, 100, W, H - 100);
    c.restore();
  });
  const r = seeded(265);
  const glints = Array.from({ length: Math.round(8 + 60 * corn) }, () => {
    const y = 112 + 60 * r() ** 0.6;
    return { x: r() * W, y, s: 0.8 + 2.4 * ((y - 110) / 62), p: 1 + 2.4 * r(), ph: r() };
  });
  return {
    draw(c, t) {
      c.drawImage(scene, 0, 0, W, H);
      for (const g of glints) glint(c, g.x, g.y, g.s, flash(t, g.p, g.ph) * (0.4 + 0.6 * corn), '#fff4dc');
      veil(c, 0.4);
    },
  };
};

// ------------------------------------------------------------ 6. Neige dure
// The same dawn; the frost now grows over the whole snow, the crystals
// larger in front, glinting everywhere.
export const hoarfrostStage: StageFactory = (l) => {
  const frost = l;
  const back = cached((c) => {
    c.fillStyle = grad(c, 0, 0, 0, 112, [
      [0, mix('#3a4357', '#0d1b45', frost)],
      [0.55, mix('#6a6f7f', '#5b4e8a', frost)],
      [0.85, mix('#9a9aa3', '#f0a184', frost)],
      [1, mix('#b4b2b5', '#ffd7a0', frost)],
    ]);
    c.fillRect(0, 0, W, 112);
    c.globalCompositeOperation = 'screen';
    c.fillStyle = radial(c, 330, 104, 120, [
      [0, `rgba(255,214,160,${0.15 + 0.6 * frost})`],
      [1, 'rgba(255,214,160,0)'],
    ]);
    c.fillRect(0, 0, W, H);
    c.globalCompositeOperation = 'source-over';
    alpine(c, { seed: 281, ctrl: [[-10, 104], [80, 80], [170, 94], [250, 66], [320, 90], [370, 80]], snowTop: mix('#d4d1dc', '#ffd2c0', frost), snowFoot: mix('#7a7f98', '#5a4f86', frost), shade: 'rgba(50,45,100,0.5)', rock: '#3d3a52', rockAmt: 0.4, rim: `rgba(255,220,200,${0.3 + 0.5 * frost})`, haze: mix('#a9a9b8', '#c99aa8', frost) });
    c.fillStyle = grad(c, 0, 108, 0, H, [
      [0, mix('#c9ccd4', '#f4dcd2', frost)],
      [0.4, mix('#b0b6c4', '#a9b4d8', frost)],
      [1, mix('#8d95a8', '#5d6ea0', frost)],
    ]);
    poly(c, [
      [-10, 112],
      [372, 104],
      [372, H + 2],
      [-10, H + 2],
    ]);
    c.fill();
    c.fillStyle = grad(c, 0, 108, 0, H, [
      [0, `rgba(255,200,170,${0.4 * frost})`],
      [1, 'rgba(255,200,170,0)'],
    ]);
    c.fillRect(0, 104, W, H - 104);
    c.fillStyle = grain(c, 0.3) ?? '';
    c.fillRect(0, 104, W, H - 104);
    c.globalAlpha = 1;
    // Hoar: thin translucent plates and feathers over the whole surface.
    const r = seeded(283);
    const n = Math.round(700 * frost);
    for (let i = 0; i < n; i++) {
      const y = 112 + 60 * r() ** 0.85;
      const d = (y - 110) / 62;
      const x = r() * (W + 10) - 5;
      const s = (0.8 + 5 * d ** 1.4) * (0.6 + 0.7 * r());
      const a = -Math.PI / 2 + (r() - 0.5) * 1.2;
      c.save();
      c.translate(x, y);
      c.rotate(a);
      c.fillStyle = grad(c, 0, 0, s, 0, [
        [0, 'rgba(215,230,255,0.2)'],
        [1, `rgba(255,255,255,${0.55 + 0.35 * r()})`],
      ]);
      poly(c, [
        [0, -s * 0.15],
        [s * 0.7, -s * 0.42],
        [s * 1.15, 0],
        [s * 0.7, s * 0.42],
        [0, s * 0.15],
      ]);
      c.fill();
      if (s > 3.5) {
        c.strokeStyle = 'rgba(255,255,255,0.6)';
        c.lineWidth = 0.4;
        c.beginPath();
        c.moveTo(0, 0);
        c.lineTo(s * 1.1, 0);
        c.stroke();
      }
      c.restore();
    }
  });
  const r = seeded(285);
  const glints = Array.from({ length: Math.round(70 * frost) }, () => ({ x: r() * W, y: 114 + 56 * r() ** 0.8, p: 1.4 + 2.6 * r(), ph: r() }));
  return {
    draw(c, t) {
      c.drawImage(back, 0, 0, W, H);
      for (const g of glints) glint(c, g.x, g.y, 0.8 + (g.y - 112) / 24, flash(t, g.p, g.ph), '#fff1e2');
      if (frost > 0.3) {
        const x = -40 + ((t * 22) % 440);
        c.save();
        c.globalCompositeOperation = 'screen';
        c.fillStyle = grad(c, x - 50, 0, x + 50, 0, [
          [0, 'rgba(255,230,210,0)'],
          [0.5, `rgba(255,230,210,${0.16 * frost})`],
          [1, 'rgba(255,230,210,0)'],
        ]);
        c.fillRect(x - 50, 106, 100, H - 106);
        c.restore();
      }
      veil(c, 0.35);
    },
  };
};

// ---------------------------------------------------------------- 7. Neige lourde
// Flocons mouillés: big wet flakes falling fast under a low grey sky, slush
// on the ground, wet drops landing and running on the lens.
export const wetSnowStage: StageFactory = (l) => {
  const slush = cached((c) => {
    poly(c, [
      [-10, 150],
      [120, 146],
      [372, 140],
      [372, H + 2],
      [-10, H + 2],
    ]);
    c.fillStyle = grad(c, 0, 140, 0, H, [
      [0, mix('#d9e1ec', '#b5c0d0', l)],
      [1, mix('#a8b6cc', '#6f7f99', l)],
    ]);
    c.fill();
    // Water in the tracks: dark glossy ruts reflecting the sky.
    if (l > 0.3) {
      for (const [y, a] of [
        [152, 0.5],
        [160, 0.7],
      ] as const) {
        c.strokeStyle = `rgba(70,86,112,${a * l})`;
        c.lineWidth = 3;
        c.beginPath();
        c.moveTo(150, y);
        c.quadraticCurveTo(260, y - 6, 372, y - 10);
        c.stroke();
        c.strokeStyle = `rgba(220,228,240,${0.5 * l})`;
        c.lineWidth = 0.8;
        c.stroke();
      }
    }
  });
  interface Drop {
    x: number;
    y: number;
    r: number;
    v: number;
    trail: number;
  }
  const drops: Drop[] = [];
  const r = seeded(101);
  const count = Math.round(across(l, [0, 6, 14, 24]));
  for (let i = 0; i < count; i++) drops.push({ x: 160 + r() * 196, y: r() * H, r: 1.6 + r() * 3.4, v: 0, trail: 0 });
  return {
    step(dt) {
      for (const d of drops) {
        // Big drops slip, stop, slip again.
        if (d.r > 3 && rnd() < dt * 0.6) d.v = 14 + rnd() * 20;
        d.v *= 1 - 1.4 * dt;
        d.y += d.v * dt;
        d.trail = Math.max(0, d.trail + d.v * dt - 6 * dt);
        if (d.y > H + 8) {
          d.y = -6;
          d.trail = 0;
        }
      }
    },
    draw(c) {
      c.drawImage(slush, 0, 0, W, H);
      veil(c, 0.35);
    },
    over(c) {
      for (const d of drops) {
        if (d.trail > 1) {
          c.strokeStyle = 'rgba(220,232,250,0.22)';
          c.lineWidth = d.r * 0.9;
          c.lineCap = 'round';
          c.beginPath();
          c.moveTo(d.x, d.y - Math.min(40, d.trail));
          c.lineTo(d.x, d.y);
          c.stroke();
        }
        // A bead of water: dark rim, the sky refracted below, a bright spot above.
        c.fillStyle = radial(c, d.x, d.y + d.r * 0.3, d.r * 1.1, [
          [0, 'rgba(235,242,252,0.55)'],
          [0.7, 'rgba(120,140,170,0.35)'],
          [1, 'rgba(30,40,60,0.45)'],
        ]);
        c.beginPath();
        c.ellipse(d.x, d.y, d.r * 0.9, d.r, 0, 0, Math.PI * 2);
        c.fill();
        c.fillStyle = 'rgba(255,255,255,0.9)';
        c.beginPath();
        c.arc(d.x - d.r * 0.3, d.y - d.r * 0.45, d.r * 0.22, 0, Math.PI * 2);
        c.fill();
      }
    },
  };
};

// ---------------------------------------------------------------- 13. Conditions faciles
// Totem au pied des pistes: the lit panel at the foot of the lifts, the
// colour of the day glowing; the sky and the weather say why.
const PISTE = ['#16181f', '#d42b3a', '#1f6fd6', '#1e9a50'];
const LIGHT = ['#8a93a8', '#ff6b74', '#73b3ff', '#69e29a'];
export const pisteTotemStage: StageFactory = (l, b) => {
  const x0 = 298;
  const y0 = 46;
  const pw = 48;
  const ph = 50;
  const panel = cached((c) => {
    // Posts into the snow.
    for (const px of [x0 + 12, x0 + pw - 12]) {
      c.fillStyle = grad(c, px - 2, 0, px + 2, 0, [
        [0, '#3a4256'],
        [0.5, '#9aa3b8'],
        [1, '#2a3142'],
      ]);
      c.fillRect(px - 1.6, y0 + ph, 3.2, H - y0 - ph);
    }
    c.fillStyle = '#f2f6fd';
    for (const px of [x0 + 12, x0 + pw - 12]) {
      c.beginPath();
      c.ellipse(px, 167, 7, 2.6, 0, 0, Math.PI * 2);
      c.fill();
    }
    // The housing: anodised metal with a bevel, then the glass.
    c.fillStyle = grad(c, x0, y0, x0 + pw, y0 + ph, [
      [0, '#5b6378'],
      [0.5, '#2b3142'],
      [1, '#1a1f2c'],
    ]);
    c.beginPath();
    c.roundRect(x0, y0, pw, ph, 6);
    c.fill();
    c.fillStyle = '#070a12';
    c.beginPath();
    c.roundRect(x0 + 4, y0 + 4, pw - 8, ph - 8, 3);
    c.fill();
    // Snow cap on the top, heavier on a stormy day.
    const cap = across(l, [5, 3.5, 2, 1.2]);
    c.fillStyle = '#f6f9ff';
    curve(c, [[x0 - 2, y0 + 2], [x0 + 10, y0 - cap], [x0 + pw / 2, y0 - cap * 1.2], [x0 + pw - 8, y0 - cap * 0.8], [x0 + pw + 2, y0 + 2]], false);
    c.lineTo(x0 + pw + 2, y0 + 3);
    c.lineTo(x0 - 2, y0 + 3);
    c.fill();
  });
  const rows = [3, 2, 1, 0];
  return {
    draw(c, t) {
      c.drawImage(panel, 0, 0, W, H);
      rows.forEach((i, k) => {
        const y = y0 + 10.5 + k * 9.7;
        const x = x0 + 13;
        const on = i === b;
        if (on) {
          const pulse = 0.75 + 0.25 * Math.sin(t * 2.4);
          c.save();
          c.globalCompositeOperation = 'screen';
          c.fillStyle = radial(c, x, y, 14, [
            [0, rgba(LIGHT[i]!, 0.9 * pulse)],
            [1, rgba(LIGHT[i]!, 0)],
          ]);
          c.fillRect(x - 14, y - 14, 28, 28);
          c.restore();
        }
        // An LED disc: lit, or dark behind the glass.
        c.fillStyle = on
          ? radial(c, x - 1, y - 1, 5, [
              [0, '#ffffff'],
              [0.35, LIGHT[i]!],
              [1, PISTE[i]!],
            ])
          : rgba(PISTE[i] === '#16181f' ? '#30343f' : PISTE[i]!, 0.3);
        c.beginPath();
        c.arc(x, y, 3.6, 0, Math.PI * 2);
        c.fill();
        if (i === 0 && on) {
          c.strokeStyle = '#ffffff';
          c.lineWidth = 1;
          c.stroke();
        }
        c.fillStyle = on ? '#f4f7ff' : '#2a3040';
        c.beginPath();
        c.roundRect(x + 9, y - 1.6, on ? 20 : 16, 3.2, 1.6);
        c.fill();
      });
      // Glass: a sheen sliding over it.
      c.save();
      c.beginPath();
      c.roundRect(x0 + 4, y0 + 4, pw - 8, ph - 8, 3);
      c.clip();
      const s = ((t * 0.12) % 1.6) - 0.3;
      c.fillStyle = grad(c, x0 + pw * s - 20, y0, x0 + pw * s + 20, y0 + ph, [
        [0, 'rgba(255,255,255,0)'],
        [0.5, 'rgba(255,255,255,0.12)'],
        [1, 'rgba(255,255,255,0)'],
      ]);
      c.fillRect(x0, y0, pw, ph);
      c.fillStyle = grad(c, 0, y0, 0, y0 + ph, [
        [0, 'rgba(255,255,255,0.08)'],
        [0.3, 'rgba(255,255,255,0)'],
      ]);
      c.fillRect(x0, y0, pw, ph);
      c.restore();
      veil(c, 0.3);
    },
  };
};

