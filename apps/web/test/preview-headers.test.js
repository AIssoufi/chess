// @vitest-environment node
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it, vi } from 'vitest';
import { createHeadersMiddleware, previewHeaders } from '../scripts/preview-headers/plugin.js';
import { PREVIEW_HEADERS_PLUGIN_NAME } from '../scripts/preview-headers/constants.js';
import {
  findPathHeaders,
  matchesHeaderPattern,
  readRequestPath,
} from '../scripts/preview-headers/utils.js';

/** Rules of `_headers` as `parseHeaderRules` reads them: the hashed files, then every page. */
const RULES = new Map([
  ['/assets/*', ['Cache-Control: public, max-age=31536000, immutable']],
  ['/*', ["Content-Security-Policy: default-src 'self'", 'X-Content-Type-Options: nosniff']],
]);

describe('matchesHeaderPattern', () => {
  it.each([
    ['/*', '/'],
    ['/*', '/partie/locale'],
    ['/assets/*', '/assets/index-Q0PjKir-.js'],
    ['/assets/*', '/assets/'],
    ['/sw.js', '/sw.js'],
  ])('matches %s with %s', (pattern, pathname) => {
    expect(matchesHeaderPattern({ pattern, pathname })).toBe(true);
  });

  it.each([
    ['/assets/*', '/engine/COPYING'],
    ['/assets/*', '/assets'],
    ['/sw.js', '/sw.js.map'],
    ['/sw.js', '/'],
    ['/partie/:id', '/partie/locale'],
  ])('does not match %s with %s', (pattern, pathname) => {
    expect(matchesHeaderPattern({ pattern, pathname })).toBe(false);
  });

  it.each([
    ['an empty pattern', { pattern: '', pathname: '/' }],
    ['a missing pattern', { pathname: '/' }],
    ['a missing path', { pattern: '/*' }],
    ['a pattern that is not a string', { pattern: 42, pathname: '/' }],
    ['a path that is not a string', { pattern: '/*', pathname: null }],
  ])('matches nothing with %s', (_, params) => {
    expect(matchesHeaderPattern(params)).toBe(false);
  });
});

describe('readRequestPath', () => {
  it.each([
    ['/', '/'],
    ['/partie/locale', '/partie/locale'],
    ['/partie/locale?niveau=3#coups', '/partie/locale'],
    ['/assets/index.js?v=2', '/assets/index.js'],
  ])('reads %s as %s', (url, pathname) => {
    expect(readRequestPath(url)).toBe(pathname);
  });

  it.each([
    ['undefined', undefined],
    ['null', null],
    ['a number', 404],
  ])('reads the root for an address that is %s', (_, url) => {
    expect(readRequestPath(url)).toBe('/');
  });
});

