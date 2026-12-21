import { describe, expect, it } from 'vitest';
import { MAX, type Scene, SoloCanvas, across, easeScene, fade, mix, paintsSky, rgbaOf, sceneOf, seeded, usesCanvas } from './tileSoloScene';

describe('sceneOf', () => {
  it('draws nothing without a value, for 0 cm of snow or a mild day', () => {
    expect(usesCanvas(sceneOf('snow', null))).toBe(false);
    expect(usesCanvas(sceneOf('snow', 0))).toBe(false);
    expect(sceneOf('snow', 0).sky).toBe(0);
    expect(sceneOf('cold', 0).frost).toBe(0);
    expect(sceneOf('cold', 0).sparkles).toBe(0);
    expect(usesCanvas(sceneOf('none', 1))).toBe(false);
  });

  it('grows with the strength, band after band', () => {
    const bands = [0.25, 0.5, 0.75, 1];
    const snow = bands.map((s) => sceneOf('snow', s));
    snow.slice(1).forEach((scene, i) => {
      expect(scene.flakes).toBeGreaterThan(snow[i]!.flakes);
      expect(scene.fall).toBeGreaterThan(snow[i]!.fall);
    });
    expect(snow[3]!.flakes).toBe(MAX.flakes);
    // The snowstorm slants with the wind; the sky, the gusts and the blurred
    // flakes close to the eye grow with the snow.
    expect(snow[3]!.drift).toBeLessThan(snow[0]!.drift);
    snow.slice(1).forEach((scene, i) => {
      expect(scene.sky).toBeGreaterThan(snow[i]!.sky);
      expect(scene.turbulence).toBeGreaterThan(snow[i]!.turbulence);
      expect(scene.bokeh).toBeGreaterThanOrEqual(snow[i]!.bokeh);
    });
    expect(snow[3]!.bokeh).toBe(MAX.bokeh);
    expect(sceneOf('snow', 0).bokeh).toBe(0);
    const wind = bands.map((s) => sceneOf('wind', s));
    expect(wind[3]!.streaks).toBeGreaterThan(wind[0]!.streaks);
    expect(wind[0]!.blown).toBe(0);
    expect(wind[3]!.blown).toBe(MAX.blown);
  });

  it('raises the windsock with the speed shown, under a sky that greys and races', () => {
    const steps = [0, 0.2, 0.4, 0.6, 0.8, 1].map((s) => sceneOf('wind', s));
    // The sock follows the strength itself (the value's place along the bands).
    steps.forEach((scene, i) => expect(scene.sock).toBeCloseTo(i * 0.2));
    steps.slice(1).forEach((scene, i) => {
      expect(scene.breeze).toBeGreaterThan(steps[i]!.breeze);
      expect(scene.gust).toBeGreaterThan(steps[i]!.gust);
      expect(scene.blue).toBeLessThan(steps[i]!.blue);
      expect(scene.deck).toBeGreaterThanOrEqual(steps[i]!.deck);
    });
    // Calm air still draws the sock, hanging, under a blue sky; no blown snow
    // before the closures band.
    const calm = steps[0]!;
    expect(usesCanvas(calm)).toBe(true);
    expect(calm.blue).toBe(1);
    expect(calm.blown).toBe(0);
    expect(sceneOf('wind', 1).blown).toBe(MAX.blown);
    expect(sceneOf('wind', 1).deck).toBe(MAX.deck);
    expect(paintsSky('wind')).toBe(true);
  });

  it('buries the snow stake with the depth shown, rimed with ice at the summit', () => {
    const base = [0, 0.25, 0.5, 1].map((s) => sceneOf('stake', s));
    // The depth follows the strength itself (the value's place along the bands).
    base.forEach((scene, i) => expect(scene.depth).toBe([0, 0.25, 0.5, 1][i]));
    // No snow still draws the whole stake; a few flakes, no ice at the base.
    expect(usesCanvas(base[0]!)).toBe(true);
    expect(base[0]!.stake).toBe(1);
    expect(base[3]!.rime).toBe(0);
    const summit = sceneOf('summit_stake', 0.5);
    expect(summit.depth).toBe(0.5);
    // At the top: rime ice (less than the iciest), a stronger wind.
    expect(summit.rime).toBeGreaterThan(0.5);
    expect(summit.rime).toBeLessThan(1);
    expect(summit.drift).toBeLessThan(base[2]!.drift);
    expect(summit.flakes).toBeGreaterThan(base[2]!.flakes);
    expect(usesCanvas(sceneOf('stake', null))).toBe(false);
    expect(paintsSky('stake')).toBe(true);
    expect(paintsSky('summit_stake')).toBe(true);
  });

  it('pours more, faster and brighter champagne bubbles cru by cru', () => {
    const crus = [0, 0.25, 0.5, 0.75, 1].map((s) => sceneOf('bubbles', s));
    crus.slice(1).forEach((scene, i) => {
      expect(scene.bubbles).toBeGreaterThan(crus[i]!.bubbles);
      expect(scene.rise).toBeGreaterThan(crus[i]!.rise);
      expect(scene.fizz).toBeGreaterThan(crus[i]!.fizz);
    });
    expect(usesCanvas(crus[0]!)).toBe(true);
    expect(crus[0]!.twinkle).toBe(0);
    expect(crus[4]!.bubbles).toBe(MAX.bubbles);
    expect(crus[4]!.twinkle).toBe(1);
    expect(paintsSky('bubbles')).toBe(false);
  });

  it('turns the sunset to fire band after band, from a grey deck to a clear sky and Venus', () => {
    const bands = [0, 1 / 3, 2 / 3, 1].map((s) => sceneOf('sunset', s));
    const [grey, broken, cirrus, clear] = bands as [Scene, Scene, Scene, Scene];
    bands.forEach((scene) => {
      expect(scene.dusk).toBe(1);
      expect(usesCanvas(scene)).toBe(true);
    });
    bands.slice(1).forEach((scene, i) => {
      expect(scene.afterglow).toBeGreaterThan(bands[i]!.afterglow);
      expect(scene.overcast).toBeLessThanOrEqual(bands[i]!.overcast);
    });
    expect(grey.overcast).toBe(1);
    expect(grey.afterglow).toBe(0);
    expect(grey.shafts).toBe(0);
    expect(broken.broken).toBe(1);
    expect(cirrus.cirrus).toBeGreaterThan(broken.cirrus);
    expect(cirrus.cirrus).toBeGreaterThan(clear.cirrus);
    expect(clear.overcast).toBe(0);
    expect(clear.broken).toBe(0);
    expect(clear.venus).toBe(1);
    expect(usesCanvas(sceneOf('sunset', null))).toBe(false);
    expect(paintsSky('sunset')).toBe(true);
  });

  it('clears the sky band after band, from a grey deck to full sun over fresh snow', () => {
    const bands = [0, 1 / 3, 2 / 3, 1].map((s) => sceneOf('bluebird', s));
    const [overcast, pierced, spells, full] = bands as [Scene, Scene, Scene, Scene];
    // Grey deck and haze give way to blue, the sun grows brighter.
    bands.slice(1).forEach((scene, i) => {
      expect(scene.deck).toBeLessThanOrEqual(bands[i]!.deck);
      expect(scene.sky).toBeLessThan(bands[i]!.sky);
      expect(scene.blue).toBeGreaterThan(bands[i]!.blue);
      expect(scene.sun).toBeGreaterThan(bands[i]!.sun);
      expect(scene.ridge).toBeGreaterThan(bands[i]!.ridge);
      expect(scene.rays).toBeGreaterThan(bands[i]!.rays);
    });
    expect(overcast.deck).toBe(MAX.deck);
    expect(pierced.deck).toBeLessThan(overcast.deck);
    expect(spells.deck).toBe(0);
    expect(full.deck).toBe(0);
    expect(overcast.blue).toBe(0);
    expect(full.blue).toBe(1);
    // Big cumulus and beams when the sun pierces, a few clouds in the spells.
    expect(overcast.cumulus).toBe(0);
    expect(pierced.cumulus).toBeGreaterThan(spells.cumulus);
    expect(spells.cumulus).toBeGreaterThan(full.cumulus);
    expect(pierced.beams).toBeGreaterThan(spells.beams);
    expect(overcast.beams).toBe(0);
    expect(full.beams).toBe(0);
    // Lens flare and glints of fresh snow belong to the sunny bands.
    expect(overcast.rays).toBe(0);
    expect(full.rays).toBe(1);
    expect(pierced.flare).toBe(0);
    expect(full.flare).toBe(1);
    expect(overcast.glitter).toBe(0);
    expect(full.glitter).toBe(MAX.glitter);
    // The sky is painted at every band; nothing without a value.
    bands.forEach((scene) => expect(usesCanvas(scene)).toBe(true));
    expect(usesCanvas(sceneOf('sun', null))).toBe(false);
    expect(paintsSky('bluebird')).toBe(true);
    expect(paintsSky('snow')).toBe(false);
  });

  it('draws a sky less and less cloudy for the sun, without snow', () => {
    const bands = [0, 1 / 3, 2 / 3, 1].map((s) => sceneOf('sun', s));
    bands.slice(1).forEach((scene, i) => {
      // The grey deck breaks up first, then the cumulus thin out.
      expect(scene.deck).toBeLessThanOrEqual(bands[i]!.deck);
      if (i > 0) expect(scene.cumulus).toBeLessThan(bands[i]!.cumulus);
      expect(scene.blue).toBeGreaterThan(bands[i]!.blue);
      expect(scene.sun).toBeGreaterThan(bands[i]!.sun);
      expect(scene.glare).toBeGreaterThan(bands[i]!.glare);
    });
    expect(bands[0]!.deck).toBe(MAX.deck);
    expect(bands[3]!.deck + bands[3]!.cumulus).toBe(0);
    expect(bands[0]!.glare).toBe(0);
    expect(bands[3]!.glare).toBe(1);
    // No snow: no ridge, no glints.
    bands.forEach((scene) => {
      expect(scene.ridge).toBe(0);
      expect(scene.glitter).toBe(0);
      expect(usesCanvas(scene)).toBe(true);
    });
    expect(sceneOf('bluebird', 1).glare).toBe(0);
    expect(paintsSky('sun')).toBe(true);
  });

  it('reads a table band by band, linear between bands', () => {
    expect(across(0, [1, 0.5, 0.1, 0])).toBe(1);
    expect(across(1 / 3, [1, 0.5, 0.1, 0])).toBeCloseTo(0.5);
    expect(across(1, [1, 0.5, 0.1, 0])).toBe(0);
    expect(across(1 / 6, [1, 0.5, 0.1, 0])).toBeCloseTo(0.75);
    expect(across(2, [0, 1])).toBe(1);
  });

  it('mixes two token colours', () => {
    expect(mix('#000000', '#ffffff', 0.5)).toBe('rgba(128, 128, 128, 1)');
    expect(mix('rgba(0, 0, 0, 0)', '#ffffffcc', 1)).toBe('rgba(255, 255, 255, 0.8)');
    expect(mix('#102030', '#ffffff', 0)).toBe('rgba(16, 32, 48, 1)');
  });

  it('freezes the pane band after band', () => {
    const bands = [0, 1 / 3, 2 / 3, 1].map((s) => sceneOf('cold', s));
    bands.slice(1).forEach((scene, i) => {
      expect(scene.frost).toBeGreaterThan(bands[i]!.frost);
      expect(scene.chill).toBeGreaterThan(bands[i]!.chill);
      expect(scene.sparkles).toBeGreaterThanOrEqual(bands[i]!.sparkles);
    });
    // Mild: clear glass, painted but not frozen; intense: frozen and sparkling.
    expect(bands[0]!.pane).toBe(1);
    expect(bands[0]!.frost).toBe(0);
    expect(bands[3]!.frost).toBe(1);
    expect(bands[3]!.sparkles).toBe(MAX.sparkles);
    bands.forEach((scene) => expect(usesCanvas(scene)).toBe(true));
    expect(usesCanvas(sceneOf('cold', null))).toBe(false);
    expect(paintsSky('cold')).toBe(true);
  });

  it('eases from one scene to the next', () => {
    const from = sceneOf('snow', 0.25);
    const to = sceneOf('snow', 1);
    const mid = easeScene(from, to, 0.1);
    expect(mid.flakes).toBeGreaterThan(from.flakes);
    expect(mid.flakes).toBeLessThan(to.flakes);
    expect(easeScene(from, to, 10).flakes).toBeCloseTo(to.flakes);
  });

  it('draws the same particles at every load', () => {
    const a = seeded(7);
    const b = seeded(7);
    const values = [a(), a(), a()];
    expect([b(), b(), b()]).toEqual(values);
    values.forEach((v) => expect(v).toBeGreaterThanOrEqual(0));
    values.forEach((v) => expect(v).toBeLessThan(1));
  });

  it('fades a token colour', () => {
    expect(fade('rgba(255, 255, 255, 0.8)', 0.5)).toBe('rgba(255, 255, 255, 0.4)');
    expect(fade('#4a6a96', 1)).toBe('rgba(74, 106, 150, 1)');
  });

  it('reads the colours of the minified build (8-digit hex)', () => {
    // `rgba(70, 98, 138, 0.9)` becomes `#46628ae6` in the production CSS.
    expect(rgbaOf('#46628ae6')).toEqual([70, 98, 138, 0.902]);
    expect(rgbaOf('#ffffffd9')).toEqual([255, 255, 255, 0.851]);
    expect(rgbaOf('#fff')).toEqual([255, 255, 255, 1]);
    expect(rgbaOf('rgba(255, 196, 80, 0.42)')).toEqual([255, 196, 80, 0.42]);
  });
});

