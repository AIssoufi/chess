import { QUOTED_FAMILY_PATTERN } from './constants.js';

/**
 * Reads the family that a computed `font-family` asks for first, before its fallbacks.
 *
 * @param {unknown} fontFamily A computed `font-family`, or the `family` of a `FontFace`.
 * @returns {string} The first family, without its quotes, or an empty string for an empty value
 *   or one that is not a string.
 * @example
 * readFirstFamily('"Space Grotesk", system-ui, sans-serif'); // 'Space Grotesk'
 */
export function readFirstFamily(fontFamily) {
  if (typeof fontFamily !== 'string') return '';

  const [first] = fontFamily.split(',');
  return first.trim().replace(QUOTED_FAMILY_PATTERN, '$2');
}

/**
 * Tells whether an address belongs to the same site as another: same scheme, host and port.
 *
 * @param {object} params
 * @param {unknown} params.url The address to check, such as that of a request of the page.
 * @param {string} params.siteUrl An address of the site.
 * @returns {boolean} Whether both have the same origin; `false` when one of them is not an
 *   absolute address.
 */
export function isSameOrigin({ url, siteUrl }) {
  try {
    return new URL(url).origin === new URL(siteUrl).origin;
  } catch {
    return false;
  }
}

/**
 * Reads the box of an element of the page, in CSS pixels.
 *
 * @param {import('@playwright/test').Locator} locator The element.
 * @returns {Promise<{ x: number, y: number, width: number, height: number }>} Its box.
 * @throws {Error} When the element has no box, being hidden or out of the page.
 */
export async function readBox(locator) {
  const box = await locator.boundingBox();
  if (box === null) throw new Error(`No box for ${locator}`);
  return box;
}
