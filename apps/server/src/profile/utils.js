import { PSEUDO_NORMALIZATION_FORM, PSEUDO_PATTERN, PSEUDO_TAKEN_PATTERN } from './constants.js';

/**
 * Reads a pseudo sent by a player: its Unicode form made canonical and the spaces around it
 * removed, then checked against the characters and the length that a pseudo allows.
 *
 * @param {unknown} value The pseudo, of any type, since it comes from a request.
 * @returns {string | null} The pseudo, ready to be kept, or `null` when it is not a string or breaks
 *   the rules of `PSEUDO_PATTERN`.
 * @example
 * normalizePseudo('  Issoufi '); // 'Issoufi'
 * normalizePseudo('Ａｄａ'); // 'Ada'
 * normalizePseudo('ab'); // null
 * normalizePseudo('a b c'); // null
 */
export function normalizePseudo(value) {
  if (typeof value !== 'string') return null;

  const pseudo = value.normalize(PSEUDO_NORMALIZATION_FORM).trim();
  return PSEUDO_PATTERN.test(pseudo) ? pseudo : null;
}

/**
 * Gives the key that makes a pseudo unique: the pseudo in Unicode lowercase, so that two pseudos
 * that differ only by the case of a letter, accented or not, are the same (#425). Accents still
 * count: `Elodie` and `Élodie` are two pseudos. SQLite lowers the ASCII letters only, so the Worker
 * computes the key and writes it with the pseudo.
 *
 * @param {string} pseudo The pseudo, as `normalizePseudo` gives it.
 * @returns {string} Its key, which the column `pseudo_key` of `profile` keeps unique.
 * @example
 * toPseudoKey('Élodie'); // 'élodie'
 * toPseudoKey('ÉLODIE'); // 'élodie'
 * toPseudoKey('Joueur_42'); // 'joueur_42'
 */
export function toPseudoKey(pseudo) {
  return pseudo.toLowerCase();
}

/**
 * Tells whether an error of D1 comes from a write that gave a profile a pseudo that another player
 * has, even one taken between a check and the write.
 *
 * @param {unknown} error The error that a query threw.
 * @returns {boolean} Whether the pseudo is taken.
 */
export function isPseudoTakenError(error) {
  return error instanceof Error && PSEUDO_TAKEN_PATTERN.test(error.message);
}
