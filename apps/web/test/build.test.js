// @vitest-environment node
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, relative, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Window } from 'happy-dom';
import sharp from 'sharp';
import { build } from 'vite';
import { beforeAll, describe, expect, it } from 'vitest';
import { APP_ICONS } from '../scripts/app-icons/constants.js';
import { THEME_COLORS } from '../src/design-system/theme/constants.js';
import { ENGINE_FILES, ENGINE_FOLDER, ENGINE_WORKER_URL } from '../src/engine/constants.js';
import { SERVICE_WORKER_FILE } from '../src/service-worker/constants.js';

/** The folder of the app, which holds its Vite config and its index.html. */
const APP_ROOT = fileURLToPath(new URL('..', import.meta.url));

/** A production build of the app takes about a second; leave room for a slow CI runner. */
const BUILD_TIMEOUT_MS = 60_000;

/**
 * What the Content Security Policy of public/_headers refuses in a page, an event handler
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
 * Each entry of the precache list that Workbox writes in the service worker, its URL in the first
 * group: minified in a build (`{url:"index.html",revision:…`), or as JSON over several lines when
 * `NODE_ENV` is not `production`, as under Vitest.
 */
const PRECACHE_ENTRY_PATTERN = /\{\s*"?url"?\s*:\s*"([^"]+)"\s*,\s*"?revision"?\s*:/g;

/** The address of the service worker as a string of a script, between any kind of quotes. */
const SERVICE_WORKER_URL_PATTERN = new RegExp(`([\`'"])/${SERVICE_WORKER_FILE}\\1`);

/**
 * What the service worker runs, as Workbox writes it: it takes over from an older worker at once,
 * takes the open pages, and answers every navigation with the precached page.
 */
const SERVICE_WORKER_CALLS = Object.freeze([
  'self.skipWaiting()',
  'self.clients.claim()',
  'createHandlerBoundToURL',
]);

/**
 * The files of `public/` that only the server and the robots read, which a build copies as they
 * are and the service worker leaves out: the rules of the response headers, which the Worker
 * applies and never serves, the files of the search engines, and the picture of the social
 * previews.
 */
const SERVER_AND_ROBOT_FILES = Object.freeze([
  '_headers',
  'robots.txt',
  'sitemap.xml',
  'og-image.jpg',
]);

/** The folder of the files that a build copies to the root of the site as they are. */
const PUBLIC_DIR = join(APP_ROOT, 'public');

/** The file of the web app manifest in a build, which `vite-plugin-pwa` writes. */
const MANIFEST_FILE = 'manifest.webmanifest';

/**
 * The web app manifest that the app must serve (#375, after the decision of #374): « Jeu
 * d'échecs », the word of the uptime monitor, in French, opened at the root as a standalone app,
 * with the colors of the ground of the dark theme (deviation #382) and the icons of 192 and 512
 * pixels drawn from `app-icon.svg`.
 */
