/**
 * Content-Security-Policy of the built site (README.md "Content-Security-Policy").
 *
 * GitHub Pages cannot send HTTP headers, so the policy is a `<meta
 * http-equiv>` written into the built `index.html` by the `bluebird-csp`
 * plugin of `vite.config.ts` (build only: the dev server needs inline
 * scripts and a websocket). Every prerendered page is a copy of it.
 *
 * Nothing is hand-copied: the hash of each inline script and the
 * GoatCounter endpoint are read from the HTML itself, so editing the theme
 * script or the endpoint keeps the policy right. Used at build time only
 * (Node), never imported by the site.
 */
import { createHash } from 'node:crypto';

/** The inline scripts of a page (a `<script>` without `src`), as written. */
export function inlineScripts(html: string): string[] {
  const scripts: string[] = [];
  for (const match of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/g)) {
    const attributes = match[1] ?? '';
    if (!/\ssrc\s*=/.test(attributes)) scripts.push(match[2] ?? '');
  }
  return scripts;
}

/** CSP source of an inline script: `'sha256-…'` of its exact text. */
export function scriptHash(code: string): string {
  return `'sha256-${createHash('sha256').update(code, 'utf8').digest('base64')}'`;
}

/** Origin of the GoatCounter endpoint (`data-goatcounter`), if any. */
export function goatCounterOrigin(html: string): string | null {
  const endpoint = html.match(/\sdata-goatcounter="([^"]+)"/)?.[1];
  return endpoint ? new URL(endpoint).origin : null;
}

/**
 * The policy of a page. Scripts: the site's own files and the inline
 * scripts of this HTML by hash (no `unsafe-inline`, no `eval`). Styles
 * allow inline ones: Svelte writes `style` attributes in its templates.
 * Network: the site's own files (payloads) and the GoatCounter endpoint
 * (`sendBeacon`, or its image fallback). Images also from `data:` and
 * `blob:` (the share image is drawn from SVG data URLs and a canvas).
 */
export function contentSecurityPolicy(html: string): string {
  const counter = goatCounterOrigin(html);
  const extra = counter ? ` ${counter}` : '';
  const hashes = [...new Set(inlineScripts(html).map(scriptHash))];
  return [
    "default-src 'self'",
    `script-src 'self'${hashes.map((hash) => ` ${hash}`).join('')}`,
    "style-src 'self' 'unsafe-inline'",
    `img-src 'self' data: blob:${extra}`,
    "font-src 'self' data:",
    `connect-src 'self'${extra}`,
    "manifest-src 'self'",
    "frame-src 'none'",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    'upgrade-insecure-requests',
  ].join('; ');
}

/**
 * The HTML with its policy as the first element after `<meta charset>`,
 * before any script or link it governs. Throws when there is no charset
 * meta or a policy is already there.
 */
export function withCsp(html: string): string {
  if (/http-equiv="Content-Security-Policy"/i.test(html)) {
    throw new Error('index.html already has a Content-Security-Policy');
  }
  const charset = html.match(/<meta charset="[^"]*"\s*\/?>/i);
  if (!charset || charset.index === undefined) throw new Error('index.html has no <meta charset>');
  const at = charset.index + charset[0].length;
  const meta = `\n    <meta http-equiv="Content-Security-Policy" content="${contentSecurityPolicy(html)}" />`;
  return html.slice(0, at) + meta + html.slice(at);
}
