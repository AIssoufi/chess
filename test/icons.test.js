import { existsSync, readFileSync } from 'node:fs';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Window } from 'happy-dom';
import { build } from 'vite';
import { afterAll, beforeAll, describe, it, expect } from 'vitest';

const VITE_CONFIG = fileURLToPath(import.meta.resolve('../vite.config.js'));
/** Folder whose files Vite copies to the root of the site. */
const PUBLIC_DIR = fileURLToPath(import.meta.resolve('../app/public/'));
const SITE_URL = 'https://chess.issoufi.fr/';
/** The game page, and the page that Cloudflare Pages serves at any unknown path. */
const PAGES = [
  { name: 'index.html', source: fileURLToPath(import.meta.resolve('../app/index.html')) },
  { name: '404.html', source: join(PUBLIC_DIR, '404.html') },
];
/** Links that declare an icon of the site: the favicons and the home screen icon of iOS. */
const ICON_SELECTOR = 'link[rel="icon"], link[rel="apple-touch-icon"]';
const TOUCH_ICON_REL = 'apple-touch-icon';
/** The icons that both pages declare, in this order. */
const EXPECTED_ICONS = [
  { rel: 'icon', href: '/favicon.svg', type: 'image/svg+xml', sizes: null },
  { rel: 'icon', href: '/favicon-32.png', type: null, sizes: '32x32' },
  { rel: TOUCH_ICON_REL, href: '/apple-touch-icon.png', type: null, sizes: null },
];
/** Size of the home screen icon that iOS expects, and scales down for older devices. */
const TOUCH_ICON_SIZE = { width: 180, height: 180 };
/** The eight bytes that open every PNG file. */
const PNG_SIGNATURE = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
/** The first chunk of a PNG file, right after the signature, which holds the image size. */
const PNG_HEADER_CHUNK = 'IHDR';
const PNG_CHUNK_TYPE_OFFSET = 12;
const PNG_WIDTH_OFFSET = 16;
const PNG_HEIGHT_OFFSET = 20;
/** Bytes of a PNG file up to the end of its height. */
const PNG_SIZE_BYTES = 24;
/** One size of a `sizes` attribute, such as `32x32`; the `x` may be upper case. */
const SIZE_PATTERN = /^(\d+)x(\d+)$/i;
/** A production build takes a few seconds, more than the default timeout of a hook. */
const BUILD_TIMEOUT_MS = 60_000;
/** Parses the pages without loading their scripts and stylesheets. */
const { DOMParser } = new Window({
  settings: {
    disableJavaScriptEvaluation: true,
    disableJavaScriptFileLoading: true,
    disableCSSFileLoading: true,
  },
});

/**
 * Lists the icons that a page declares in its links.
 *
 * @param {string} html Source of the page.
 * @returns {{ rel: string, href: string, type: string | null, sizes: string | null }[]} Each
 *   icon, in the order of the page.
 */
function declaredIcons(html) {
  const page = new DOMParser().parseFromString(html, 'text/html');
  return [...page.querySelectorAll(ICON_SELECTOR)].map((link) => ({
    rel: link.getAttribute('rel'),
    href: link.getAttribute('href'),
    type: link.getAttribute('type'),
    sizes: link.getAttribute('sizes'),
  }));
}

/**
 * Turns a URL of the site into the file that serves it in a folder of the site.
 *
 * @param {{ dir: string, href: string }} options The folder (`app/public/` or a build) and the
 *   absolute URL or path from the root of the site.
 * @returns {string} The path of the file.
 */
function siteFile({ dir, href }) {
  return join(dir, new URL(href, SITE_URL).pathname);
}

/**
 * Reads the width and height of a PNG image from its header chunk.
 *
 * @param {Buffer} bytes Content of the file.
 * @returns {{ width: number, height: number } | null} Its size, or null when the file is not a
 *   PNG or is cut before its size.
 */
