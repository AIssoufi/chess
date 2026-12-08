// @vitest-environment node
import { fileURLToPath } from 'node:url';
import { Window } from 'happy-dom';
import { build } from 'vite';
import { describe, expect, it } from 'vitest';

/** The folder of the app, which holds its Vite config and its index.html. */
const APP_ROOT = fileURLToPath(new URL('..', import.meta.url));

/** A production build of the app takes about a second; leave room for a slow CI runner. */
const BUILD_TIMEOUT_MS = 60_000;

/**
 * What the Content Security Policy of app/public/_headers refuses in a page, an event handler
 * attribute aside: a script without `src`, a style element and a style attribute.
 */
const INLINE_CODE_SELECTOR = 'script:not([src]), style, [style]';

/** The prefix of the event handler attributes, such as `onclick`. */
const EVENT_HANDLER_PREFIX = 'on';

/**
 * Lists the elements of a page that the Content Security Policy would block: inline scripts,
 * style elements, style attributes and event handler attributes.
 *
 * @param {string} html The page.
 * @returns {Promise<string[]>} The opening tag of each of these elements, in document order.
 */
async function findInlineCode(html) {
  const window = new Window();
  const document = new window.DOMParser().parseFromString(html, 'text/html');
  const hasEventHandler = (element) =>
    [...element.attributes].some((attribute) => attribute.name.startsWith(EVENT_HANDLER_PREFIX));
  const blocked = [...document.querySelectorAll('*')].filter(
    (element) => element.matches(INLINE_CODE_SELECTOR) || hasEventHandler(element)
  );
  const openingTags = blocked.map((element) => element.outerHTML.split('>')[0] + '>');
  await window.happyDOM.close();
  return openingTags;
}

/**
 * Builds the app for production in memory, as `pnpm build` does, without writing `dist/`.
 *
 * @returns {Promise<string>} The built index.html.
 */
async function buildPage() {
  const result = await build({
    root: APP_ROOT,
    mode: 'production',
    logLevel: 'silent',
    build: { write: false },
  });
  const outputs = Array.isArray(result) ? result : [result];
  const page = outputs
    .flatMap(({ output }) => output)
    .find(({ fileName }) => fileName === 'index.html');
  return page.source;
}

describe('findInlineCode', () => {
  it('finds every kind of inline code that the policy blocks', async () => {
    const html = [
      '<script>alert(1)</script>',
      '<style>p { color: red; }</style>',
      '<p style="color: red">x</p>',
      '<button onclick="go()">y</button>',
    ].join('');

    expect(await findInlineCode(html)).toEqual([
      '<script>',
      '<style>',
      '<p style="color: red">',
      '<button onclick="go()">',
    ]);
  });

  it('lets through external scripts and stylesheets', async () => {
    const html =
      '<script type="module" src="/assets/index.js"></script>' +
      '<link rel="stylesheet" href="/assets/index.css"><p class="online">z</p>';

    expect(await findInlineCode(html)).toEqual([]);
  });

  it('finds nothing in an empty page', async () => {
    expect(await findInlineCode('')).toEqual([]);
  });
});

describe('the build of the app', () => {
  it(
    'holds no inline script, style element nor style attribute',
    async () => {
      const html = await buildPage();

      expect(html).toMatch(/<script type="module" crossorigin src="\/assets\/index-[\w-]+\.js">/);
      expect(await findInlineCode(html)).toEqual([]);
    },
    BUILD_TIMEOUT_MS
  );
});
