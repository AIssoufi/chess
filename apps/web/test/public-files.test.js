// @vitest-environment node
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { CSP_HEADER_NAME, EVERY_PAGE_PATTERN } from '../../../e2e/helpers/server/constants.js';
import { findHeaderValue, parseHeaderRules } from '../../../e2e/helpers/server/utils.js';

/** The folder whose files a build copies to the root of the site as they are. */
const PUBLIC_DIR = fileURLToPath(new URL('../public/', import.meta.url));

/** The address of the site, which the robots and the sitemap name. */
const SITE_URL = 'https://chess.issoufi.fr/';

/** The time that browsers keep to HTTPS after a visit, one year in seconds. */
const ONE_YEAR_IN_SECONDS = 31_536_000;
/**
 * Directives of the policy that only allow the files of the site: `worker-src` for the worker of
 * the engine and the service worker of the app (#363, ADR 0018).
 */
const SELF_ONLY_DIRECTIVES = [
  'default-src',
  'worker-src',
  'style-src',
  'img-src',
  'connect-src',
  'base-uri',
];
/** Directives of the policy that allow nothing. */
const NONE_DIRECTIVES = ['frame-ancestors', 'object-src'];
/** Sources that keep the policy strict: no 'unsafe-inline', 'unsafe-eval', hash or other host. */
const SAFE_SOURCES = ["'self'", "'none'"];
/**
 * The sources of the scripts: the files of the site, and the compilation of WebAssembly, which the
 * engine of the computer needs (#331) and which runs no JavaScript from a string.
 */
const SCRIPT_SOURCES = ["'self'", "'wasm-unsafe-eval'"];

/**
 * Reads a file of `public/`.
 *
 * @param {string} name File name, such as `robots.txt`.
 * @returns {string} Its content.
 */
function readPublicFile(name) {
  return readFileSync(join(PUBLIC_DIR, name), 'utf8');
}

/**
 * Reads the directives of a Content Security Policy. A browser ignores a directive written twice,
 * so the first one wins.
 *
 * @param {string} policy Value of the header, such as `default-src 'self'; object-src 'none'`.
 * @returns {Map<string, string[]>} The sources of each directive, its name in lower case.
 */
function parseContentSecurityPolicy(policy) {
  const directives = new Map();

  for (const directive of policy.split(';')) {
    const [name, ...sources] = directive.trim().split(/\s+/);
    const isNewDirective = name !== '' && !directives.has(name.toLowerCase());
    if (isNewDirective) directives.set(name.toLowerCase(), sources);
  }

  return directives;
}

describe('robots.txt', () => {
  const lines = readPublicFile('robots.txt').trim().split('\n');

  it('lets every crawler read the whole site', () => {
    expect(lines).toContain('User-agent: *');
    expect(lines).toContain('Allow: /');
    expect(lines.filter((line) => line.startsWith('Disallow:'))).toEqual([]);
  });

  it('points to the sitemap on the site domain', () => {
    expect(lines).toContain(`Sitemap: ${SITE_URL}sitemap.xml`);
  });
});

describe('sitemap.xml', () => {
  const sitemap = readPublicFile('sitemap.xml');

  it('is a sitemap of the sitemaps.org protocol', () => {
    expect(sitemap.startsWith('<?xml version="1.0" encoding="UTF-8"?>')).toBe(true);
    expect(sitemap).toContain('<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">');
  });

  it('lists the home page only', () => {
    const locations = [...sitemap.matchAll(/<loc>([^<]*)<\/loc>/g)].map(([, url]) => url);

    expect(locations).toEqual([SITE_URL]);
  });
});

describe('_headers', () => {
  const source = readPublicFile('_headers');
  const rules = parseHeaderRules(source);

  it('sends HSTS for one year on every page', () => {
    expect(rules.get(EVERY_PAGE_PATTERN)).toContain(
      `Strict-Transport-Security: max-age=${ONE_YEAR_IN_SECONDS}`
    );
  });

  it('keeps HSTS to this host, without includeSubDomains or preload', () => {
    const hstsLines = source.split('\n').filter((line) => line.includes('Strict-Transport'));

    expect(hstsLines).toHaveLength(1);
    expect(hstsLines[0]).not.toMatch(/includeSubDomains|preload/i);
  });

  describe('Content Security Policy', () => {
    const policyLines = source
      .split('\n')
      .filter((line) => line.trim().startsWith(`${CSP_HEADER_NAME}:`));
    const policy = findHeaderValue({
      headers: rules.get(EVERY_PAGE_PATTERN),
      name: CSP_HEADER_NAME,
    });
    const directives = parseContentSecurityPolicy(policy ?? '');

    it('is sent once, on every page', () => {
      expect(policyLines).toHaveLength(1);
      expect(policy).not.toBeNull();
    });

    it.each(SELF_ONLY_DIRECTIVES)('limits %s to the site itself', (name) => {
      expect(directives.get(name)).toEqual(["'self'"]);
    });

    it('limits script-src to the site, and to the WebAssembly of the engine', () => {
      expect(directives.get('script-src')).toEqual(SCRIPT_SOURCES);
    });

    it('names no directive beyond those that the site needs', () => {
      const expectedNames = ['script-src', ...SELF_ONLY_DIRECTIVES, ...NONE_DIRECTIVES];

      expect([...directives.keys()].sort()).toEqual(expectedNames.sort());
    });

    it.each(NONE_DIRECTIVES)('forbids every source in %s', (name) => {
      expect(directives.get(name)).toEqual(["'none'"]);
    });

    it('allows no inline code, eval or source outside the site', () => {
      const sources = [...directives.entries()]
        .filter(([name]) => name !== 'script-src')
        .flatMap(([, allowed]) => allowed);

      expect(sources.filter((allowed) => !SAFE_SOURCES.includes(allowed))).toEqual([]);
    });
  });
});

describe('parseContentSecurityPolicy', () => {
  it('reads the sources of each directive', () => {
    expect(parseContentSecurityPolicy("default-src 'self'; img-src 'self' data:")).toEqual(
      new Map([
        ['default-src', ["'self'"]],
        ['img-src', ["'self'", 'data:']],
      ])
    );
  });

  it('skips empty directives, extra spaces and a trailing semicolon', () => {
    expect(parseContentSecurityPolicy("  ; default-src   'self' ;;  ")).toEqual(
      new Map([['default-src', ["'self'"]]])
    );
  });

  it('keeps a directive without source', () => {
    expect(parseContentSecurityPolicy('upgrade-insecure-requests')).toEqual(
      new Map([['upgrade-insecure-requests', []]])
    );
  });

  it('keeps the first of a directive written twice, whatever its case', () => {
    expect(parseContentSecurityPolicy("script-src 'self'; SCRIPT-SRC 'unsafe-inline'")).toEqual(
      new Map([['script-src', ["'self'"]]])
    );
  });

  it('returns no directive for an empty policy', () => {
    expect(parseContentSecurityPolicy('')).toEqual(new Map());
    expect(parseContentSecurityPolicy(' ; ')).toEqual(new Map());
  });
});
