import { betterAuth } from 'better-auth';
import { buildPasswordResetEmail, buildVerificationEmail } from '../email/templates.js';
import {
  APP_NAME,
  AUTH_BASE_PATH,
  CLIENT_IP_HEADER,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  RATE_LIMIT_RULES,
  RESET_PASSWORD_LINK_LIFETIME_S,
  VERIFICATION_LINK_LIFETIME_S,
} from './constants.js';
import { createBeforeHook, createDatabaseHooks } from './hooks.js';
import { createRateLimitStorage } from './rateLimitStorage.js';

/**
 * Creates the Better Auth of the accounts (ADR 0016), under `/api/auth`, with e-mail and password
 * only:
 *
 * - a sign-up takes a pseudo, an e-mail address and a password of 10 to 128 characters with letters
 *   and digits, hashed with scrypt in a Durable Object, signs the player in at once, and sends the e-mail that confirms the address, whose
 *   link works for a day and signs the player in too;
 * - « Mot de passe oublié ? » sends a link that works for an hour; a new password signs every
 *   device out;
 * - the session is an `HttpOnly`, `SameSite=Lax` cookie, `Secure` and named `__Secure-…` on HTTPS;
 * - the rate limit, per IP address, is kept in the database, and no data goes to the telemetry of
 *   Better Auth.
 *
 * @param {object} params
 * @param {D1Database} params.db The database of the accounts, which Better Auth reads itself.
 * @param {string} params.secret The secret that signs the cookies and the links.
 * @param {string} params.baseURL The origin that received the request, such as
 *   `https://chess.issoufi.fr`, which the links of the e-mails start with.
 * @param {import('../email/resend.js').SendEmail} params.sendEmail Sends an e-mail.
 * @param {import('../passwords/utils.js').PasswordHashing} params.passwordHashing Hashes and checks
 *   the passwords, in place of Better Auth.
 * @returns {ReturnType<typeof betterAuth>} Better Auth, whose `handler` answers the requests of
 *   `/api/auth` and whose `api.getSession` reads the session of a request.
 */
export function createAuth({ db, secret, baseURL, sendEmail, passwordHashing }) {
  return betterAuth({
    appName: APP_NAME,
    baseURL,
    basePath: AUTH_BASE_PATH,
    secret,
    database: db,
    telemetry: { enabled: false },
    emailAndPassword: {
      enabled: true,
      minPasswordLength: PASSWORD_MIN_LENGTH,
      maxPasswordLength: PASSWORD_MAX_LENGTH,
      resetPasswordTokenExpiresIn: RESET_PASSWORD_LINK_LIFETIME_S,
      revokeSessionsOnPasswordReset: true,
      password: passwordHashing,
      sendResetPassword: ({ user, url }) =>
        sendEmail({ to: user.email, ...buildPasswordResetEmail({ url }) }),
    },
    emailVerification: {
      sendOnSignUp: true,
      autoSignInAfterVerification: true,
      expiresIn: VERIFICATION_LINK_LIFETIME_S,
      sendVerificationEmail: ({ user, url }) =>
        sendEmail({ to: user.email, ...buildVerificationEmail({ url }) }),
    },
    rateLimit: {
      enabled: true,
      // The table `rateLimit` of Better Auth, which this storage fills with hashed keys.
      storage: 'database',
      customStorage: createRateLimitStorage({ db, secret }),
      customRules: RATE_LIMIT_RULES,
    },
    advanced: { ipAddress: { ipAddressHeaders: [CLIENT_IP_HEADER] } },
    hooks: { before: createBeforeHook({ db }) },
    databaseHooks: createDatabaseHooks({ db }),
  });
}
