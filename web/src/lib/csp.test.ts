import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { contentSecurityPolicy, goatCounterOrigin, inlineScripts, scriptHash, withCsp } from './csp';

const page = `<!doctype html>
<html>
  <head>
    <meta charset="UTF-8" />
    <script>
      var a = 1;
    </script>
    <script data-goatcounter="https://abc.goatcounter.com/count" async src="/vendor/goatcounter/count.js"></script>
  </head>
  <body><script type="module" crossorigin src="/assets/index.js"></script></body>
</html>`;

/** The directives of a policy, by name. */
function directives(policy: string): Map<string, string[]> {
  return new Map(
    policy.split(';').map((part) => {
      const [name = '', ...values] = part.trim().split(/\s+/);
      return [name, values];
    }),
  );
}

describe('inlineScripts', () => {
  it('keeps the scripts without src, as written', () => {
    expect(inlineScripts(page)).toEqual(['\n      var a = 1;\n    ']);
  });
});

describe('scriptHash', () => {
  it('is the base64 SHA-256 of the exact text', () => {
    const code = '\n      var a = 1;\n    ';
    const expected = createHash('sha256').update(code).digest('base64');
    expect(scriptHash(code)).toBe(`'sha256-${expected}'`);
  });
});

describe('goatCounterOrigin', () => {
  it('reads the origin of the endpoint', () => {
    expect(goatCounterOrigin(page)).toBe('https://abc.goatcounter.com');
    expect(goatCounterOrigin('<html></html>')).toBeNull();
  });
});

describe('contentSecurityPolicy', () => {
  const policy = directives(contentSecurityPolicy(page));

  it('allows only the site and the hashed inline scripts to run', () => {
    expect(policy.get('script-src')).toEqual(["'self'", scriptHash('\n      var a = 1;\n    ')]);
    expect(policy.get('script-src')).not.toContain("'unsafe-inline'");
    expect(policy.get('script-src')).not.toContain("'unsafe-eval'");
    expect(policy.get('default-src')).toEqual(["'self'"]);
    expect(policy.get('object-src')).toEqual(["'none'"]);
    expect(policy.get('frame-src')).toEqual(["'none'"]);
    expect(policy.get('base-uri')).toEqual(["'self'"]);
  });

  it('lets the counter reach its endpoint only', () => {
    expect(policy.get('connect-src')).toEqual(["'self'", 'https://abc.goatcounter.com']);
    expect(policy.get('img-src')).toEqual(["'self'", 'data:', 'blob:', 'https://abc.goatcounter.com']);
  });
});

describe('withCsp', () => {
  it('puts the policy right after the charset, before any script', () => {
    const html = withCsp(page);
    const meta = html.indexOf('http-equiv="Content-Security-Policy"');
    expect(meta).toBeGreaterThan(html.indexOf('<meta charset'));
    expect(meta).toBeLessThan(html.indexOf('<script'));
  });

  it('refuses a page without charset or with a policy already', () => {
    expect(() => withCsp('<html><head></head></html>')).toThrow(/charset/);
    expect(() => withCsp(withCsp(page))).toThrow(/already/);
  });

  it('covers the real index.html', () => {
    const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
    const policy = directives(contentSecurityPolicy(html));
    const scripts = inlineScripts(html);
    expect(scripts.length).toBeGreaterThan(0);
    for (const code of scripts) expect(policy.get('script-src')).toContain(scriptHash(code));
    expect(policy.get('connect-src')).toContain(goatCounterOrigin(html));
    // A policy written by hand in index.html would break the dev server.
    expect(html).not.toMatch(/http-equiv="Content-Security-Policy"/i);
  });
});
