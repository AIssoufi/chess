import { CHOICE_EDGE_KEYS, CHOICE_KEY_STEPS, FRAGMENT_MARK_PATTERN } from './constants.js';

/**
 * Gives the choice that a key reaches in a group of choices, as the radio groups of WAI-ARIA do:
 * the arrows move to the next or the previous one, around the ends, Home and End reach the first
 * and the last one.
 *
 * @param {object} params
 * @param {unknown} params.key The `key` of the keyboard event.
 * @param {number} params.index The position of the choice made, from 0; a position out of the
 *   group counts as the first choice.
 * @param {number} params.count The number of choices of the group.
 * @returns {number | null} The position of the choice reached, or `null` for another key and for
 *   an empty group.
 * @example
 * getNextChoiceIndex({ key: 'ArrowRight', index: 2, count: 3 }); // 0
 * getNextChoiceIndex({ key: 'End', index: 0, count: 3 }); // 2
 */
export function getNextChoiceIndex({ key, index, count }) {
  const isEmpty = !Number.isInteger(count) || count < 1;
  if (isEmpty) return null;

  if (key === CHOICE_EDGE_KEYS.first) return 0;
  if (key === CHOICE_EDGE_KEYS.last) return count - 1;

  const step = Object.hasOwn(CHOICE_KEY_STEPS, key) ? CHOICE_KEY_STEPS[key] : null;
  if (step === null) return null;

  const isInGroup = Number.isInteger(index) && index >= 0 && index < count;
  const start = isInGroup ? index : 0;
  return (start + step + count) % count;
}

/**
 * Gives the section that the navigation of the screen marks as current: the one the fragment of
 * the address names, or the first one.
 *
 * @param {object} params
 * @param {unknown} params.hash The fragment of the address, such as `'#jeu'`, `''` without one.
 * @param {readonly string[]} params.sectionIds The ids of the sections, in order.
 * @returns {string | null} The id of the current section, `null` without sections.
 * @example
 * getCurrentSectionId({ hash: '#jeu', sectionIds: ['apparence', 'jeu'] }); // 'jeu'
 * getCurrentSectionId({ hash: '#compte', sectionIds: ['apparence', 'jeu'] }); // 'apparence'
 */
export function getCurrentSectionId({ hash, sectionIds }) {
  const ids = Array.isArray(sectionIds) ? sectionIds : [];
  const target = readFragment(hash);
  if (ids.includes(target)) return target;
  return ids[0] ?? null;
}

/**
 * Reads the id that the fragment of an address names, decoded.
 *
 * @param {unknown} hash The fragment, such as `'#jeu'`.
 * @returns {string} The id, `''` for anything but a text and for a fragment badly encoded.
 */
function readFragment(hash) {
  if (typeof hash !== 'string') return '';
  try {
    return decodeURIComponent(hash.replace(FRAGMENT_MARK_PATTERN, ''));
  } catch {
    return '';
  }
}
