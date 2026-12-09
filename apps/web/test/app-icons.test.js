// @vitest-environment node
import { mkdtemp, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import sharp from 'sharp';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  APP_ICONS,
  APP_ICONS_PLUGIN_NAME,
  DESIGN_ASSETS_DIR,
  ICON_SOURCES,
  MANIFEST_ICONS,
} from '../scripts/app-icons/constants.js';
import { appIcons, writeAppIcons } from '../scripts/app-icons/icons.js';
import { THEME_COLORS } from '../src/design-system/theme/constants.js';

/** The colors of the mark, from the top left square to the bottom right one: ivory, sage, brass. */
const MARK_COLORS = Object.freeze({
  topLeft: '#dcd3be',
  topRight: '#4e6e5d',
  bottomLeft: '#4e6e5d',
  bottomRight: '#e3b448',
});

/**
 * Where the center of each square of the mark lies in `app-icon.svg`, as a share of its side: the
 * mark spans 136 to 376 of its 512 pixels, each square 120 of them.
 */
const MARK_SQUARE_CENTERS = Object.freeze({
  topLeft: { x: 196 / 512, y: 196 / 512 },
  topRight: { x: 316 / 512, y: 196 / 512 },
  bottomLeft: { x: 196 / 512, y: 316 / 512 },
  bottomRight: { x: 316 / 512, y: 316 / 512 },
});

/**
 * The radius of the safe zone of a maskable icon, as a share of its side: the circle that every
 * shape a system cuts the icon into keeps (https://www.w3.org/TR/appmanifest/#icon-masks).
 */
const MASKABLE_SAFE_RADIUS = 0.4;

/** The opacity of a pixel that covers what lies under it, on 8 bits. */
const OPAQUE = 255;

/** The difference left between a color drawn at a small size and its value, on 8 bits. */
const COLOR_TOLERANCE = 2;

/**
 * @typedef {object} Pixels
 * @property {number} width The width of the picture, in pixels.
 * @property {number} height Its height.
 * @property {(x: number, y: number) => number[]} at The red, green, blue and alpha of a pixel.
 */

/**
 * Reads the pixels of a picture file.
 *
 * @param {string} file The path of the picture.
 * @returns {Promise<Pixels>} Its pixels.
 */
async function readPixels(file) {
  const { data, info } = await sharp(file)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const at = (x, y) => {
    const start = (y * info.width + x) * info.channels;
    return [...data.subarray(start, start + info.channels)];
  };
  return { width: info.width, height: info.height, at };
}

/**
 * Reads the red, green and blue of a color written `#rrggbb`.
 *
 * @param {string} color The color.
 * @returns {number[]} Its three channels, on 8 bits.
 */
function toChannels(color) {
  return [1, 3, 5].map((start) => Number.parseInt(color.slice(start, start + 2), 16));
}

/**
 * Tells whether a pixel shows a color, opaque, within `COLOR_TOLERANCE` on each channel.
 *
 * @param {object} params
 * @param {number[]} params.pixel The red, green, blue and alpha of the pixel.
 * @param {string} params.color The color, written `#rrggbb`.
 * @returns {boolean} Whether the pixel shows it.
 */
function showsColor({ pixel, color }) {
  const [alpha] = pixel.slice(3);
  const isOpaque = alpha === OPAQUE;
  const isClose = toChannels(color).every(
    (channel, index) => Math.abs(channel - pixel[index]) <= COLOR_TOLERANCE
  );
  return isOpaque && isClose;
}

/** The icons drawn from `app-icon.svg`, those of iOS and of the manifest. */
const APP_ICON_PNGS = APP_ICONS.filter(({ source }) => source === ICON_SOURCES.appIcon);

describe('APP_ICONS', () => {
  it('lists the favicons, the iOS touch icon and the icons of the manifest', () => {
    expect(APP_ICONS.map(({ file, size }) => [file, size])).toEqual([
      ['favicon.svg', null],
      ['favicon-32.png', 32],
      ['apple-touch-icon.png', 180],
      ['icon-192.png', 192],
      ['icon-512.png', 512],
    ]);
  });

  it('draws the touch icon and the icons of the manifest from app-icon.svg', () => {
    expect(APP_ICON_PNGS.map(({ file }) => file)).toEqual([
      'apple-touch-icon.png',
      'icon-192.png',
      'icon-512.png',
    ]);
  });
});

describe('MANIFEST_ICONS', () => {
  it('lists the 192 and 512 pixel icons, for any use and as maskable', () => {
    expect(MANIFEST_ICONS).toEqual([
      { src: '/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any maskable' },
      { src: '/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any maskable' },
    ]);
  });
});

