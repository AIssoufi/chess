import { ACCOUNT_ERROR_CODES, ACCOUNT_MESSAGES } from '../../../account/constants.js';
import { AccountRequestError } from '../../../account/errors.js';
import { getAccountErrorMessage } from '../../../account/utils.js';
import { FORM_FIELDS } from '../constants.js';

/**
 * The field and the message of each error of the API that concerns one field of a form.
 *
 * @type {Readonly<Record<string, { field: string, message: string }>>}
 */
const FIELD_ERRORS = Object.freeze({
  [ACCOUNT_ERROR_CODES.pseudoTaken]: {
    field: FORM_FIELDS.pseudo,
    message: ACCOUNT_MESSAGES.pseudoTaken,
  },
  [ACCOUNT_ERROR_CODES.invalidPseudo]: {
    field: FORM_FIELDS.pseudo,
    message: ACCOUNT_MESSAGES.pseudoRule,
  },
  [ACCOUNT_ERROR_CODES.emailTaken]: {
    field: FORM_FIELDS.email,
    message: ACCOUNT_MESSAGES.emailTaken,
  },
  [ACCOUNT_ERROR_CODES.invalidEmail]: {
    field: FORM_FIELDS.email,
    message: ACCOUNT_MESSAGES.emailInvalid,
  },
  [ACCOUNT_ERROR_CODES.passwordTooShort]: {
    field: FORM_FIELDS.password,
    message: ACCOUNT_MESSAGES.passwordRule,
  },
  [ACCOUNT_ERROR_CODES.passwordTooWeak]: {
    field: FORM_FIELDS.password,
    message: ACCOUNT_MESSAGES.passwordRule,
  },
  [ACCOUNT_ERROR_CODES.passwordTooLong]: {
    field: FORM_FIELDS.password,
    message: ACCOUNT_MESSAGES.passwordTooLong,
  },
});

/**
 * @typedef {object} FormErrors
 * @property {Record<string, string>} fields The message of each field that the error concerns,
 *   keyed by one of `FORM_FIELDS`.
 * @property {string | null} form The message of the whole form, `null` when the error concerns a
 *   field.
 */

/**
 * Places an error of the API in a form: under the field it concerns, such as a pseudo taken, or
 * above the form, such as a wrong password, the rate limit or a lost network.
 *
 * @param {unknown} error The error of the request, `null` while there is none.
 * @returns {FormErrors} Where to show it; no message at all without an error.
 * @example
 * getFormErrors(new AccountRequestError({ code: 'PSEUDO_TAKEN' }));
 * // { fields: { pseudo: 'Ce pseudo est déjà pris. Essayez-en un autre.' }, form: null }
 */
export function getFormErrors(error) {
  if (error === null || error === undefined) return { fields: {}, form: null };
  const code = error instanceof AccountRequestError ? error.code : null;
  const fieldError = code !== null && Object.hasOwn(FIELD_ERRORS, code) ? FIELD_ERRORS[code] : null;
  if (fieldError === null) return { fields: {}, form: getAccountErrorMessage(error) };
  return { fields: { [fieldError.field]: fieldError.message }, form: null };
}
