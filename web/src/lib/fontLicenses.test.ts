import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * The SIL Open Font License lets the site ship its fonts only with their
 * copyright notice and the licence (condition 2). The built site serves a copy
 * of each font package's LICENSE under `licenses/` (web/public/licenses/),
 * kept byte for byte with the installed package; a font imported by
 * `main.ts` without its licence there fails here.
 */
const root = new URL('../../', import.meta.url);
const read = (path: string) => readFileSync(new URL(path, root), 'utf8');

/** Font packages imported by main.ts → the licence file served with the site. */
const FONTS: Record<string, string> = {
  '@fontsource-variable/sora': 'sora-OFL.txt',
  '@fontsource/barlow-semi-condensed': 'barlow-semi-condensed-OFL.txt',
};

describe('font licences', () => {
  const imported = [...read('src/main.ts').matchAll(/import '(@fontsource[^/']*\/[^/']+)/g)].map((m) => m[1] ?? '');

  it('ships a licence for every font the site imports', () => {
    expect(imported.length).toBeGreaterThan(0);
    for (const pkg of imported) expect(FONTS[pkg], pkg).toBeDefined();
    expect(readdirSync(new URL('public/licenses/', root)).sort()).toEqual(Object.values(FONTS).sort());
  });

  it.each(Object.entries(FONTS))('serves the licence of %s as installed', (pkg, file) => {
    const shipped = read(`public/licenses/${file}`);
    expect(shipped).toBe(read(`node_modules/${pkg}/LICENSE`));
    expect(shipped).toMatch(/^Copyright /);
    expect(shipped).toContain('SIL Open Font License, Version 1.1');
  });
});