const EXPECTED_MANIFEST = Object.freeze({
  name: "Jeu d'échecs",
  short_name: 'Échecs',
  lang: 'fr',
  id: '/',
  start_url: '/',
  scope: '/',
  display: 'standalone',
  theme_color: '#0d0f0e',
  background_color: '#0d0f0e',
  icons: [
    { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
    { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
  ],
});

/**
 * Reads the links and the `theme-color` elements of the head of a page.
 *
 * @param {string} html The page.
 * @returns {Promise<{ links: Record<string, string>[], themeColors: Record<string, string>[] }>}
 *   The attributes of each `<link>` to a file of the site, but the stylesheets, which the build
 *   links itself, and of each `theme-color`, in document order. The canonical address names the
 *   site, not a file, and is left out.
 */
async function readHead(html) {
  const window = new Window();
  const document = new window.DOMParser().parseFromString(html, 'text/html');
  const readAttributes = (element) =>
    Object.fromEntries([...element.attributes].map(({ name, value }) => [name, value]));
  const links = [
    ...document.head.querySelectorAll('link:not([rel="stylesheet"]):not([rel="canonical"])'),
  ].map(readAttributes);
  const themeColors = [...document.head.querySelectorAll('meta[name="theme-color"]')].map(
    readAttributes
  );
  await window.happyDOM.close();
  return { links, themeColors };
}

/**
 * Lists the files that a service worker of Workbox precaches.
 *
 * @param {string} source The script of the service worker.
 * @returns {string[]} The URL of each entry of its precache list, relative to the site, in the
 *   order of the list; none for a script without one.
 */
function readPrecacheUrls(source) {
  return [...source.matchAll(PRECACHE_ENTRY_PATTERN)].map(([, url]) => url);
}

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
 * Builds the app for production, as `pnpm build` does, into a temporary folder rather than
 * `dist/`, and reads it back: the service worker, which Workbox writes from the files on disk once
 * the bundle is written, is part of it.
 *
 * @returns {Promise<{ fileName: string, source: Uint8Array }[]>} Every file of the build, its
 *   path under the build folder and its content.
 */
async function buildApp() {
  const outDir = await mkdtemp(join(tmpdir(), 'chess-web-build-'));
  try {
    await build({
      root: APP_ROOT,
      mode: 'production',
      logLevel: 'silent',
      build: { outDir, emptyOutDir: true },
    });
    const entries = await readdir(outDir, { recursive: true, withFileTypes: true });
    const filePaths = entries
      .filter((entry) => entry.isFile())
      .map((entry) => relative(outDir, join(entry.parentPath, entry.name)));
    return Promise.all(
      filePaths.map(async (fileName) => ({
        fileName: fileName.split(sep).join('/'),
        source: new Uint8Array(await readFile(join(outDir, fileName))),
      }))
    );
  } finally {
    await rm(outDir, { recursive: true, force: true });
  }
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

describe('readHead', () => {
  it('reads the links but the stylesheets and the canonical address, and the theme colors', async () => {
    const html =
      '<head><link rel="canonical" href="https://chess.issoufi.fr/">' +
      '<link rel="icon" href="/favicon.svg" type="image/svg+xml">' +
      '<link rel="stylesheet" href="/assets/index.css">' +
      '<meta name="theme-color" content="#000000" media="(prefers-color-scheme: dark)">' +
      '<meta name="description" content="x"></head>';

    expect(await readHead(html)).toEqual({
      links: [{ rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' }],
      themeColors: [
        { name: 'theme-color', content: '#000000', media: '(prefers-color-scheme: dark)' },
      ],
    });
  });

  it('reads nothing in a page without a head of its own', async () => {
    expect(await readHead('')).toEqual({ links: [], themeColors: [] });
  });
});

describe('readPrecacheUrls', () => {
  it('reads the URL of every entry, with or without a revision', () => {
    const source =
      'precache([{url:"index.html",revision:"214b41c7"},' +
      '{url:"assets/index-DF81n2g_.js",revision:null},{url:"engine/COPYING",revision:"3c34"}])';

    expect(readPrecacheUrls(source)).toEqual([
      'index.html',
      'assets/index-DF81n2g_.js',
      'engine/COPYING',
    ]);
  });

  it('reads the entries of a list written as JSON over several lines', () => {
    const source =
      'precacheAndRoute([{\n    "url": "index.html",\n    "revision": "0.4"\n  }, {\n' +
      '    "url": "engine/COPYING",\n    "revision": "3c34"\n  }], {});';

    expect(readPrecacheUrls(source)).toEqual(['index.html', 'engine/COPYING']);
  });

  it('reads nothing in a script without a precache list', () => {
    expect(readPrecacheUrls('self.skipWaiting();')).toEqual([]);
    expect(readPrecacheUrls('')).toEqual([]);
  });

  it('skips an entry without a revision field', () => {
    expect(readPrecacheUrls('[{url:"a.js"},{url:"b.js",revision:null}]')).toEqual(['b.js']);
  });
});

/**
 * Tells whether a build holds a file at the root of the site.
 *
 * @param {object} params
 * @param {{ fileName: string }[]} params.files The files of the build.
 * @param {string} params.name The path of the file under the build folder.
 * @returns {boolean} Whether the build holds it.
 */
function hasFile({ files, name }) {
  return files.some(({ fileName }) => fileName === name);
}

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

  it('writes its service worker at the root of the site', () => {
    const fileNames = files.map(({ fileName }) => fileName);

    expect(fileNames).toContain(SERVICE_WORKER_FILE);
  });

  it('links the favicons, the touch icon, the manifest and a theme color per appearance', async () => {
    const [html] = readTextFiles({ files, isWanted: (fileName) => fileName === 'index.html' });

    const { links, themeColors } = await readHead(html);

    expect(links).toEqual([
      { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml' },
      { rel: 'icon', href: '/favicon-32.png', sizes: '32x32' },
      { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' },
      { rel: 'manifest', href: `/${MANIFEST_FILE}` },
    ]);
    expect(themeColors).toEqual([
      {
        name: 'theme-color',
        content: THEME_COLORS.dark,
        media: '(prefers-color-scheme: dark)',
      },
      {
        name: 'theme-color',
        content: THEME_COLORS.light,
        media: '(prefers-color-scheme: light)',
      },
    ]);
  });

  it('holds every file that the head of its page links', async () => {
    const [html] = readTextFiles({ files, isWanted: (fileName) => fileName === 'index.html' });
    const fileNames = files.map(({ fileName }) => fileName);

    const { links } = await readHead(html);

    expect(links.length).toBeGreaterThan(0);
    for (const { href } of links) expect(fileNames, href).toContain(href.slice(1));
  });

  it('writes the web app manifest of the app', () => {
    const [manifest] = readTextFiles({ files, isWanted: (fileName) => fileName === MANIFEST_FILE });

    expect(JSON.parse(manifest)).toEqual(EXPECTED_MANIFEST);
  });

  it('holds each icon of the app at its size', async () => {
    const pngIcons = APP_ICONS.filter(({ size }) => size !== null);

    for (const { file, size } of pngIcons) {
      const icon = files.find(({ fileName }) => fileName === file);
      expect(icon, file).toBeDefined();
      const metadata = await sharp(icon.source).metadata();
      expect(metadata, file).toMatchObject({ format: 'png', width: size, height: size });
    }
  });

  it('precaches every other file of the build: the page, its code, the fonts and the engine', () => {
    // Each of them is in the build, so that leaving them out hides no file that the build lost.
    expect(SERVER_AND_ROBOT_FILES.every((name) => hasFile({ files, name }))).toBe(true);

    const [serviceWorker] = readTextFiles({
      files,
      isWanted: (fileName) => fileName === SERVICE_WORKER_FILE,
    });
    const otherFiles = files
      .map(({ fileName }) => fileName)
      .filter((fileName) => fileName !== SERVICE_WORKER_FILE)
      .filter((fileName) => !SERVER_AND_ROBOT_FILES.includes(fileName));
    const precached = readPrecacheUrls(serviceWorker);

    expect(precached.toSorted()).toEqual(otherFiles.toSorted());
    expect(precached).toEqual(
      expect.arrayContaining([
        'index.html',
        `${ENGINE_FOLDER}/${ENGINE_FILES.script}`,
        `${ENGINE_FOLDER}/${ENGINE_FILES.wasm}`,
        `${ENGINE_FOLDER}/${ENGINE_FILES.license}`,
        ENGINE_WORKER_URL.slice(1),
        MANIFEST_FILE,
        ...APP_ICONS.map(({ file }) => file),
      ])
    );
    expect(new Set(precached).size).toBe(precached.length);
    expect(precached.filter((url) => url.endsWith('.woff2'))).toHaveLength(FONT_COUNT);
  });

  it.each(SERVER_AND_ROBOT_FILES)('copies %s to the root of the site as it is', async (name) => {
    const [built] = files.filter(({ fileName }) => fileName === name);
    const source = new Uint8Array(await readFile(join(PUBLIC_DIR, name)));

    expect(built?.source).toEqual(source);
  });

  it('updates itself at once and answers every navigation with the page', () => {
    const [serviceWorker] = readTextFiles({
      files,
      isWanted: (fileName) => fileName === SERVICE_WORKER_FILE,
    });

    for (const call of SERVICE_WORKER_CALLS) expect(serviceWorker).toContain(call);
    expect(serviceWorker).not.toMatch(/importScripts|location\.reload/);
  });

  it('leaves the registration of the service worker to the script of the app', () => {
    const [html] = readTextFiles({ files, isWanted: (fileName) => fileName === 'index.html' });
    const [script] = readTextFiles({
      files,
      isWanted: (fileName) => fileName.startsWith('assets/') && fileName.endsWith('.js'),
    });

    expect(html).not.toMatch(/registerSW/);
    expect(script).toMatch(SERVICE_WORKER_URL_PATTERN);
  });
});