describe('findPathHeaders', () => {
  it('gives a hashed file the headers of its rule and those of every page, in order', () => {
    expect(findPathHeaders({ rules: RULES, pathname: '/assets/index.js' })).toEqual([
      { name: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
      { name: 'Content-Security-Policy', value: "default-src 'self'" },
      { name: 'X-Content-Type-Options', value: 'nosniff' },
    ]);
  });

  it('gives a page and the service worker the headers of every page alone', () => {
    const pageHeaders = [
      { name: 'Content-Security-Policy', value: "default-src 'self'" },
      { name: 'X-Content-Type-Options', value: 'nosniff' },
    ];

    expect(findPathHeaders({ rules: RULES, pathname: '/partie/locale' })).toEqual(pageHeaders);
    expect(findPathHeaders({ rules: RULES, pathname: '/sw.js' })).toEqual(pageHeaders);
  });

  it('leaves out a line that is not a header', () => {
    const rules = new Map([['/*', ['not a header', 'Referrer-Policy: same-origin']]]);

    expect(findPathHeaders({ rules, pathname: '/' })).toEqual([
      { name: 'Referrer-Policy', value: 'same-origin' },
    ]);
  });

  it('gives nothing for a path that no rule matches', () => {
    const rules = new Map([['/assets/*', ['Cache-Control: no-cache']]]);

    expect(findPathHeaders({ rules, pathname: '/engine/COPYING' })).toEqual([]);
  });

  it.each([
    ['empty rules', new Map()],
    ['missing rules', undefined],
    ['rules that are not a Map', { '/*': ['X-Content-Type-Options: nosniff'] }],
  ])('gives nothing for %s', (_, rules) => {
    expect(findPathHeaders({ rules, pathname: '/' })).toEqual([]);
  });
});

/**
 * Runs a middleware on a request, as a Connect server does.
 *
 * @param {object} params
 * @param {ReturnType<typeof createHeadersMiddleware>} params.middleware The middleware.
 * @param {object} [params.request] The request.
 * @returns {{ headers: Map<string, string>, next: import('vitest').Mock }} The headers set on the
 *   response, and the callback that hands the request to the next middleware.
 */
function runMiddleware({ middleware, request }) {
  const headers = new Map();
  const response = { setHeader: (name, value) => headers.set(name, value) };
  const next = vi.fn();
  middleware(request, response, next);
  return { headers, next };
}

describe('createHeadersMiddleware', () => {
  it('sets the headers of the path, then hands the request on', () => {
    const middleware = createHeadersMiddleware(RULES);

    const { headers, next } = runMiddleware({ middleware, request: { url: '/salon?x=1' } });

    expect(Object.fromEntries(headers)).toEqual({
      'Content-Security-Policy': "default-src 'self'",
      'X-Content-Type-Options': 'nosniff',
    });
    expect(next).toHaveBeenCalledOnce();
  });

  it('reads a request without an address as the root', () => {
    const middleware = createHeadersMiddleware(RULES);

    const { headers, next } = runMiddleware({ middleware, request: {} });

    expect(headers.get('Content-Security-Policy')).toBe("default-src 'self'");
    expect(next).toHaveBeenCalledOnce();
  });

  it('reads a missing request as the root', () => {
    const middleware = createHeadersMiddleware(RULES);

    const { headers, next } = runMiddleware({ middleware, request: undefined });

    expect(headers.get('X-Content-Type-Options')).toBe('nosniff');
    expect(next).toHaveBeenCalledOnce();
  });

  it.each([
    ['missing rules', undefined],
    ['empty rules', new Map()],
  ])('only hands the request on with %s', (_, rules) => {
    const { headers, next } = runMiddleware({
      middleware: createHeadersMiddleware(rules),
      request: { url: '/' },
    });

    expect(headers.size).toBe(0);
    expect(next).toHaveBeenCalledOnce();
  });
});

describe('previewHeaders', () => {
  it('adds to the preview server the middleware of the headers of a file', async () => {
    const folder = await mkdtemp(join(tmpdir(), 'preview-headers-'));
    const headersFile = join(folder, '_headers');
    await writeFile(headersFile, '# Every page\n/*\n  X-Frame-Options: DENY\n');
    const use = vi.fn();

    try {
      const plugin = previewHeaders({ headersFile });
      await plugin.configurePreviewServer({ middlewares: { use } });
    } finally {
      await rm(folder, { recursive: true, force: true });
    }

    expect(use).toHaveBeenCalledOnce();
    const { headers } = runMiddleware({ middleware: use.mock.calls[0][0], request: { url: '/' } });
    expect(Object.fromEntries(headers)).toEqual({ 'X-Frame-Options': 'DENY' });
  });

  it('reads the _headers of the site by default', async () => {
    const use = vi.fn();
    const plugin = previewHeaders();

    await plugin.configurePreviewServer({ middlewares: { use } });

    expect(plugin.name).toBe(PREVIEW_HEADERS_PLUGIN_NAME);
    const { headers } = runMiddleware({ middleware: use.mock.calls[0][0], request: { url: '/' } });
    expect(headers.get('Content-Security-Policy')).toMatch(/^default-src 'self'; /);
  });

  it('fails the preview when the file is missing', async () => {
    const plugin = previewHeaders({ headersFile: join(tmpdir(), 'no-such-folder', '_headers') });

    await expect(plugin.configurePreviewServer({ middlewares: { use: vi.fn() } })).rejects.toThrow(
      /ENOENT/
    );
  });
});
