import { env, exports } from 'cloudflare:workers';
import { vi } from 'vitest';
import { RESEND_API_URL } from '../../src/email/constants.js';

/** The origin of the site in the tests: HTTPS, as in production, so that the cookie is `Secure`. */
export const ORIGIN = 'https://chess.test';

/** A password that the accounts accept: 10 characters, letters and digits. */
export const PASSWORD = 'echecs2026';

/** Another password that the accounts accept, for the password reset. */
export const NEW_PASSWORD = 'roque-2027';

/** The IP address of the visitor, as Cloudflare gives it, which the rate limit counts by. */
export const CLIENT_IP = '203.0.113.7';

/** When the users of `insertUser` were created. */
const USER_CREATED_AT = '2026-12-09T10:00:00.000Z';

/**
 * Empties the tables of the accounts, which keep their rows from one test of a file to the next:
 * the users, with their sessions, their passwords, their profiles, their settings and their games,
 * the links of the e-mails and the counts of the rate limit.
 *
 * @returns {Promise<unknown>} Settles once the tables are empty.
 */
export function resetAccounts() {
  return env.DB.batch(
    ['user', 'verification', 'rateLimit'].map((table) => env.DB.prepare(`DELETE FROM "${table}"`))
  );
}

/**
 * Writes a Better Auth user, which the rows of a player need, without a sign-up.
 *
 * @param {string} id The id of the user, also the name of its e-mail address.
 * @returns {D1PreparedStatement} The statement, for a batch or a run.
 */
export function insertUser(id) {
  return env.DB.prepare(
    `INSERT INTO "user" ("id", "name", "email", "emailVerified", "createdAt", "updatedAt")
       VALUES (?, '', ?, 0, ?, ?)`
  ).bind(id, `${id}@exemple.fr`, USER_CREATED_AT, USER_CREATED_AT);
}

/**
 * An e-mail that the Worker sent to Resend, as the tests read it.
 *
 * @typedef {object} SentEmail
 * @property {string} from The sender.
 * @property {string[]} to The addresses of the readers.
 * @property {string} subject The subject.
 * @property {string} text The body as text.
 * @property {string} html The body as HTML.
 * @property {string} authorization The `Authorization` header of the request to Resend.
 */

/**
 * Answers the requests that the Worker sends to Resend, as Resend does when it accepts an e-mail,
 * and keeps each e-mail. The Worker runs in the isolate of the tests, so it calls this `fetch`.
 *
 * @param {object} [params]
 * @param {number} [params.status] The status that Resend answers with, 200 by default.
 * @returns {SentEmail[]} The e-mails sent, in order, filled as the Worker sends them.
 */
export function interceptEmails({ status = 200 } = {}) {
  /** @type {SentEmail[]} */
  const emails = [];
  const realFetch = globalThis.fetch;
  vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const request = new Request(input, init);
    if (request.url !== RESEND_API_URL) return realFetch(input, init);

    const email = await request.json();
    emails.push({ ...email, authorization: request.headers.get('Authorization') });
    return Response.json({ id: `email-${emails.length}` }, { status });
  });
  return emails;
}

/**
 * Finds the link of an e-mail of the accounts, which its text gives after the text of its button.
 *
 * @param {SentEmail} email The e-mail.
 * @returns {URL} The link.
 */
export function readEmailLink(email) {
  const [link] = email.text.match(/https:\/\/\S+/) ?? [];
  return new URL(link);
}

/**
 * The cookies that a response sets, as the `name=value` pairs a browser sends back.
 *
 * @param {Response} response The response.
 * @returns {string[]} The cookies.
 */
export function readCookies(response) {
  return response.headers.getSetCookie().map((cookie) => cookie.split(';')[0]);
}

/**
 * Sends a request to the Worker, as a page of the site does, from the IP address `CLIENT_IP`.
 *
 * @param {object} params
 * @param {string} params.route The path, and its query if any.
 * @param {string} [params.method] The method, `POST` when a body is given, `GET` otherwise.
 * @param {unknown} [params.body] The body, sent as JSON.
 * @param {string[]} [params.cookies] The cookies to send.
 * @param {Record<string, string>} [params.headers] More headers.
 * @returns {Promise<Response>} The answer of the Worker, redirects not followed, its body already
 *   read: workerd keeps at most 6 answers open at once, and an unread one stays open until the end
 *   of the file, so that a later request would wait for ever.
 */
export async function callWorker({ route, method, body, cookies = [], headers = {} }) {
  const hasBody = body !== undefined;
  const response = await exports.default.fetch(`${ORIGIN}${route}`, {
    method: method ?? (hasBody ? 'POST' : 'GET'),
    redirect: 'manual',
    headers: {
      Origin: ORIGIN,
      'CF-Connecting-IP': CLIENT_IP,
      ...(hasBody && { 'Content-Type': 'application/json' }),
      ...(cookies.length > 0 && { Cookie: cookies.join('; ') }),
      ...headers,
    },
    body: hasBody ? JSON.stringify(body) : undefined,
  });
  const content = await response.arrayBuffer();
  return new Response(content, response);
}

/**
 * Signs a new player up with an e-mail.
 *
 * @param {object} [params]
 * @param {string} [params.pseudo] The pseudo, `Issoufi` by default.
 * @param {string} [params.email] The e-mail address, `adam@exemple.fr` by default.
 * @param {string} [params.password] The password, `PASSWORD` by default.
 * @returns {Promise<{ response: Response, cookies: string[] }>} The answer and its cookies.
 */
export async function signUp({
  pseudo = 'Issoufi',
  email = 'adam@exemple.fr',
  password = PASSWORD,
} = {}) {
  const response = await callWorker({
    route: '/api/auth/sign-up/email',
    body: { pseudo, email, password, callbackURL: '/' },
  });
  return { response, cookies: readCookies(response) };
}
