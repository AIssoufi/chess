import { fileURLToPath } from 'node:url';

/** The folder of the logo files of the design system, from which every icon of the app is drawn. */
export const DESIGN_ASSETS_DIR = fileURLToPath(
  new URL('../../../../docs/design/assets/', import.meta.url)
);

/** The folder of the app that Vite serves at the root of the site in dev and copies to the build. */
export const APP_PUBLIC_DIR = fileURLToPath(new URL('../../public/', import.meta.url));

/** The logo files of the design system that the icons are drawn from. */
export const ICON_SOURCES = Object.freeze({
  /** The mark alone, its corners rounded, sharp at every size. */
  favicon: 'favicon.svg',
  /** The mark on a `ground` background with a 26 % safe margin, which works as « maskable ». */
  appIcon: 'app-icon.svg',
});

/**
 * Each icon of the app (docs/design/system/README.md, Logo and favicon, and D-002 of
 * docs/design/deviations.md): its file at the root of the site, the logo file it comes from, and
 * its width and height in pixels, or `null` for a copy of the SVG as it is.
 */
export const APP_ICONS = Object.freeze([
  Object.freeze({ file: 'favicon.svg', source: ICON_SOURCES.favicon, size: null }),
  Object.freeze({ file: 'favicon-32.png', source: ICON_SOURCES.favicon, size: 32 }),
  Object.freeze({ file: 'apple-touch-icon.png', source: ICON_SOURCES.appIcon, size: 180 }),
  Object.freeze({ file: 'icon-192.png', source: ICON_SOURCES.appIcon, size: 192 }),
  Object.freeze({ file: 'icon-512.png', source: ICON_SOURCES.appIcon, size: 512 }),
]);

/** The sizes of the icons that the web app manifest lists, those that Chromium asks for. */
const MANIFEST_ICON_SIZES = Object.freeze([192, 512]);

/**
 * What the icons of the manifest are for: any place of the system, and the shapes that it cuts
 * them into, which the safe margin of `app-icon.svg` allows.
 */
const MANIFEST_ICON_PURPOSE = 'any maskable';

/** The media type of the PNG files. */
const PNG_TYPE = 'image/png';

/** The icons of the web app manifest, as its `icons` member lists them. */
export const MANIFEST_ICONS = Object.freeze(
  APP_ICONS.filter(({ size }) => MANIFEST_ICON_SIZES.includes(size)).map(({ file, size }) =>
    Object.freeze({
      src: `/${file}`,
      sizes: `${size}x${size}`,
      type: PNG_TYPE,
      purpose: MANIFEST_ICON_PURPOSE,
    })
  )
);

/** The name of the Vite plugin that writes the icons, as Vite reports it. */
export const APP_ICONS_PLUGIN_NAME = 'chess:app-icons';
