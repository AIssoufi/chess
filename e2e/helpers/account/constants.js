import { ACCOUNT_API_PATHS } from '../../../apps/web/src/account/constants.js';

/** The pattern of every request of the API of the accounts, which the browser tests answer. */
export const ACCOUNT_API_PATTERN = '**/api/**';

/** The account that the answers of the API give, before the changes of a test. */
export const SAMPLE_ACCOUNT = Object.freeze({
  id: 'user-439',
  email: 'issoufi@exemple.fr',
  emailVerified: true,
  pseudo: 'Issoufi',
  createdAt: '2026-12-09T10:00:00.000Z',
  settings: Object.freeze({}),
});

/** The HTTP status of the answers of the API: a success, so that no console error fails a test. */
export const OK_STATUS = 200;

/**
 * The HTTP status of a path that the API of the browser tests does not answer, which the browser
 * logs as a console error, so that the fixtures fail the test that reaches it.
 */
export const NOT_IMPLEMENTED_STATUS = 501;

/** The paths of the API that end the session of the account, or start it. */
export const SESSION_PATHS = Object.freeze({
  start: new Set([ACCOUNT_API_PATHS.signIn, ACCOUNT_API_PATHS.signUp]),
  end: new Set([ACCOUNT_API_PATHS.signOut]),
});

/** The paths of the API that only answer that the request was taken, as Better Auth does. */
export const STATUS_ONLY_PATHS = new Set([
  ACCOUNT_API_PATHS.requestPasswordReset,
  ACCOUNT_API_PATHS.resetPassword,
  ACCOUNT_API_PATHS.sendVerificationEmail,
]);
