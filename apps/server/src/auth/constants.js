/**
 * Where the routes of Better Auth answer: `/api/auth/sign-up/email`, `/api/auth/sign-in/email`,
 * `/api/auth/verify-email`… (ADR 0016).
 */
export const AUTH_BASE_PATH = '/api/auth';

/** The name of the site, which Better Auth gives its own messages. */
export const APP_NAME = "Jeu d'échecs";

/** The least characters of a password: « Solide : 10 caractères », as the mockup asks. */
export const PASSWORD_MIN_LENGTH = 10;

/** The most characters of a password, the default of Better Auth, which caps the hashing work. */
export const PASSWORD_MAX_LENGTH = 128;

/** A letter of any alphabet, of which a password holds at least one (« chiffres et lettres »). */
export const LETTER_PATTERN = /\p{L}/u;

/** A digit, of which a password holds at least one (« chiffres et lettres »). */
export const DIGIT_PATTERN = /\p{Nd}/u;

/** The route of the sign-up with an e-mail, which also receives the pseudo of the new player. */
export const SIGN_UP_PATH = '/sign-up/email';

/**
 * The routes of Better Auth that receive a new password, each with the field of its body that
 * holds it. Each one refuses a password without a letter and a digit.
 */
export const NEW_PASSWORD_FIELDS = Object.freeze({
  [SIGN_UP_PATH]: 'password',
  '/reset-password': 'newPassword',
  '/change-password': 'newPassword',
});

/** The route of the sign-in with an e-mail, whose attempts the rate limit counts. */
export const SIGN_IN_PATH = '/sign-in/email';

/** One minute and one hour, in seconds, the unit of the durations of Better Auth. */
const MINUTE_S = 60;
const HOUR_S = 60 * MINUTE_S;

/**
 * The rate limits of the routes that the mockup bounds, per IP address, kept in the database under
 * a hash of the address (`RATE_LIMIT_KEY_HASH`): 5 tries of the sign-in in 15 minutes, which the
 * page only tells once they are spent (« Trop d’essais. Réessayez dans 2 minutes. »), and one e-mail
 * a minute, as « renvoyez le lien (possible dans 60 s) » says.
 */
export const RATE_LIMIT_RULES = Object.freeze({
  [SIGN_IN_PATH]: Object.freeze({ window: 15 * MINUTE_S, max: 5 }),
  '/request-password-reset': Object.freeze({ window: MINUTE_S, max: 1 }),
  '/send-verification-email': Object.freeze({ window: MINUTE_S, max: 1 }),
});

/** The milliseconds of a second: the rate limit counts its windows in seconds, `Date.now` in ms. */
export const MS_PER_S = 1000;

/**
 * How long a count of the rate limit stays in the database after its last request: the longest
 * window of `RATE_LIMIT_RULES`, longer than those of the default rules of Better Auth (10 to 60 s).
 */
export const RATE_LIMIT_ROW_LIFETIME_MS =
  Math.max(...Object.values(RATE_LIMIT_RULES).map(({ window }) => window)) * MS_PER_S;

/**
 * The hash with which the database keeps each key of the rate limit, `<IP address>|<route>`, keyed
 * with the secret of Better Auth: it never holds an IP address as such (#416).
 */
export const RATE_LIMIT_KEY_HASH = Object.freeze({ name: 'HMAC', hash: 'SHA-256' });

/**
 * The fields of the tables of Better Auth that the accounts never keep, as the privacy page
 * promises (#416): the photo of the profile, and the IP address and the browser of a session.
 * Their columns exist, since Better Auth reads them, but `migrations/0001_better_auth.sql` forbids
 * any value in them, and the hooks of the tables clear them before each write.
 */
export const DISCARDED_FIELDS = Object.freeze({
  user: Object.freeze(['image']),
  session: Object.freeze(['ipAddress', 'userAgent']),
});

/** How long the link of the password reset works: « Il est valable 1 heure », as the mockup says. */
export const RESET_PASSWORD_LINK_LIFETIME_S = HOUR_S;

/** How long the link that confirms an e-mail address works: one day. */
export const VERIFICATION_LINK_LIFETIME_S = 24 * HOUR_S;

/**
 * The header in which Cloudflare gives the IP address of the visitor, which the rate limit keys its
 * counts with.
 */
export const CLIENT_IP_HEADER = 'cf-connecting-ip';

/**
 * The code of the error that the hooks of Better Auth add to its own for a password without a
 * letter or a digit, which the sign-in screen turns into a French message. A pseudo has its own
 * (`PSEUDO_ERROR_CODES` of `profile/constants.js`).
 */
export const WEAK_PASSWORD_CODE = 'PASSWORD_TOO_WEAK';
