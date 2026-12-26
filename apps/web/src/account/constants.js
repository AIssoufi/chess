import { ROUTE_PATHS } from '../routes/constants.js';

/**
 * The routes of the API of the accounts that the app calls, which the Worker answers
 * (`docs/accounts.md`): Better Auth under `/api/auth`, the account of the player at `/api/me`.
 */
export const ACCOUNT_API_PATHS = Object.freeze({
  me: '/api/me',
  signIn: '/api/auth/sign-in/email',
  signUp: '/api/auth/sign-up/email',
  signOut: '/api/auth/sign-out',
  requestPasswordReset: '/api/auth/request-password-reset',
  resetPassword: '/api/auth/reset-password',
  sendVerificationEmail: '/api/auth/send-verification-email',
});

/** The methods of the requests of the accounts. */
export const ACCOUNT_METHODS = Object.freeze({ read: 'GET', send: 'POST', change: 'PATCH' });

/** The media type of the JSON bodies that the requests send and the API answers with. */
export const JSON_MEDIA_TYPE = 'application/json';

/** The key of the account of the player in the cache of TanStack Query. */
export const ACCOUNT_QUERY_KEY = Object.freeze(['account']);

/**
 * How the key of everything else that belongs to the account starts in the cache of TanStack Query,
 * such as its finished games: the app forgets it all when the session ends, so that the next player
 * of this browser never sees it. It does not start as `ACCOUNT_QUERY_KEY`, whose readings the
 * settings cancel and start again.
 */
export const ACCOUNT_DATA_QUERY_KEY = Object.freeze(['account-data']);

/**
 * How long the app waits before it asks for the account again when the API did not give it, after
 * each request that failed, in milliseconds: the delays of the mockups for a connection that comes
 * back by itself. After the last one it no longer asks by itself, only when the network or the page
 * comes back, or after a change of a setting (docs/accounts.md, « The settings »).
 */
export const ACCOUNT_RETRY_DELAYS_MS = Object.freeze([1000, 2000, 4000, 8000, 16_000]);

/**
 * The key of `localStorage` under which the app remembers that this browser signed in, so that it
 * asks `/api/me` for the account only then: a visitor sends no request, even offline, and the
 * browser logs no 401. It holds no personal data, and the session itself stays in its `HttpOnly`
 * cookie.
 */
export const SIGNED_IN_STORAGE_KEY = 'ec-signed-in';

/** The value of `SIGNED_IN_STORAGE_KEY` while this browser is signed in. */
export const SIGNED_IN_VALUE = 'true';

/** The HTTP statuses that change what the app does with an answer of the API. */
export const HTTP_STATUSES = Object.freeze({
  unauthorized: 401,
  tooManyRequests: 429,
  serverError: 500,
});

/**
 * The header in which Better Auth gives, with a 429, the seconds until its rate limit lets the
 * request through again.
 */
export const RETRY_AFTER_HEADER = 'X-Retry-After';

/** The seconds of a minute, in which the messages of the rate limit count. */
export const SECONDS_PER_MINUTE = 60;

/**
 * The codes of the errors of the accounts: those that Better Auth and the API of the Worker answer
 * in the `code` of their body, and those that the app gives an answer without one, or a request
 * that never got an answer.
 */
export const ACCOUNT_ERROR_CODES = Object.freeze({
  invalidCredentials: 'INVALID_EMAIL_OR_PASSWORD',
  invalidEmail: 'INVALID_EMAIL',
  emailTaken: 'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL',
  passwordTooShort: 'PASSWORD_TOO_SHORT',
  passwordTooLong: 'PASSWORD_TOO_LONG',
  passwordTooWeak: 'PASSWORD_TOO_WEAK',
  invalidPseudo: 'INVALID_PSEUDO',
  pseudoTaken: 'PSEUDO_TAKEN',
  invalidToken: 'INVALID_TOKEN',
  tokenExpired: 'TOKEN_EXPIRED',
  unauthorized: 'UNAUTHORIZED',
  otherAccount: 'OTHER_ACCOUNT',
  accountsUnavailable: 'ACCOUNTS_UNAVAILABLE',
  tooManyRequests: 'TOO_MANY_REQUESTS',
  network: 'NETWORK_ERROR',
  server: 'SERVER_ERROR',
});

/**
 * The path where the link of the confirmation e-mail leads once Better Auth has checked it: the
 * home, with `CONFIRMATION_PARAM`, where the player reads that the address is confirmed. Better
 * Auth adds `error=<code>` to it when the link has expired or is wrong.
 */
export const CONFIRMATION_PARAM = Object.freeze({ name: 'adresse', value: 'confirmee' });

/** The `callbackURL` of the sign-up: the path of the link of its confirmation e-mail. */
export const CONFIRMATION_CALLBACK_PATH = `${ROUTE_PATHS.home}?${CONFIRMATION_PARAM.name}=${CONFIRMATION_PARAM.value}`;

/**
 * The `redirectTo` of a request of a new password: the sign-in screen, which Better Auth opens with
 * `token=<token>` when the link of the e-mail is valid, and with `error=INVALID_TOKEN` otherwise.
 */
export const RESET_PASSWORD_CALLBACK_PATH = ROUTE_PATHS.signIn;

/** The parameters that Better Auth adds to the path where the link of an e-mail leads. */
export const LINK_PARAMS = Object.freeze({ token: 'token', error: 'error' });

/** What the screens know of the player, as `useAccount` tells it. */
export const ACCOUNT_STATUSES = Object.freeze({
  visitor: 'visitor',
  pending: 'pending',
  signedIn: 'signedIn',
});

/**
 * The messages of the errors of the accounts, in French. The mockup words the wrong password and
 * the rate limit (the states of "Connexion"), the network and the server after the banners of
 * "Réseau états", and the designer words the pseudo ones (#425); the others wait for the designer
 * (deviation of #439).
 */
export const ACCOUNT_MESSAGES = Object.freeze({
  invalidCredentials: 'Adresse e-mail ou mot de passe incorrect.',
  emailMissing: 'Indiquez votre adresse e-mail.',
  emailInvalid: 'Cette adresse e-mail n’est pas valide.',
  emailTaken: 'Un compte existe déjà avec cette adresse. Connectez-vous plutôt.',
  passwordMissing: 'Indiquez votre mot de passe.',
  passwordRule: '10 caractères au moins, avec des chiffres et des lettres.',
  passwordTooLong: '128 caractères au plus.',
  passwordsDiffer: 'Les deux mots de passe ne sont pas les mêmes.',
  pseudoMissing: 'Choisissez un pseudo.',
  pseudoRule: 'De 3 à 20 caractères\u00a0: lettres, chiffres, _ ou -, sans espace.',
  pseudoTaken: 'Ce pseudo est déjà pris. Essayez-en un autre.',
  linkExpired: 'Ce lien a expiré ou a déjà servi. Demandez-en un nouveau.',
  network: 'Pas de connexion internet. Vérifiez le réseau, puis réessayez.',
  server: 'Le serveur ne répond pas. Réessayez dans un instant.',
  tooManyRequestsStart: 'Trop d’essais. Réessayez dans',
  tooManyRequestsSoon: 'Trop d’essais. Réessayez dans quelques minutes.',
});

/**
 * The seconds before an e-mail of the account can be sent again: the rate limit of the Worker lets
 * one reset or confirmation e-mail through a minute (« possible dans 60 s »).
 */
export const RESEND_DELAY_S = 60;
