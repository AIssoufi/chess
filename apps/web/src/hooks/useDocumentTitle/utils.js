import { SITE_TITLE, TITLE_SEPARATOR } from './constants.js';

/**
 * Writes the title of the document of a screen: its name, then the title of the site, or the
 * title of the site alone for the home screen.
 *
 * @param {unknown} [screenName] The name of the screen; leave it out for the home screen. A value
 *   that is not a string, or holds nothing but spaces, gives the title of the site alone.
 * @returns {string} The title of the document.
 * @example
 * formatDocumentTitle('Partie locale'); // "Partie locale · Jeu d'échecs"
 * formatDocumentTitle(); // "Jeu d'échecs"
 */
export function formatDocumentTitle(screenName) {
  const name = typeof screenName === 'string' ? screenName.trim() : '';
  if (name === '') return SITE_TITLE;

  return `${name}${TITLE_SEPARATOR}${SITE_TITLE}`;
}
