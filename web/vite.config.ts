/// <reference types="vitest/config" />
import { fileURLToPath } from 'node:url';
import yaml from '@rollup/plugin-yaml';
import { svelte } from '@sveltejs/vite-plugin-svelte';
import { defineConfig } from 'vite';

// The YAML files in ../config are the single source of truth for massifs,
// KPIs, tiles and layout. They are bundled at build time, so changing the
// layout only needs a rebuild (done automatically on every merge into main).
const configDir = fileURLToPath(new URL('../config', import.meta.url));

export default defineConfig({
  // Absolute base: real paths (`/stations/pyrenees/cauterets/`) need assets
  // addressed from the site root. `BASE_PATH` is the GitHub Pages sub-path
  // (`/bluebird/`, set by deploy.yml from the repository name); `/` locally.
  base: process.env.BASE_PATH || '/',
  plugins: [svelte(), yaml()],
  resolve: {
    alias: { '@config': configDir },
  },
  server: {
    fs: { allow: ['..'] },
  },
  build: {
    target: 'es2022',
  },
  test: {
    include: ['src/**/*.test.ts'],
    environment: 'node',
  },
});
