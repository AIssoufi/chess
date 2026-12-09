import { TEXT_PART_KINDS } from './constants.js';

/**
 * @typedef {object} ReadTextPart
 * @property {string} kind What the piece is, one of `TEXT_PART_KINDS`.
 * @property {string} text Its text.
 * @property {string} [target] Where a link leads: the path of a screen, or an address outside the
 *   app.
 */

/**
 * Tells whether a value is a string with at least one character.
 *
 * @param {unknown} value The value.
 * @returns {boolean} Whether it is a string that is not empty.
 */
function isFilledString(value) {
  return typeof value === 'string' && value !== '';
}

/**
 * Reads a piece of a paragraph of the privacy policy: a string is plain text, an object with a
 * `text` is a link to a screen of the app when it has a `to`, or outside the app when it has an
 * `href`. A link that leads nowhere keeps its text, as plain text, and a piece of no known form,
 * or with an empty text, gives nothing.
 *
 * @param {unknown} part The piece, as `PRIVACY_SECTIONS` writes it.
 * @returns {ReadTextPart | null} What the piece is, or `null` when there is nothing to show.
 * @example
 * readTextPart('Aucun cookie.'); // { kind: 'text', text: 'Aucun cookie.' }
 * readTextPart({ text: 'Paramètres', to: '/parametres' });
 * // { kind: 'route', text: 'Paramètres', target: '/parametres' }
 * readTextPart({ text: 'Écrire', href: 'mailto:contact@issoufi.fr' });
 * // { kind: 'external', text: 'Écrire', target: 'mailto:contact@issoufi.fr' }
 * readTextPart({ to: '/parametres' }); // null
 */
export function readTextPart(part) {
  if (isFilledString(part)) return { kind: TEXT_PART_KINDS.text, text: part };

  const text = part?.text;
  if (!isFilledString(text)) return null;

  if (isFilledString(part.to)) return { kind: TEXT_PART_KINDS.route, text, target: part.to };
  if (isFilledString(part.href)) return { kind: TEXT_PART_KINDS.external, text, target: part.href };
  return { kind: TEXT_PART_KINDS.text, text };
}
