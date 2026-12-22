/**
 * Stage scenes of the solo tiles (tiles/solo/tileSoloStage.ts). Comfort, access, safety: the deckchair, the car and its chains, the spindrift off a summit cross.
 * Drawn on the stage design (`STAGE_W` × `STAGE_H`).
 */
import {
  type C,
  type Pt,
  type Particle,
  type StageFactory,
  across,
  alpine,
  cached,
  clamp,
  curve,
  fir,
  grad,
  grain,
  mix,
  noise,
  poly,
  radial,
  rnd,
  scroll,
  seeded,
  veil,
  STAGE_W,
  STAGE_H,
} from './tileSoloStageKit';

const W = STAGE_W;
const H = STAGE_H;

// ------------------------------------------------------------ 10. Journée douce
// A wooden deckchair modelled in 3D (two frames crossing, bars, bolts, a
// canvas sling sagging between the top bar and the front bar), seen three
// quarters on a terrace facing the range.
export const deckchairStage: StageFactory = (l) => {
  const warm = l;
  // Projection: s back (m), h up (m), w across (m) → screen.
  const K = 76;
  const O: Pt = [246, 170];
  const P = (s: number, h: number, w: number): Pt => [O[0] + (s + 0.62 * w) * K, O[1] - (h - 0.2 * w) * K];
  const W0 = 0;
  const W1 = 0.5;
  const A0 = [0.0, 0.0];
  const A1 = [0.78, 0.98];
  const B0 = [0.92, 0.0];
  const B1 = [0.16, 0.44];
  const scene = cached((c) => {
    alpine(c, { seed: 321, ctrl: [[-10, 118], [70, 92], [150, 106], [230, 80], [300, 100], [370, 88]], snowTop: mix('#dfe5ef', '#f7f9ff', warm), snowFoot: mix('#8d9ab3', '#a7bde0', warm), shade: 'rgba(60,80,130,0.5)', rock: '#4c5266', rockAmt: 0.5, rim: 'rgba(255,255,255,0.8)', haze: mix('#b9c2d2', '#cfdcf2', warm) });
    // Terrace planks in perspective.
    poly(c, [
      [-10, 140],
      [372, 124],
      [372, H + 2],
      [-10, H + 2],
    ]);
    c.fillStyle = grad(c, 0, 124, 0, H, [
      [0, mix('#6d5a4a', '#a7795a', warm)],
      [1, mix('#3e3229', '#6b4733', warm)],
    ]);
    c.fill();
    c.strokeStyle = 'rgba(30,20,12,0.45)';
    c.lineWidth = 0.8;
    for (let i = 0; i < 18; i++) {
      const x = -60 + i * 28;
      c.beginPath();
      c.moveTo(x + 46, 133 - x * 0.04);
      c.lineTo(x - 40, H + 2);
      c.stroke();
    }
    const snowCover = across(warm, [0.85, 0.5, 0.18, 0]);
    if (snowCover > 0.02) {
      c.globalAlpha = snowCover;
      c.fillStyle = grad(c, 0, 124, 0, H, [
        [0, '#f2f6fd'],
        [1, '#c3d0e6'],
      ]);
      curve(c, [[-10, 140], [80, 138], [180, 134], [250, 131], [372, 126], [372, H + 2], [-10, H + 2]], true);
      c.fill();
      c.globalAlpha = 1;
    }
    // The chair's shadow, cast to the right by a sun high on the left.
    const shadowOf = (s: number, h: number, w: number): Pt => {
      const [x, y] = P(s, 0, w);
      return [x + h * K * 0.55, y + h * K * 0.08];
    };
    c.fillStyle = `rgba(20,12,6,${0.18 + 0.3 * warm})`;
    poly(c, [shadowOf(A1[0]!, A1[1]!, W0), shadowOf(A1[0]!, A1[1]!, W1), shadowOf(B1[0]!, 0.3, W1), shadowOf(B1[0]!, 0.3, W0)]);
    c.fill();
  });
  const bar = (c: C, a: Pt, b: Pt, w: number, dark = 0) => {
    const wood = mix(mix('#6a4428', '#c08a55', warm), '#000000', dark);
    c.lineCap = 'round';
    c.strokeStyle = mix(wood, '#000000', 0.35);
    c.lineWidth = w + 0.8;
    c.beginPath();
    c.moveTo(...a);
    c.lineTo(...b);
    c.stroke();
    c.strokeStyle = wood;
    c.lineWidth = w;
    c.stroke();
    c.strokeStyle = `rgba(255,230,190,${0.35 + 0.2 * warm})`;
    c.lineWidth = w * 0.3;
    c.beginPath();
    c.moveTo(a[0] - w * 0.2, a[1] - w * 0.25);
    c.lineTo(b[0] - w * 0.2, b[1] - w * 0.25);
    c.stroke();
  };
  const bolt = (c: C, p: Pt) => {
    c.fillStyle = '#c9ccd2';
    c.beginPath();
    c.arc(p[0], p[1], 1.1, 0, Math.PI * 2);
    c.fill();
  };
  // Where the frames cross.
  const cross = (w: number): Pt => {
    const t = 0.42;
    return P(A0[0]! + (A1[0]! - A0[0]!) * t, A0[1]! + (A1[1]! - A0[1]!) * t, w);
  };
  return {
    draw(c, t) {
      c.drawImage(scene, 0, 0, W, H);
      // Far side frames.
      bar(c, P(A0[0]!, A0[1]!, W1), P(A1[0]!, A1[1]!, W1), 3.4, 0.25);
      bar(c, P(B0[0]!, B0[1]!, W1), P(B1[0]!, B1[1]!, W1), 3.4, 0.25);
      // The sling: stripes across, segments along, sagging and breathing.
      const breathe = warm > 0.5 ? Math.sin(t * 1.4) * 0.012 * warm : 0;
      const sling = (u: number, v: number): Pt => {
        const w = W0 + (W1 - W0) * u;
        const s = A1[0]! + (B1[0]! + 0.02 - A1[0]!) * v;
        const h = A1[1]! - 0.03 + (B1[1]! + 0.02 - A1[1]! + 0.03) * v - (0.2 + breathe) * Math.sin(Math.PI * v) - 0.03 * Math.sin(Math.PI * u);
        return P(s, h, w);
      };
      const cols = 8;
      const rows = 14;
      for (let i = 0; i < cols; i++) {
        for (let j = 0; j < rows; j++) {
          const a = sling(i / cols, j / rows);
          const b = sling((i + 1) / cols, j / rows);
          const d = sling((i + 1) / cols, (j + 1) / rows);
          const e = sling(i / cols, (j + 1) / rows);
          const v = (j + 0.5) / rows;
          const light = 0.55 + 0.45 * Math.cos((v - 0.35) * Math.PI);
          const base = i % 2 ? '#f4ecdc' : mix('#4f6a96', '#e0532f', warm);
          poly(c, [a, b, d, e]);
          c.fillStyle = mix(mix(base, '#000000', 0.45), base, light * (0.6 + 0.4 * warm) + 0.2);
          c.fill();
          c.strokeStyle = c.fillStyle;
          c.lineWidth = 0.4;
          c.stroke();
        }
      }
      // Near side frames, bars, bolts.
      bar(c, P(A0[0]!, A0[1]!, W0), P(A1[0]!, A1[1]!, W0), 3.6);
      bar(c, P(B0[0]!, B0[1]!, W0), P(B1[0]!, B1[1]!, W0), 3.6);
      bar(c, P(A1[0]!, A1[1]!, W0), P(A1[0]!, A1[1]!, W1), 2.6);
      bar(c, P(B1[0]!, B1[1]!, W0), P(B1[0]!, B1[1]!, W1), 2.6);
      bar(c, P(0.06, 0.08, W0), P(0.06, 0.08, W1), 2, 0.1);
      bolt(c, cross(W0));
      bolt(c, P(B1[0]!, B1[1]!, W0));
      bolt(c, P(A1[0]!, A1[1]!, W0));
      if (warm < 0.4) {
        c.fillStyle = '#f4f8ff';
        c.globalAlpha = 1 - warm / 0.4;
        const pts: Pt[] = [];
        for (let k = 0; k <= 6; k++) pts.push(sling(k / 6, 0.45));
        for (let k = 6; k >= 0; k--) {
          const [x, y] = sling(k / 6, 0.75);
          pts.push([x, y - 3]);
        }
        curve(c, pts, true);
        c.fill();
        c.globalAlpha = 1;
      }
      if (warm > 0.6) {
        c.save();
        c.globalCompositeOperation = 'screen';
        for (let i = 0; i < 4; i++) {
          const y = 140 - ((t * 8 + i * 9) % 34);
          c.strokeStyle = `rgba(255,236,200,${0.07 * warm})`;
          c.lineWidth = 6;
          c.beginPath();
          c.moveTo(130, y);
          c.bezierCurveTo(190, y - 4, 250, y + 4, 358, y - 2);
          c.stroke();
        }
        c.restore();
      }
      veil(c, 0.3);
    },
  };
};

