import { AUTH_BASE_PATH, DIGIT_PATTERN, LETTER_PATTERN } from './constants.js';

/**
 * The bindings of the Worker (`wrangler.jsonc`), each missing when it is not set.
 *
 * @typedef {object} WorkerEnv
 * @property {{ fetch: (request: Request) => Promise<Response> }} ASSETS The static assets.
 * @property {D1Database} [DB] The database of the accounts.
 * @property {string} [BETTER_AUTH_SECRET] The secret that signs the cookies and the links.
 * @property {string} [RESEND_API_KEY] The key of the API of Resend, which sends the e-mails.
 * @property {string} [EMAIL_FROM] The sender of the e-mails.
 * @property {DurableObjectNamespace} [PASSWORD_HASHER] The Durable Objects that hash the passwords.
 * @property {DurableObjectNamespace} [GAME_REFEREE] The Durable Objects that replay the games.
 */

/**
 * What the accounts need, read from the bindings of the Worker.
 *
 * @typedef {object} AccountSettings
 * @property {D1Database} db The database of the accounts.
 * @property {string} secret The secret of Better Auth.
 * @property {string} resendApiKey The key of the API of Resend.
 * @property {string} emailFrom The sender of the e-mails.
 * @property {DurableObjectNamespace} passwordHasher The Durable Objects that hash the passwords.
 * @property {DurableObjectNamespace} gameReferee The Durable Objects that replay the games.
 */

/**
 * Tells whether a binding holds a text other than spaces.
 *
 * @param {unknown} value The binding.
 * @returns {boolean} Whether it is set.
 */
function isFilledText(value) {
  return typeof value === 'string' && value.trim() !== '';
}

/**
 * Reads what the accounts need from the bindings of the Worker: the database, the secret of Better
 * Auth, the key and the sender of Resend, and the Durable Objects that hash the passwords and
 * replay the games (`docs/accounts-setup.md`).
 *
 * @param {Partial<WorkerEnv> | undefined} env The bindings of the Worker.
 * @returns {AccountSettings | null} The settings, or `null` when one of them is missing, as on a
 *   Worker that was never given its secrets: the accounts are then off.
 */
export function readAccountSettings(env) {
  const { DB: db, BETTER_AUTH_SECRET: secret, RESEND_API_KEY: resendApiKey } = env ?? {};
  const { EMAIL_FROM: emailFrom } = env ?? {};
  const { PASSWORD_HASHER: passwordHasher, GAME_REFEREE: gameReferee } = env ?? {};
  const hasBindings = [db, passwordHasher, gameReferee].every((binding) => binding !== undefined);
  const hasTexts = [secret, resendApiKey, emailFrom].every((value) => isFilledText(value));
  const hasEverySetting = hasBindings && hasTexts;
  if (!hasEverySetting) return null;

  return { db, secret, resendApiKey, emailFrom, passwordHasher, gameReferee };
}

/**
 * Tells whether a path of the site belongs to Better Auth, under `AUTH_BASE_PATH`.
 *
 * @param {string} pathname The path of a request.
 * @returns {boolean} Whether Better Auth answers it.
 * @example
 * isAuthPath('/api/auth/sign-in/email'); // true
 * isAuthPath('/api/authors'); // false
 */
export function isAuthPath(pathname) {
  return pathname === AUTH_BASE_PATH || pathname.startsWith(`${AUTH_BASE_PATH}/`);
}

/**
 * Tells whether a password mixes letters and digits, as « Solide : 10 caractères, chiffres et
 * lettres » asks; Better Auth checks its length.
 *
 * @param {string} password The password.
 * @returns {boolean} Whether it holds at least one letter and one digit.
 * @example
 * hasLettersAndDigits('echecs2026'); // true
 * hasLettersAndDigits('echecsetmat'); // false
 */
export function hasLettersAndDigits(password) {
  return LETTER_PATTERN.test(password) && DIGIT_PATTERN.test(password);
}

/**
 * Gives the values that clear some fields of a row: `null` for each one.
 *
 * @param {readonly string[]} fields The names of the fields, such as those of `DISCARDED_FIELDS`.
 * @returns {Record<string, null>} The values, to merge into the row before it is written.
 * @example
 * clearFields(['ipAddress', 'userAgent']); // { ipAddress: null, userAgent: null }
 */
export function clearFields(fields) {
  return Object.fromEntries(fields.map((field) => [field, null]));
}