describe('writeAppIcons', () => {
  let targetDir;

  beforeEach(async () => {
    targetDir = join(await mkdtemp(join(tmpdir(), 'chess-icons-')), 'public');
  });

  afterEach(async () => {
    await rm(join(targetDir, '..'), { recursive: true, force: true });
  });

  it('writes every icon, creating the folder', async () => {
    const paths = await writeAppIcons({ targetDir });

    expect((await readdir(targetDir)).toSorted()).toEqual(
      APP_ICONS.map(({ file }) => file).toSorted()
    );
    expect(paths).toEqual(APP_ICONS.map(({ file }) => join(targetDir, file)));
  });

  it('copies the SVG favicon of the design system, byte for byte', async () => {
    await writeAppIcons({ targetDir });

    const copy = await readFile(join(targetDir, 'favicon.svg'));
    expect(copy.equals(await readFile(join(DESIGN_ASSETS_DIR, ICON_SOURCES.favicon)))).toBe(true);
  });

  it.each(APP_ICONS.filter(({ size }) => size !== null))(
    'draws $file as a PNG of $size by $size pixels',
    async ({ file, size }) => {
      await writeAppIcons({ targetDir });

      const metadata = await sharp(join(targetDir, file)).metadata();
      expect(metadata).toMatchObject({ format: 'png', width: size, height: size });
    }
  );

  it.each(APP_ICON_PNGS)(
    'draws the mark of app-icon.svg on the ground in $file',
    async ({ file }) => {
      await writeAppIcons({ targetDir });

      const pixels = await readPixels(join(targetDir, file));
      const corners = [
        [0, 0],
        [pixels.width - 1, 0],
        [0, pixels.height - 1],
        [pixels.width - 1, pixels.height - 1],
      ];
      for (const [x, y] of corners) {
        expect(showsColor({ pixel: pixels.at(x, y), color: THEME_COLORS.dark }), `${x},${y}`).toBe(
          true
        );
      }
      for (const [square, center] of Object.entries(MARK_SQUARE_CENTERS)) {
        const pixel = pixels.at(
          Math.round(center.x * pixels.width),
          Math.round(center.y * pixels.height)
        );
        expect(showsColor({ pixel, color: MARK_COLORS[square] }), square).toBe(true);
      }
    }
  );

  it.each(APP_ICON_PNGS)(
    'keeps the mark inside the safe zone of a maskable icon in $file',
    async ({ file }) => {
      await writeAppIcons({ targetDir });

      const pixels = await readPixels(join(targetDir, file));
      const center = pixels.width / 2;
      const safeRadius = MASKABLE_SAFE_RADIUS * pixels.width;
      const outsidePixels = [];
      for (let y = 0; y < pixels.height; y += 1) {
        for (let x = 0; x < pixels.width; x += 1) {
          const isOutside = Math.hypot(x + 0.5 - center, y + 0.5 - center) > safeRadius;
          if (isOutside) outsidePixels.push(pixels.at(x, y));
        }
      }

      expect(outsidePixels.length).toBeGreaterThan(0);
      const offGround = outsidePixels.filter(
        (pixel) => !showsColor({ pixel, color: THEME_COLORS.dark })
      );
      expect(offGround).toEqual([]);
    }
  );

  it('draws the 32 pixel favicon with the rounded corners of favicon.svg', async () => {
    await writeAppIcons({ targetDir });

    const pixels = await readPixels(join(targetDir, 'favicon-32.png'));
    const [, , , cornerAlpha] = pixels.at(0, 0);
    expect(cornerAlpha).toBe(0);
    expect(showsColor({ pixel: pixels.at(8, 8), color: MARK_COLORS.topLeft })).toBe(true);
    expect(showsColor({ pixel: pixels.at(24, 24), color: MARK_COLORS.bottomRight })).toBe(true);
  });

  it('replaces a stale icon', async () => {
    await writeAppIcons({ targetDir });
    await writeFile(join(targetDir, 'icon-192.png'), 'stale');

    await writeAppIcons({ targetDir });

    const metadata = await sharp(join(targetDir, 'icon-192.png')).metadata();
    expect(metadata).toMatchObject({ format: 'png', width: 192, height: 192 });
  });

  it('fails when the folder of the logo files lacks them', async () => {
    const emptySourceDir = join(targetDir, '..');

    await expect(writeAppIcons({ sourceDir: emptySourceDir, targetDir })).rejects.toThrow();
  });
});

describe('appIcons', () => {
  it('names itself after the icons', () => {
    expect(appIcons().name).toBe(APP_ICONS_PLUGIN_NAME);
  });

  it.each([
    ['the build', { command: 'build', mode: 'production' }],
    ['the dev server', { command: 'serve', mode: 'development' }],
  ])('writes the icons for %s', (_case, env) => {
    expect(appIcons().apply({}, env)).toBe(true);
  });

  it('writes nothing under Vitest', () => {
    expect(appIcons().apply({}, { command: 'serve', mode: 'test' })).toBe(false);
  });
});