// ------------------------------------------------------------ 11. Chaînes nécessaires
// The front of a car coming in from the right: bumper, lit headlight and its
// beam on the road, bonnet, windscreen, the front wheel turning; dry and wet
// road, slush with the tyre slipping now and then, snow and the chains on.
export const chainsStage: StageFactory = (l, b) => {
  const cx = 316;
  const cy = 142;
  const R = 25;
  // Sky, then two layers that scroll right as the car drives left: a far
  // range (slow) and the forest with its ground (faster); the road scrolls
  // at the car's speed. Layers wrap: what leaves on the right comes back
  // on the left.
  const sky = cached((c) => {
    c.fillStyle = grad(c, 0, 0, 0, H, [
      [0, mix('#2b3550', '#1a2240', l)],
      [1, mix('#5a6680', '#4a5a80', l)],
    ]);
    c.fillRect(0, 0, W, H);
  });
  const ridge = cached((c) => {
    alpine(c, { seed: 345, ctrl: [[0, 104], [50, 86], [100, 96], [160, 74], [220, 92], [280, 80], [330, 98], [358, 104]], rough: 8, snowTop: mix('#6f7d9e', '#8b9ac0', l), snowFoot: mix('#323c58', '#3e4c74', l), shade: 'rgba(15,22,50,0.5)', rock: '#1e2538', rockAmt: 0.5, rim: 'rgba(200,215,245,0.35)', haze: mix('#46506c', '#56648c', l) });
  });
  const forest = cached((c) => {
    const r = seeded(341);
    for (let x = 0; x < W; x += 2 + r() * 5) {
      const h = 26 + r() * 44;
      const y = 122 + r() * 6;
      const tone = r();
      for (const dx of [0, -W, W]) {
        if (x + dx < -40 || x + dx > W + 40) continue;
        fir(c, x + dx, y, h, tone, l > 0.3 ? l : 0);
      }
    }
    c.fillStyle = grad(c, 0, 122, 0, 142, [
      [0, mix('#4d5464', '#d9e2ef', l)],
      [1, mix('#3a404c', '#a8b8d2', l)],
    ]);
    c.fillRect(0, 122, W, 20);
  });
  // Wrap a random x drawing: draw at x and its copy across the seam.
  const wrap = (x: number, w: number, draw: (x: number) => void) => {
    draw(x);
    if (x + w > W) draw(x - W);
    if (x < 0) draw(x + W);
  };
  const roadTex = cached((c) => {
    const r = seeded(343);
    const top = 140;
    const snowy = b === 2;
    c.fillStyle = snowy
      ? grad(c, 0, top, 0, H, [
          [0, '#e4eaf4'],
          [1, '#b3c0d8'],
        ])
      : grad(c, 0, top, 0, H, [
          [0, '#2c2f36'],
          [1, '#15171b'],
        ]);
    c.fillRect(0, top, W, H - top);
    c.fillStyle = grain(c, snowy ? 0.45 : 0.18) ?? '';
    c.fillRect(0, top, W, H - top);
    c.globalAlpha = 1;
    if (b === 0) {
      // Wet asphalt: edge line, dashed centre line, sheen streaks.
      c.fillStyle = 'rgba(230,235,245,0.55)';
      c.fillRect(0, 142, W, 1);
      for (let k = 0; k < 6; k++) c.fillRect((k * W) / 6, 153, 24, 1.6);
      for (let i = 0; i < 70; i++) {
        const x = r() * W;
        const y = 143 + r() * 28;
        const w = 8 + r() * 40;
        wrap(x, w, (xx) => {
          c.fillStyle = `rgba(160,180,215,${0.05 + 0.08 * r()})`;
          c.fillRect(xx, y, w, 0.8 + r());
        });
      }
    } else if (b === 1) {
      // Slush: grey-brown mush everywhere but in the two wheel tracks,
      // where the wet asphalt shows; clumps on the edges of the tracks.
      const mush = noise('broken', W, 40, '#a7aebb', 347);
      c.globalAlpha = 0.95;
      c.drawImage(mush, 0, top, W, H - top);
      c.globalAlpha = 0.55;
      c.fillStyle = '#9aa2b2';
      c.fillRect(0, top, W, H - top);
      c.globalAlpha = 1;
      for (const [y0, y1] of [
        [146, 151],
        [159, 168],
      ] as const) {
        c.fillStyle = 'rgba(28,31,37,0.92)';
        c.fillRect(0, y0, W, y1 - y0);
        c.fillStyle = 'rgba(170,190,220,0.18)';
        c.fillRect(0, y0 + (y1 - y0) * 0.4, W, 0.8);
        for (let i = 0; i < 60; i++) {
          const x = r() * W;
          const y = r() > 0.5 ? y0 + (r() - 0.7) * 2 : y1 + (r() - 0.3) * 2;
          const w = 2 + r() * 9;
          wrap(x, w, (xx) => {
            c.fillStyle = mix('#b8bfcc', '#8e96a6', r());
            c.beginPath();
            c.ellipse(xx + w / 2, y, w / 2, 0.8 + r() * 1.2, 0, 0, Math.PI * 2);
            c.fill();
          });
        }
      }
    } else {
      // Packed snow: two ruts pressed by the tyres, tread marks, a lit lip
      // above and a shade below each.
      for (const [y0, y1] of [
        [146, 151],
        [159, 168],
      ] as const) {
        c.fillStyle = 'rgba(150,166,196,0.45)';
        c.fillRect(0, y0, W, y1 - y0);
        c.fillStyle = 'rgba(255,255,255,0.8)';
        c.fillRect(0, y0 - 1, W, 1);
        c.fillStyle = 'rgba(90,110,150,0.35)';
        c.fillRect(0, y1, W, 1);
        c.strokeStyle = 'rgba(95,112,150,0.35)';
        c.lineWidth = 0.8;
        const n = Math.round(W / 3.5);
        for (let k = 0; k < n; k++) {
          const x = (k * W) / n;
          c.beginPath();
          c.moveTo(x, y0 + 0.6);
          c.lineTo(x + 1.4, (y0 + y1) / 2);
          c.lineTo(x, y1 - 0.6);
          c.stroke();
        }
      }
    }
    // The bank of ploughed snow along the far edge.
    const bank = b === 0 ? 3 : b === 1 ? 5 : 8;
    c.beginPath();
    c.moveTo(0, top + 1);
    for (let x = 0; x <= W; x += 4) c.lineTo(x, top + 1 - bank * (0.6 + 0.4 * Math.sin((x / W) * Math.PI * 12) * Math.sin((x / W) * Math.PI * 4 + 1)));
    c.lineTo(W, top + 2);
    c.lineTo(0, top + 2);
    c.closePath();
    c.fillStyle = b === 0 ? '#8e95a3' : grad(c, 0, top - bank, 0, top + 2, [
      [0, '#f2f6fd'],
      [1, '#9fb0cf'],
    ]);
    c.fill();
  });
  const road = (c: C, t: number, speed: number) => {
    scroll(c, roadTex, 0, 0, W, H, t * speed);
    if (b === 0) {
      // Wet asphalt: the headlight smeared on it (moves with the car).
      c.save();
      c.globalCompositeOperation = 'screen';
      c.fillStyle = grad(c, 120, 0, 280, 0, [
        [0, 'rgba(255,240,210,0)'],
        [1, 'rgba(255,240,210,0.35)'],
      ]);
      c.fillRect(120, 150, 160, 3);
      c.fillRect(160, 157, 120, 2);
      c.restore();
    }
  };
  const body = cached((c) => {
    // Wheel well behind the tyre.
    c.fillStyle = '#030408';
    c.beginPath();
    c.arc(cx, cy + 2, R + 6, Math.PI, 0);
    c.closePath();
    c.fill();
  });
  const shell = cached((c) => {
    // Side of the front: nose at the left, bonnet rising to the windscreen.
    c.beginPath();
    c.moveTo(250, 146);
    c.quadraticCurveTo(240, 140, 241, 124);
    c.quadraticCurveTo(242, 108, 252, 104);
    c.lineTo(300, 96);
    c.lineTo(334, 92);
    c.lineTo(372, 72);
    c.lineTo(372, 150);
    c.lineTo(cx + R + 7, 150);
    c.arc(cx, cy + 2, R + 7, 0, Math.PI, true);
    c.closePath();
    c.fillStyle = grad(c, 0, 92, 0, 150, [
      [0, '#c9d6ee'],
      [0.12, '#4b6290'],
      [0.5, '#1d2c4c'],
      [1, '#0b1326'],
    ]);
    c.fill();
    c.save();
    c.clip();
    // Reflections on the bonnet and the wing.
    c.fillStyle = grad(c, 0, 96, 0, 112, [
      [0, 'rgba(255,255,255,0.3)'],
      [1, 'rgba(255,255,255,0)'],
    ]);
    c.fillRect(240, 94, 140, 18);
    c.fillStyle = 'rgba(255,255,255,0.06)';
    c.fillRect(240, 118, 140, 6);
    c.restore();
    // Shoulder line, wing to door gap, mirror.
    c.strokeStyle = 'rgba(200,215,245,0.45)';
    c.lineWidth = 0.7;
    c.beginPath();
    c.moveTo(254, 110);
    c.quadraticCurveTo(310, 104, 372, 100);
    c.stroke();
    c.strokeStyle = 'rgba(0,0,0,0.6)';
    c.beginPath();
    c.moveTo(352, 84);
    c.lineTo(354, 150);
    c.stroke();
    // Windscreen and side glass.
    poly(c, [
      [334, 92],
      [372, 66],
      [372, 82],
      [346, 94],
    ]);
    c.fillStyle = grad(c, 334, 70, 372, 92, [
      [0, '#3a4b72'],
      [1, '#070b15'],
    ]);
    c.fill();
    c.fillStyle = '#0c1220';
    c.beginPath();
    c.ellipse(350, 92, 5, 3, -0.2, 0, Math.PI * 2);
    c.fill();
    // Bumper: grille and intake, fog light.
    c.fillStyle = '#05070c';
    c.beginPath();
    c.roundRect(242, 126, 24, 8, 3);
    c.fill();
    c.strokeStyle = 'rgba(160,175,205,0.35)';
    c.lineWidth = 0.5;
    for (let k = 0; k < 3; k++) {
      c.beginPath();
      c.moveTo(244, 128 + k * 2.2);
      c.lineTo(264, 128 + k * 2.2);
      c.stroke();
    }
    c.fillStyle = '#d9e2f2';
    c.beginPath();
    c.arc(250, 140, 1.8, 0, Math.PI * 2);
    c.fill();
    // Headlight housing.
    c.fillStyle = '#0d1424';
    poly(c, [
      [246, 112],
      [276, 106],
      [282, 110],
      [250, 119],
    ]);
    c.fill();
    // The arch lip.
    c.strokeStyle = '#2a3956';
    c.lineWidth = 1.4;
    c.beginPath();
    c.arc(cx, cy + 2, R + 7, Math.PI, 0);
    c.stroke();
    if (l > 0.3) {
      c.fillStyle = `rgba(240,245,252,${l})`;
      curve(c, [[254, 104], [290, 96 - 2 * l], [334, 90 - 3 * l], [334, 93], [290, 99], [254, 106]], true);
      c.fill();
      curve(c, [[cx - R - 8, 150], [cx - R - 2, 145], [cx - R + 4, 150]], true);
      c.fill();
    }
  });
  const thrown: Particle[] = [];
  let angle = 0;
  let slip = 0;
  let nextSlip = 3;
  return {
    step(dt) {
      nextSlip -= dt;
      if (b === 1 && nextSlip <= 0) {
        slip = 1.1;
        nextSlip = 4 + rnd() * 3;
      }
      slip = Math.max(0, slip - dt);
      const spinning = slip > 0 ? 1 : 0;
      const omega = across(l, [2.6, 1.8, 1.1]) * (1 + 5 * spinning);
      angle -= omega * dt;
      const rate = (b === 2 ? 90 : b === 1 ? 30 : 0) + spinning * 260;
      for (let i = 0; i < rate * dt; i++)
        thrown.push({ x: cx + R * 0.7, y: cy + R * 0.75, vx: 30 + rnd() * (60 + 80 * spinning), vy: -(12 + rnd() * (30 + 40 * spinning)), life: 0.5 + rnd() * 0.7, age: 0, r: 0.6 + rnd() * 1.5, a: 0.85 });
      for (const p of thrown) {
        p.age += dt;
        p.vy += 130 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      for (let i = thrown.length - 1; i >= 0; i--) if (thrown[i]!.age > thrown[i]!.life) thrown.splice(i, 1);
    },
    draw(c, t) {
      const speed = across(l, [60, 40, 25]);
      c.drawImage(sky, 0, 0, W, H);
      scroll(c, ridge, 0, 0, W, H, t * speed * 0.08);
      scroll(c, forest, 0, 0, W, H, t * speed * 0.4);
      road(c, t, speed);
      c.drawImage(body, 0, 0, W, H);
      const a = angle;
      // Tyre and tread.
      c.fillStyle = radial(c, cx, cy, R, [
        [0.62, '#262a31'],
        [0.78, '#121419'],
        [1, '#07080b'],
      ]);
      c.beginPath();
      c.arc(cx, cy, R, 0, Math.PI * 2);
      c.fill();
      c.strokeStyle = 'rgba(180,190,210,0.16)';
      c.lineWidth = 2;
      c.beginPath();
      c.arc(cx, cy, R - 4, -2.6, -0.6);
      c.stroke();
      for (let i = 0; i < 30; i++) {
        const ang = a + (i * Math.PI * 2) / 30;
        c.strokeStyle = '#000000';
        c.lineWidth = 1.1;
        c.beginPath();
        c.moveTo(cx + Math.cos(ang) * (R - 2.5), cy + Math.sin(ang) * (R - 2.5));
        c.lineTo(cx + Math.cos(ang) * R, cy + Math.sin(ang) * R);
        c.stroke();
      }
      c.fillStyle = radial(c, cx - 3, cy - 4, 16, [
        [0, '#e6ebf3'],
        [0.7, '#9aa4b6'],
        [1, '#5b6478'],
      ]);
      c.beginPath();
      c.arc(cx, cy, 15.5, 0, Math.PI * 2);
      c.fill();
      c.fillStyle = '#20242d';
      for (let i = 0; i < 5; i++) {
        const ang = a + (i * Math.PI * 2) / 5;
        c.beginPath();
        c.moveTo(cx + Math.cos(ang + 0.36) * 5.5, cy + Math.sin(ang + 0.36) * 5.5);
        c.lineTo(cx + Math.cos(ang + 0.2) * 14, cy + Math.sin(ang + 0.2) * 14);
        c.lineTo(cx + Math.cos(ang + 0.95) * 14, cy + Math.sin(ang + 0.95) * 14);
        c.lineTo(cx + Math.cos(ang + 0.85) * 5.5, cy + Math.sin(ang + 0.85) * 5.5);
        c.closePath();
        c.fill();
      }
      c.fillStyle = '#c4ccd8';
      c.beginPath();
      c.arc(cx, cy, 3.6, 0, Math.PI * 2);
      c.fill();
      if (b === 2) {
        c.strokeStyle = '#b9c2cf';
        c.lineWidth = 1;
        c.setLineDash([2, 1.4]);
        c.beginPath();
        c.arc(cx, cy, R - 5.5, 0, Math.PI * 2);
        c.stroke();
        for (let i = 0; i < 12; i++) {
          const ang = a + (i * Math.PI * 2) / 12;
          c.strokeStyle = '#d7dde8';
          c.lineWidth = 1.4;
          c.beginPath();
          c.moveTo(cx + Math.cos(ang) * (R - 5.5), cy + Math.sin(ang) * (R - 5.5));
          c.lineTo(cx + Math.cos(ang + 0.16) * (R + 0.8), cy + Math.sin(ang + 0.16) * (R + 0.8));
          c.stroke();
        }
        c.setLineDash([]);
      }
      if (l > 0.3) {
        c.fillStyle = `rgba(232,238,248,${0.7 * l})`;
        c.beginPath();
        c.ellipse(cx, cy + R - 2, R * 0.9, 3 + 3 * l, 0, 0, Math.PI * 2);
        c.fill();
      }
      c.drawImage(shell, 0, 0, W, H);
      // The lit headlight and its beam down the road to the left.
      c.save();
      c.globalCompositeOperation = 'screen';
      for (let k = 0; k < 5; k++) {
        const spread = 0.08 + k * 0.05;
        c.fillStyle = radial(c, 250, 114, 200, [
          [0, `rgba(255,246,220,${0.14 - k * 0.02})`],
          [1, 'rgba(255,246,220,0)'],
        ]);
        c.beginPath();
        c.moveTo(250, 114);
        c.arc(250, 114, 200, Math.PI + 0.22 - spread, Math.PI + 0.22 + spread * 0.6);
        c.closePath();
        c.fill();
      }
      c.fillStyle = radial(c, 256, 112, 16, [
        [0, 'rgba(255,255,255,1)'],
        [0.25, 'rgba(255,246,220,0.75)'],
        [1, 'rgba(255,246,220,0)'],
      ]);
      c.fillRect(240, 96, 32, 32);
      c.restore();
      c.fillStyle = '#ffffff';
      poly(c, [
        [250, 113],
        [272, 108],
        [274, 110],
        [252, 116],
      ]);
      c.fill();
      c.fillStyle = '#f2f6fd';
      for (const p of thrown) {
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

// ------------------------------------------------------------ 12. Neige ventée
// A realistic summit (rock ribs, snow) with its iron cross; the banner of
// snow is now made of drifting soft puffs and grains torn off the top,
// widening and thinning downwind, lit on top.
export const spindriftStage: StageFactory = (l) => {
  const peak: Pt = [304, 60];
  const mountain = cached((c) => {
    alpine(c, { seed: 361, ctrl: [[150, 176], [196, 142], [222, 128], [248, 106], [270, 92], [290, 72], peak, [318, 72], [334, 80], [352, 90], [372, 96]], rough: 9, snowTop: '#f7faff', snowFoot: '#97acd2', shade: 'rgba(55,78,140,0.6)', rock: '#2f3447', rockAmt: 0.55, rim: 'rgba(255,255,255,0.9)', lit: '#fff8ee' });
    const [x, y] = peak;
    c.strokeStyle = '#262b38';
    c.lineWidth = 2.2;
    c.lineCap = 'square';
    c.beginPath();
    c.moveTo(x, y + 2);
    c.lineTo(x, y - 32);
    c.moveTo(x - 8, y - 23);
    c.lineTo(x + 8, y - 23);
    c.stroke();
    const rime = across(l, [1.5, 3, 5]);
    c.fillStyle = '#eef5ff';
    for (let k = 0; k < 13; k++) {
      const yy = y - 31 + k * 2.5;
      c.beginPath();
      c.moveTo(x + 1.1, yy);
      c.lineTo(x + 1.1 + rime * (0.6 + 0.4 * Math.sin(k * 1.7)), yy + 1);
      c.lineTo(x + 1.1, yy + 2.2);
      c.fill();
    }
    for (let k = 0; k < 5; k++) {
      const xx = x - 7 + k * 3.2;
      c.beginPath();
      c.moveTo(xx, y - 21.9);
      c.lineTo(xx + rime * 0.8, y - 22.6);
      c.lineTo(xx + 2, y - 21.9);
      c.fill();
    }
  });
  const strength = across(l, [0.2, 0.6, 1]);
  // Spindrift: hundreds of grains torn off the crest, carried left by a
  // turbulent flow that dips down the lee side; drawn as short motion
  // streaks, with a faint veil every few grains for volume (no halo).
  const grainsP: (Particle & { ph: number })[] = [];
  let time = 0;
  const flow = (x: number, y: number, ph: number): Pt => {
    const d = clamp((peak[0] - x) / 160);
    const u = -(55 + 110 * strength) * (1 - 0.35 * d) * (1 + 0.25 * Math.sin(time * 1.3 + x * 0.02));
    const v = 26 * Math.sin(x * 0.045 + time * 2.4 + ph) * (0.3 + d) + 18 * d + 10 * Math.sin(y * 0.1 - time * 3);
    return [u, v];
  };
  return {
    step(dt) {
      time += dt;
      for (let i = 0; i < 420 * strength * dt; i++) {
        const x = peak[0] - 2 + rnd() * 30;
        const y = x < peak[0] ? peak[1] : peak[1] + (x - peak[0]) * 0.55;
        grainsP.push({ x, y: y - rnd() * 3, vx: 0, vy: -10 - rnd() * 20, life: 1.4 + rnd() * 1.8, age: 0, r: 0.4 + rnd() * 0.6, a: 0.35 + 0.45 * rnd(), ph: rnd() * 6 });
      }
      for (const p of grainsP) {
        p.age += dt;
        const [u, v] = flow(p.x, p.y, p.ph);
        p.vx += (u - p.vx) * Math.min(1, 4 * dt);
        p.vy += (v - p.vy) * Math.min(1, 2.5 * dt);
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      for (let i = grainsP.length - 1; i >= 0; i--) if (grainsP[i]!.age > grainsP[i]!.life || grainsP[i]!.x < -10) grainsP.splice(i, 1);
    },
    draw(c) {
      c.drawImage(mountain, 0, 0, W, H);
      c.strokeStyle = '#ffffff';
      c.lineCap = 'round';
      for (const p of grainsP) {
        const k = p.age / p.life;
        c.globalAlpha = p.a * Math.sin(Math.PI * Math.min(1, k * 1.1 + 0.05)) * clamp((p.x + 10) / 120);
        c.lineWidth = p.r;
        c.beginPath();
        c.moveTo(p.x, p.y);
        c.lineTo(p.x - p.vx * 0.03, p.y - p.vy * 0.03);
        c.stroke();
      }
      c.globalAlpha = 1;
      veil(c, 0.3);
    },
  };
};

