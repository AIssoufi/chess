import { APIError, createAuthMiddleware } from 'better-auth/api';
import { isPseudoTaken, savePseudo } from '../profile/queries.js';
import { PSEUDO_ERROR_CODES } from '../profile/constants.js';
import { normalizePseudo } from '../profile/utils.js';
import { isPlainObject } from '../utils/objects.js';
import {
  DISCARDED_FIELDS,
  NEW_PASSWORD_FIELDS,
  SIGN_UP_PATH,
  WEAK_PASSWORD_CODE,
} from './constants.js';
import { clearFields, hasLettersAndDigits } from './utils.js';

/**
 * The name that a sign-up with an e-mail gives the Better Auth user: none, since the sign-up form
 * asks for a pseudo, kept in the table `profile`, and Better Auth requires a `name`.
 */
const NO_NAME = '';

/**
 * Reads the body of a request of Better Auth as an object, whatever was sent.
 *
 * @param {unknown} body The body that Better Auth parsed.
 * @returns {Record<string, unknown>} The body, or an empty object when it is not an object.
 */
function readBody(body) {
  return isPlainObject(body) ? body : {};
}

/**
 * Refuses a new password without a letter and a digit, on the routes that receive one.
 *
 * @param {object} params
 * @param {string} params.path The route of Better Auth, such as `/sign-up/email`.
 * @param {Record<string, unknown>} params.body The body of the request.
 * @throws {APIError} A 400 of code `PASSWORD_TOO_WEAK` for such a password.
 */
function checkNewPassword({ path, body }) {
  const field = NEW_PASSWORD_FIELDS[path];
  const password = field === undefined ? undefined : body[field];
  const isWeak = typeof password === 'string' && !hasLettersAndDigits(password);
  if (isWeak) {
    throw new APIError('BAD_REQUEST', {
      code: WEAK_PASSWORD_CODE,
      message: 'The password needs letters and digits.',
    });
  }
}

/**
 * Reads the pseudo of a sign-up and checks that nobody has it.
 *
 * @param {object} params
 * @param {D1Database} params.db The database of the accounts.
 * @param {Record<string, unknown>} params.body The body of the sign-up.
 * @returns {Promise<string>} The pseudo, as `normalizePseudo` gives it.
 * @throws {APIError} A 400 of code `INVALID_PSEUDO` for a pseudo that breaks the rules, a 409 of
 *   code `PSEUDO_TAKEN` for one that another player has.
 */
async function readFreePseudo({ db, body }) {
  const pseudo = normalizePseudo(body.pseudo);
  if (pseudo === null) {
    throw new APIError('BAD_REQUEST', {
      code: PSEUDO_ERROR_CODES.invalid,
      message: 'The pseudo needs 3 to 20 letters, digits, - or _.',
    });
  }
  if (await isPseudoTaken({ db, pseudo })) {
    throw new APIError('CONFLICT', {
      code: PSEUDO_ERROR_CODES.taken,
      message: 'Another player has this pseudo.',
    });
  }
  return pseudo;
}

/**
 * Builds the hook that runs before each route of Better Auth: it refuses a new password without a
 * letter and a digit, and, on a sign-up with an e-mail, a pseudo that breaks the rules or that
 * another player has, before any account is written. A sign-up then reaches Better Auth with the
 * pseudo it will keep and no name.
 *
 * @param {object} params
 * @param {D1Database} params.db The database of the accounts.
 * @returns {ReturnType<typeof createAuthMiddleware>} The hook, for `hooks.before`.
 */
export function createBeforeHook({ db }) {
  return createAuthMiddleware(async (context) => {
    const body = readBody(context.body);
    checkNewPassword({ path: context.path, body });
    if (context.path !== SIGN_UP_PATH) return undefined;

    const pseudo = await readFreePseudo({ db, body });
    return { context: { body: { ...body, pseudo, name: NO_NAME } } };
  });
}

/**
 * The hook that clears the fields of a table that the accounts never keep, before each write.
 *
 * @param {readonly string[]} fields The fields, those of `DISCARDED_FIELDS` for the table.
 * @returns {{ before: () => Promise<{ data: Record<string, null> }> }} The hook, for `create` or
 *   `update` of the table in `databaseHooks`.
 */
function clearBeforeWrite(fields) {
  return { before: async () => ({ data: clearFields(fields) }) };
}

/**
 * Builds the hooks of the tables of Better Auth:
 * - each write of a user or a session clears the fields of `DISCARDED_FIELDS` (the photo, the IP
 *   address, the browser), which the privacy page promises never to keep (#416);
 * - a sign-up with an e-mail writes the profile of the new player with its pseudo. When another
 *   player took that pseudo between the check of the sign-up and this write, the account stays
 *   without a profile, and `GET /api/me` gives it no pseudo until the player chooses one.
 *
 * @param {object} params
 * @param {D1Database} params.db The database of the accounts.
 * @returns {object} The hooks, for `databaseHooks`.
 */
export function createDatabaseHooks({ db }) {
  return {
    user: {
      create: {
        ...clearBeforeWrite(DISCARDED_FIELDS.user),
        after: async (user, context) => {
          const pseudo = normalizePseudo(readBody(context?.body).pseudo);
          const isSignUpWithPseudo = context?.path === SIGN_UP_PATH && pseudo !== null;
          if (isSignUpWithPseudo) await savePseudo({ db, userId: user.id, pseudo });
        },
      },
      update: clearBeforeWrite(DISCARDED_FIELDS.user),
    },
    session: {
      create: clearBeforeWrite(DISCARDED_FIELDS.session),
      update: clearBeforeWrite(DISCARDED_FIELDS.session),
    },
  };
}
