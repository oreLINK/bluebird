/**
 * Stage scenes of the solo tiles (tiles/solo/tileSoloStage.ts). Snow: the snow alert (a spruce loaded with snow) and the snow guns (a French snow lance at blue hour).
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
  curve,
  fir,
  grad,
  grain,
  lerp,
  poly,
  rnd,
  seeded,
  soft,
  spruce,
  veil,
  STAGE_W,
  STAGE_H,
} from './tileSoloStageKit';

const W = STAGE_W;
const H = STAGE_H;

// ------------------------------------------------------------ 1. Alerte neige
export const spruceStage: StageFactory = (l) => {
  const snow = across(l, [0.3, 0.55, 0.8, 1]);
  const haze = 0.25 + 0.4 * l;
  const tree = cached((c) => {
    // Farther spruces fading in the snowfall, then the near one.
    const rr = seeded(23);
    for (let x = 150; x < 300; x += 6 + rr() * 12) fir(c, x, 178 - rr() * 6, 26 + rr() * 30 * ((x - 150) / 150 + 0.4), rr(), snow);
    c.fillStyle = grad(c, 0, 60, 0, H, [
      [0, 'rgba(205,214,228,0)'],
      [1, `rgba(205,214,228,${haze})`],
    ]);
    c.fillRect(0, 60, W, H - 60);
    spruce(c, 326, 188, 152, 104, snow, 41);
  });
  const tips: Pt[] = [
    [300, 96],
    [312, 130],
    [318, 70],
    [296, 150],
  ];
  const clumps: Particle[] = [];
  let next = 1;
  return {
    step(dt) {
      next -= dt;
      if (next <= 0) {
        next = across(l, [5, 3.2, 2, 1.2]) * (0.6 + rnd() * 0.8);
        const [x, y] = tips[Math.floor(rnd() * tips.length)]!;
        for (let i = 0; i < 24 + 30 * l; i++)
          clumps.push({ x: x + (rnd() - 0.5) * 10, y: y + rnd() * 3, vx: (rnd() - 0.6) * 8, vy: 2 + rnd() * 10, life: 1.4, age: 0, r: 0.5 + rnd() * 1.6, a: 0.9 });
      }
      for (const p of clumps) {
        p.age += dt;
        p.vy += 150 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
      }
      for (let i = clumps.length - 1; i >= 0; i--) if (clumps[i]!.age > clumps[i]!.life) clumps.splice(i, 1);
    },
    draw(c) {
      c.drawImage(tree, 0, 0, W, H);
      c.fillStyle = '#f4f8ff';
      for (const p of clumps) {
        c.globalAlpha = p.a * (1 - p.age / p.life) ** 0.5;
        c.beginPath();
        c.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        c.fill();
      }
      c.globalAlpha = 1;
      veil(c, 0.35 + 0.3 * l);
    },
  };
};

// ------------------------------------------------------------ 2. Canons à neige
// A French snow lance at blue hour: the orange padded cover at its foot, the
// long tube, the small bend at the top and its head; the snow it throws goes
// further and further left, thicker and thicker, band by band.
export const snowGunStage: StageFactory = (l, b) => {
  const foot: Pt = [304, 168];
  const bend: Pt = [292, 52];
  const head: Pt = [282, 57];
  // The mouth of the nozzle (its head is turned by 0.35 rad), centre of the jet.
  const exit: Pt = [head[0] - 5.4 * Math.cos(0.35), head[1] - 5.4 * Math.sin(0.35)];
  const throwSpeed = across(l, [0, 52, 92, 140]);
  const rate = across(l, [0, 280, 650, 1200]);
  const wet = b === 1;
  const back = cached((c) => {
    c.fillStyle = grad(c, 0, 0, 0, 112, [
      [0, '#07122d'],
      [0.55, '#1a3266'],
      [1, '#5a76ad'],
    ]);
    c.fillRect(0, 0, W, 112);
    const r = seeded(5);
    for (let i = 0; i < 70; i++) {
      c.fillStyle = `rgba(255,255,255,${0.2 + 0.5 * r() ** 2})`;
      c.fillRect(r() * W, r() * 50, 0.8, 0.8);
    }
    alpine(c, { seed: 201, ctrl: [[-10, 108], [70, 82], [150, 96], [230, 70], [300, 92], [370, 80]], snowTop: '#8ea6d6', snowFoot: '#4a6299', shade: 'rgba(20,32,80,0.55)', rock: '#24304f', rockAmt: 0.45, rim: 'rgba(210,225,255,0.5)', haze: '#3f5a96' });
    const rr = seeded(52);
    for (let x = -4; x < W + 6; x += 2 + rr() * 4) {
      const y = 116 + rr() * 6;
      const h = 6 + rr() * 12;
      c.fillStyle = '#0a1530';
      poly(c, [
        [x, y - h],
        [x + h * 0.26, y],
        [x - h * 0.26, y],
      ]);
      c.fill();
      c.fillStyle = 'rgba(190,210,245,0.55)';
      poly(c, [
        [x, y - h],
        [x + h * 0.1, y - h * 0.62],
        [x - h * 0.1, y - h * 0.62],
      ]);
      c.fill();
    }
    c.fillStyle = grad(c, 0, 118, 0, H, [
      [0, '#7d93c4'],
      [1, '#4d6399'],
    ]);
    poly(c, [
      [-10, 122],
      [372, 116],
      [372, H + 4],
      [-10, H + 4],
    ]);
    c.fill();
    c.fillStyle = grain(c, 0.3) ?? '';
    c.fillRect(0, 116, W, H - 116);
    c.globalAlpha = 1;
  });
  const heap = across(l, [0, 3, 8, 14]);
  const parts: Particle[] = [];
  let carry = 0;
  const drawLance = (c: C) => {
    // The tube: leaning a little, lit on its right.
    c.lineCap = 'round';
    c.strokeStyle = '#141b2e';
    c.lineWidth = 3.4;
    c.beginPath();
    c.moveTo(foot[0], foot[1] - 30);
    c.lineTo(bend[0], bend[1] + 4);
    c.stroke();
    c.strokeStyle = grad(c, 296, 0, 304, 0, [
      [0, '#7f8aa6'],
      [0.55, '#e5eaf4'],
      [1, '#68728d'],
    ]);
    c.lineWidth = 2.4;
    c.stroke();
    // The small bend at the top, then the head pointing down the slope.
    c.strokeStyle = '#cfd6e4';
    c.lineWidth = 2.4;
    c.beginPath();
    c.moveTo(bend[0], bend[1] + 4);
    c.quadraticCurveTo(bend[0] - 1, bend[1] - 1, head[0] + 3, head[1] - 2);
    c.stroke();
    c.save();
    c.translate(head[0], head[1]);
    c.rotate(0.35);
    c.fillStyle = grad(c, 0, -3, 0, 3, [
      [0, '#eef2f8'],
      [1, '#69738d'],
    ]);
    c.beginPath();
    c.roundRect(-5, -2.6, 9, 5.2, 1.6);
    c.fill();
    c.fillStyle = '#1b2236';
    c.fillRect(-5.4, -2, 1.2, 4);
    c.restore();
    // The orange padded cover at its foot, snow on its top, a seam or two.
    const [fx, fy] = foot;
    c.fillStyle = grad(c, fx - 5.5, 0, fx + 5.5, 0, [
      [0, '#b84a05'],
      [0.35, '#ff8a26'],
      [0.6, '#ffa04a'],
      [1, '#c45405'],
    ]);
    c.beginPath();
    c.roundRect(fx - 5.5, fy - 34, 11, 36, [4, 4, 1, 1]);
    c.fill();
    c.strokeStyle = 'rgba(120,40,0,0.5)';
    c.lineWidth = 0.6;
    for (const yy of [fy - 24, fy - 12]) {
      c.beginPath();
      c.moveTo(fx - 5.5, yy);
      c.quadraticCurveTo(fx, yy + 1.4, fx + 5.5, yy);
      c.stroke();
    }
    c.fillStyle = '#f2f6fd';
    c.beginPath();
    c.ellipse(fx, fy - 34, 5.8, 1.8, 0, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.ellipse(fx, fy + 1, 9, 2.6, 0, 0, Math.PI * 2);
    c.fill();
    // Hose and cable across the snow.
    c.strokeStyle = '#161d30';
    c.lineWidth = 1.6;
    c.beginPath();
    c.moveTo(fx + 4, fy - 4);
    c.quadraticCurveTo(fx + 20, fy + 2, 372, fy - 2);
    c.stroke();
  };
  return {
    step(dt) {
      carry += rate * dt;
      while (carry >= 1) {
        carry -= 1;
        const sp = throwSpeed * (0.6 + rnd() * 0.6);
        const a = Math.PI + 0.35 + (rnd() - 0.5) * 0.3;
        const side = (rnd() - 0.5) * 2.4;
        parts.push({ x: exit[0] - Math.sin(0.35) * side, y: exit[1] + Math.cos(0.35) * side, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 2.6 + rnd() * 2.4, age: 0, r: 0.35 + rnd() * (wet ? 1.3 : 0.9), a: 0.5 + rnd() * 0.5 });
      }
      const wind = across(l, [0, 3, 8, 14]);
      for (const p of parts) {
        p.age += dt;
        p.vx = p.vx * (1 - 0.55 * dt) - wind * dt;
        p.vy = p.vy * (1 - 0.55 * dt) + (wet ? 34 : 22) * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt + Math.sin(p.age * 2.4 + p.r * 11) * 0.06;
      }
      for (let i = parts.length - 1; i >= 0; i--) if (parts[i]!.age > parts[i]!.life || parts[i]!.y > 150 || parts[i]!.x < -10) parts.splice(i, 1);
    },
    draw(c) {
      c.drawImage(back, 0, 0, W, H);
      if (heap > 0.5) {
        const cx = lerp(270, 150, l);
        curve(c, [[cx - 90, 176], [cx - 40, 170 - heap * 0.7], [cx, 168 - heap], [cx + 50, 170 - heap * 0.6], [cx + 100, 176]], false);
        c.lineTo(cx + 100, 180);
        c.lineTo(cx - 90, 180);
        c.fillStyle = grad(c, 0, 168 - heap, 0, 176, [
          [0, '#e8eefb'],
          [1, '#8ea2cf'],
        ]);
        c.fill();
      }
      // Mist of the plume, then its grains.
      const s = soft();
      c.save();
      c.globalCompositeOperation = 'screen';
      parts.forEach((p, i) => {
        if (i % 5) return;
        const k = p.age / p.life;
        const size = 6 + 26 * k;
        c.globalAlpha = 0.05 * (1 - k) * (wet ? 1.3 : 1);
        c.drawImage(s, p.x - size / 2, p.y - size / 2, size, size);
      });
      c.restore();
      c.fillStyle = wet ? '#d3ddec' : '#ffffff';
      for (const p of parts) {
        c.globalAlpha = p.a * (1 - p.age / p.life);
        c.beginPath();
        c.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        c.fill();
      }
      c.globalAlpha = 1;
      drawLance(c);
      veil(c, 0.3);
    },
  };
};