function pngSize(bytes) {
  const isLongEnough = bytes.length >= PNG_SIZE_BYTES;
  const isPng =
    isLongEnough &&
    bytes.subarray(0, PNG_SIGNATURE.length).equals(PNG_SIGNATURE) &&
    bytes.toString('latin1', PNG_CHUNK_TYPE_OFFSET, PNG_WIDTH_OFFSET) === PNG_HEADER_CHUNK;
  if (!isPng) return null;

  return {
    width: bytes.readUInt32BE(PNG_WIDTH_OFFSET),
    height: bytes.readUInt32BE(PNG_HEIGHT_OFFSET),
  };
}

/**
 * Reads the size that an icon link declares in its `sizes` attribute.
 *
 * @param {string | null} sizes Value of the attribute, such as `32x32`.
 * @returns {{ width: number, height: number } | null} The size, or null without the attribute,
 *   for `any` and for a list of several sizes.
 */
function parseSizes(sizes) {
  const match = SIZE_PATTERN.exec(sizes?.trim() ?? '');
  if (!match) return null;

  return { width: Number(match[1]), height: Number(match[2]) };
}

/**
 * Tells the size that a PNG icon must have: the one of its `sizes` attribute, or 180x180 for the
 * touch icon of iOS, which declares none.
 *
 * @param {{ rel: string, sizes: string | null }} icon An icon of {@link declaredIcons}.
 * @returns {{ width: number, height: number } | null} The size, or null when nothing sets it.
 */
function expectedSize(icon) {
  if (icon.rel === TOUCH_ICON_REL) return TOUCH_ICON_SIZE;
  return parseSizes(icon.sizes);
}

describe.each(PAGES)('icons of $name', ({ source }) => {
  const icons = declaredIcons(readFileSync(source, 'utf8'));
  const pngIcons = icons.filter((icon) => icon.href.endsWith('.png'));

  it('declares the SVG favicon, a 32x32 PNG fallback and the iOS touch icon', () => {
    expect(icons).toEqual(EXPECTED_ICONS);
  });

  it('only declares icons of app/public/', () => {
    const missing = icons.filter(
      (icon) => !existsSync(siteFile({ dir: PUBLIC_DIR, href: icon.href }))
    );

    expect(missing).toEqual([]);
  });

  it.each(pngIcons)('draws $href at the size it declares', (icon) => {
    const image = readFileSync(siteFile({ dir: PUBLIC_DIR, href: icon.href }));

    expect(expectedSize(icon)).not.toBeNull();
    expect(pngSize(image)).toEqual(expectedSize(icon));
  });
});

describe('build', () => {
  let outDir;

  beforeAll(async () => {
    outDir = await mkdtemp(join(tmpdir(), 'chess-icons-'));
    await build({
      configFile: VITE_CONFIG,
      logLevel: 'silent',
      build: { outDir, emptyOutDir: true },
    });
  }, BUILD_TIMEOUT_MS);

  afterAll(async () => {
    if (outDir) await rm(outDir, { recursive: true, force: true });
  });

  it.each(PAGES)('serves every icon that $name declares', ({ name }) => {
    const icons = declaredIcons(readFileSync(join(outDir, name), 'utf8'));
    const missing = icons.filter((icon) => !existsSync(siteFile({ dir: outDir, href: icon.href })));

    expect(icons).toEqual(EXPECTED_ICONS);
    expect(missing).toEqual([]);
  });
});

describe('declaredIcons', () => {
  it('reads the icon links in the order of the page, with their missing attributes as null', () => {
    const html = `<head>
      <link rel="apple-touch-icon" href="/touch.png" />
      <link rel="stylesheet" href="/style.css" />
      <link rel="icon" href="/a.svg" type="image/svg+xml" sizes="any" />
    </head>`;

    expect(declaredIcons(html)).toEqual([
      { rel: 'apple-touch-icon', href: '/touch.png', type: null, sizes: null },
      { rel: 'icon', href: '/a.svg', type: 'image/svg+xml', sizes: 'any' },
    ]);
  });

  it('returns no icon for a page without one, or an empty page', () => {
    expect(declaredIcons('<head><title>Page</title></head>')).toEqual([]);
    expect(declaredIcons('')).toEqual([]);
  });
});

