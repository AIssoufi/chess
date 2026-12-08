// @vitest-environment node
import { fileURLToPath } from 'node:url';
import { Window } from 'happy-dom';
import { build } from 'vite';
import { beforeAll, describe, expect, it } from 'vitest';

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

/** The font files of the texts that the design system bundles: the Latin subset of each one. */
const TEXT_FONT_FILE_PATTERN =
  /^assets\/(?:space-grotesk|inter|jetbrains-mono)-latin-wght-normal-[\w-]+\.woff2$/;

/** The number of fonts of the texts: Space Grotesk, Inter and JetBrains Mono. */
const TEXT_FONT_COUNT = 3;

/** The file of the font of the chess pieces, the subset of Noto Sans Symbols 2 (#326). */
const PIECES_FONT_FILE_PATTERN = /^assets\/noto-sans-symbols-2-pieces-[\w-]+\.woff2$/;

/** The number of fonts of the design system: those of the texts and the font of the pieces. */
const FONT_COUNT = TEXT_FONT_COUNT + 1;

/**
 * The most that the font of the pieces may weigh: the subset of the twelve pieces weighs about
 * 6 KB, the whole symbols file of its package 380 KB.
 */
const PIECES_FONT_MAX_BYTES = 10 * 1024;

/** Every `url()` of a stylesheet, its address in the first group, quoted or not. */
const CSS_URL_PATTERN = /url\(\s*(['"]?)([^'")]*)\1\s*\)/g;

/** The folder of the site where Vite puts the files of a build, with a hash in their names. */
const ASSETS_PATH = '/assets/';

/**
 * Lists the addresses that a stylesheet loads with `url()`, such as the files of its fonts.
 *
 * @param {string} css The stylesheet.
 * @returns {string[]} The addresses, in the order of the stylesheet, without their quotes.
 */
function readCssUrls(css) {
  return [...css.matchAll(CSS_URL_PATTERN)].map(([, , url]) => url);
}

/**
 * Builds the app for production in memory, as `pnpm build` does, without writing `dist/`.
 *
 * @returns {Promise<{ fileName: string, source?: string | Uint8Array }[]>} Every file of the
 *   build, its path under `dist/` and the content of each page, stylesheet and other asset.
 */
async function buildApp() {
  const result = await build({
    root: APP_ROOT,
    mode: 'production',
    logLevel: 'silent',
    build: { write: false },
  });
  const outputs = Array.isArray(result) ? result : [result];
  return outputs.flatMap(({ output }) => output);
}

/**
 * Reads a text file of a build.
 *
 * @param {object} params
 * @param {{ fileName: string, source?: string | Uint8Array }[]} params.files The files of the
 *   build.
 * @param {(fileName: string) => boolean} params.isWanted Whether a path under `dist/` is the one.
 * @returns {string[]} The content of each file that matches, as text.
 */
function readTextFiles({ files, isWanted }) {
  return files
    .filter(({ fileName }) => isWanted(fileName))
    .map(({ source }) => (typeof source === 'string' ? source : new TextDecoder().decode(source)));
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

describe('readCssUrls', () => {
  it('reads every address, quoted or not', () => {
    const css =
      '@font-face{src:url(/assets/inter.woff2)format("woff2")}' +
      'a{background:url( \'/assets/bg.jpg\' )}b{background:url("https://example.com/x.png")}';

    expect(readCssUrls(css)).toEqual([
      '/assets/inter.woff2',
      '/assets/bg.jpg',
      'https://example.com/x.png',
    ]);
  });

  it('reads nothing in a stylesheet without url()', () => {
    expect(readCssUrls('a{color:red}')).toEqual([]);
    expect(readCssUrls('')).toEqual([]);
  });
});

describe('the build of the app', () => {
  /** The files of one build, shared by the tests of this group. */
  let files = [];

  beforeAll(async () => {
    files = await buildApp();
  }, BUILD_TIMEOUT_MS);

  it('holds no inline script, style element nor style attribute', async () => {
    const [html] = readTextFiles({ files, isWanted: (fileName) => fileName === 'index.html' });

    expect(html).toMatch(/<script type="module" crossorigin src="\/assets\/index-[\w-]+\.js">/);
    expect(html).toMatch(/<link rel="stylesheet" crossorigin href="\/assets\/index-[\w-]+\.css">/);
    expect(await findInlineCode(html)).toEqual([]);
  });

  it('bundles the four fonts of the design system, and no other font', () => {
    const fonts = files
      .map(({ fileName }) => fileName)
      .filter((fileName) => /\.(?:woff2?|ttf|otf|eot)$/.test(fileName));

    const textFonts = fonts.filter((font) => TEXT_FONT_FILE_PATTERN.test(font));
    const piecesFonts = fonts.filter((font) => PIECES_FONT_FILE_PATTERN.test(font));

    expect(fonts).toHaveLength(FONT_COUNT);
    expect(textFonts).toHaveLength(TEXT_FONT_COUNT);
    expect(piecesFonts).toHaveLength(1);
  });

  it('bundles the font of the pieces reduced to the twelve pieces', () => {
    const piecesFonts = files.filter(({ fileName }) => PIECES_FONT_FILE_PATTERN.test(fileName));

    expect(piecesFonts).toHaveLength(1);
    expect(piecesFonts[0].source.byteLength).toBeGreaterThan(0);
    expect(piecesFonts[0].source.byteLength).toBeLessThanOrEqual(PIECES_FONT_MAX_BYTES);
  });

  it('loads every font of its stylesheet from the files of the site', () => {
    const [css] = readTextFiles({ files, isWanted: (fileName) => fileName.endsWith('.css') });
    const urls = readCssUrls(css);
    const fontUrls = urls.filter((url) => url.endsWith('.woff2'));

    expect(fontUrls).toHaveLength(FONT_COUNT);
    for (const url of urls) expect(url.startsWith(ASSETS_PATH), url).toBe(true);
    expect(css).not.toContain('@import');
  });
});
