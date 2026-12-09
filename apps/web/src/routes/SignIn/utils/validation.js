import { ACCOUNT_MESSAGES } from '../../../account/constants.js';
import { ACCOUNT_RULES, EMAIL_PATTERN } from '../constants.js';

/**
 * Writes a pseudo as the Worker keeps it: in the Unicode form of `ACCOUNT_RULES`, without the
 * spaces at its ends.
 *
 * @param {unknown} text The pseudo typed.
 * @returns {string} The pseudo, empty for a value that is not a string.
 * @example
 * normalizePseudo(' Issoufi '); // 'Issoufi'
 */
export function normalizePseudo(text) {
  if (typeof text !== 'string') return '';
  return text.normalize(ACCOUNT_RULES.pseudoNormalizationForm).trim();
}

/**
 * Checks a pseudo before the sign-up sends it, as the Worker will.
 *
 * @param {unknown} text The pseudo typed.
 * @returns {string | null} The message of its mistake, or `null` for a pseudo the Worker accepts.
 * @example
 * validatePseudo('Issoufi'); // null
 * validatePseudo('is'); // 'De 3 à 20 caractères\u00a0: lettres, chiffres, _ ou -, sans espace.'
 */
export function validatePseudo(text) {
  const pseudo = normalizePseudo(text);
  if (pseudo === '') return ACCOUNT_MESSAGES.pseudoMissing;
  return ACCOUNT_RULES.pseudoPattern.test(pseudo) ? null : ACCOUNT_MESSAGES.pseudoRule;
}

/**
 * Checks an e-mail address before a form sends it.
 *
 * @param {unknown} text The address typed, without the spaces at its ends.
 * @returns {string | null} The message of its mistake, or `null` for an address of the right
 *   shape.
 * @example
 * validateEmail('adam@exemple.fr'); // null
 */
export function validateEmail(text) {
  const email = typeof text === 'string' ? text.trim() : '';
  if (email === '') return ACCOUNT_MESSAGES.emailMissing;
  return EMAIL_PATTERN.test(email) ? null : ACCOUNT_MESSAGES.emailInvalid;
}

/**
 * Checks the password of a sign-in: only that it is there, since the Worker alone knows it.
 *
 * @param {unknown} password The password typed.
 * @returns {string | null} The message when it is missing, `null` otherwise.
 */
export function validateCurrentPassword(password) {
  const isMissing = typeof password !== 'string' || password === '';
  return isMissing ? ACCOUNT_MESSAGES.passwordMissing : null;
}

/**
 * Checks a new password, of a sign-up or of « Mot de passe oublié », as the Worker will: 10 to 128
 * characters, with a letter and a digit.
 *
 * @param {unknown} password The password typed.
 * @returns {string | null} The message of its mistake, or `null` for a password the Worker accepts.
 * @example
 * validateNewPassword('echecs2026'); // null
 * validateNewPassword('echecs'); // '10 caractères au moins, avec des chiffres et des lettres.'
 */
export function validateNewPassword(password) {
  const missingMessage = validateCurrentPassword(password);
  if (missingMessage !== null) return missingMessage;
  if (password.length > ACCOUNT_RULES.passwordMaxLength) return ACCOUNT_MESSAGES.passwordTooLong;
  const isLongEnough = password.length >= ACCOUNT_RULES.passwordMinLength;
  const hasLetterAndDigit =
    ACCOUNT_RULES.letterPattern.test(password) && ACCOUNT_RULES.digitPattern.test(password);
  return isLongEnough && hasLetterAndDigit ? null : ACCOUNT_MESSAGES.passwordRule;
}

/**
 * Checks that the second password typed is the same as the first.
 *
 * @param {object} params
 * @param {string} params.password The new password.
 * @param {string} params.confirmation The password typed again.
 * @returns {string | null} The message when they differ, `null` otherwise.
 */
export function validateConfirmation({ password, confirmation }) {
  return password === confirmation ? null : ACCOUNT_MESSAGES.passwordsDiffer;
}

/**
 * Tells whether the checks of a form found a mistake.
 *
 * @param {Record<string, string | null | undefined>} errors The message of each field, `null` for
 *   a field without a mistake.
 * @returns {boolean} Whether one field at least has a message.
 * @example
 * hasErrors({ email: null, password: 'Indiquez votre mot de passe.' }); // true
 */
export function hasErrors(errors) {
  return Object.values(errors ?? {}).some((message) => typeof message === 'string');
}