describe('windsock', () => {
  /** A canvas painter without a drawing context: only the simulation runs. */
  const painter = (strength: number) => {
    const p = new SoloCanvas({ getContext: () => null, width: 0, height: 0 } as unknown as HTMLCanvasElement);
    p.resize(358, 172);
    p.scene = sceneOf('wind', strength);
    p.draw();
    return p;
  };
  const cloth = (p: SoloCanvas) => (p as unknown as { sock: { x: number; y: number; z: number }[] }).sock;

  it('hangs in calm air and stands straight out in a storm', () => {
    const calm = cloth(painter(0));
    const storm = cloth(painter(1));
    const length = (pts: { x: number; y: number }[]) => Math.hypot(pts.at(-1)!.x - pts[0]!.x, pts.at(-1)!.y - pts[0]!.y);
    expect(calm.at(-1)!.y - calm[0]!.y).toBeGreaterThan(0.8 * length(calm));
    expect(calm[0]!.x - storm.at(-1)!.x).toBeGreaterThan(0.75 * length(storm));
    expect(Math.abs(storm.at(-1)!.y - storm[0]!.y)).toBeLessThan(0.3 * length(storm));
  });

  it('draws the tip without jerks on an uneven 120 Hz screen, from the start', () => {
    // The tip as drawn (between two simulated steps) never jumps in speed.
    for (const strength of [0.05, 0.25, 0.6, 1]) {
      const p = painter(strength);
      const pose = () => (p as unknown as { sockPose: () => { x: number; y: number }[] }).sockPose().at(-1)!;
      const tips: { x: number; y: number }[] = [];
      for (let frame = 0; frame < 360; frame++) {
        p.step(1 / 120 + (frame % 3 === 0 ? 0.0018 : -0.0009));
        tips.push(pose());
      }
      let jerk = 0;
      for (let i = 2; i < tips.length; i++) {
        jerk = Math.max(
          jerk,
          Math.hypot(tips[i]!.x - 2 * tips[i - 1]!.x + tips[i - 2]!.x, tips[i]!.y - 2 * tips[i - 1]!.y + tips[i - 2]!.y),
        );
      }
      expect(jerk).toBeLessThan(1);
    }
  });

  it('moves smoothly and keeps its length while the wind blows', () => {
    const p = painter(0.6);
    const before = cloth(p).map((q) => ({ ...q }));
    let jump = 0;
    let previous = cloth(p).at(-1)!;
    for (let frame = 0; frame < 180; frame++) {
      p.step(1 / 60);
      const tip = cloth(p).at(-1)!;
      jump = Math.max(jump, Math.hypot(tip.x - previous.x, tip.y - previous.y));
      previous = { ...tip };
    }
    const after = cloth(p);
    // It moved, never by more than a few pixels a frame, and the cloth did not stretch.
    expect(Math.hypot(after.at(-1)!.x - before.at(-1)!.x, after.at(-1)!.y - before.at(-1)!.y)).toBeGreaterThan(0.5);
    expect(jump).toBeLessThan(4);
    for (let i = 1; i < after.length; i++) {
      const a = after[i - 1]!;
      const b = after[i]!;
      expect(Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z)).toBeCloseTo(90 / 22, 0);
    }
  });
});