describe('siteFile', () => {
  it('maps a path or an absolute URL of the site to a file of the folder', () => {
    expect(siteFile({ dir: '/site', href: '/favicon.svg' })).toBe('/site/favicon.svg');
    expect(siteFile({ dir: '/site', href: `${SITE_URL}og-image.jpg` })).toBe('/site/og-image.jpg');
  });

  it('drops the query and the fragment of the URL', () => {
    expect(siteFile({ dir: '/site', href: '/icon.png?v=2#top' })).toBe('/site/icon.png');
  });
});

describe('pngSize', () => {
  /**
   * Builds the start of a PNG file: its signature and a header chunk of the given size.
   *
   * @param {{ width: number, height: number, chunk?: string }} size The size, and the chunk type.
   * @returns {Buffer} The first 24 bytes of the file.
   */
  function pngStart({ width, height, chunk = PNG_HEADER_CHUNK }) {
    const header = Buffer.alloc(PNG_SIZE_BYTES - PNG_SIGNATURE.length);
    header.write(chunk, PNG_CHUNK_TYPE_OFFSET - PNG_SIGNATURE.length, 'latin1');
    header.writeUInt32BE(width, PNG_WIDTH_OFFSET - PNG_SIGNATURE.length);
    header.writeUInt32BE(height, PNG_HEIGHT_OFFSET - PNG_SIGNATURE.length);
    return Buffer.concat([PNG_SIGNATURE, header]);
  }

  it('reads the width and the height of the header chunk', () => {
    expect(pngSize(pngStart({ width: 180, height: 90 }))).toEqual({ width: 180, height: 90 });
  });

  it('returns null for a file cut before the end of the height', () => {
    expect(pngSize(pngStart({ width: 32, height: 32 }).subarray(0, PNG_SIZE_BYTES - 1))).toBeNull();
    expect(pngSize(PNG_SIGNATURE)).toBeNull();
    expect(pngSize(Buffer.alloc(0))).toBeNull();
  });

  it('returns null for a file of another format', () => {
    const jpeg = Buffer.alloc(PNG_SIZE_BYTES);
    jpeg.set([0xff, 0xd8, 0xff]);

    expect(pngSize(jpeg)).toBeNull();
  });

  it('returns null when the first chunk is not the header', () => {
    expect(pngSize(pngStart({ width: 32, height: 32, chunk: 'IDAT' }))).toBeNull();
  });
});

describe('parseSizes', () => {
  it('reads one size, whatever the case of its x', () => {
    expect(parseSizes('32x32')).toEqual({ width: 32, height: 32 });
    expect(parseSizes(' 180X180 ')).toEqual({ width: 180, height: 180 });
  });

  it('returns null without a single size', () => {
    expect(parseSizes(null)).toBeNull();
    expect(parseSizes('')).toBeNull();
    expect(parseSizes('any')).toBeNull();
    expect(parseSizes('16x16 32x32')).toBeNull();
    expect(parseSizes('32x')).toBeNull();
  });
});

describe('expectedSize', () => {
  it('gives the touch icon of iOS 180x180, whatever its sizes attribute', () => {
    expect(expectedSize({ rel: TOUCH_ICON_REL, sizes: null })).toEqual(TOUCH_ICON_SIZE);
    expect(expectedSize({ rel: TOUCH_ICON_REL, sizes: '152x152' })).toEqual(TOUCH_ICON_SIZE);
  });

  it('gives another icon the size it declares, or none', () => {
    expect(expectedSize({ rel: 'icon', sizes: '32x32' })).toEqual({ width: 32, height: 32 });
    expect(expectedSize({ rel: 'icon', sizes: null })).toBeNull();
  });
});
