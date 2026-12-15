import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  NEW_PASSWORD,
  ORIGIN,
  PASSWORD,
  callWorker,
  interceptEmails,
  readCookies,
  readEmailLink,
  resetAccounts,
  signUp,
} from '../helpers/accounts.js';

/** The e-mail address of the player of the tests. */
const EMAIL = 'adam@exemple.fr';

/** The sender of the e-mails, the variable `EMAIL_FROM` of `wrangler.jsonc`. */
const EMAIL_FROM = "Jeu d'échecs <noreply@mail.issoufi.fr>";

/** The name of the session cookie on HTTPS, which the `__Secure-` prefix keeps off plain HTTP. */
const SESSION_COOKIE = '__Secure-better-auth.session_token';

/**
 * Signs in with an e-mail and a password.
 *
 * @param {object} [params]
 * @param {string} [params.email] The address, `EMAIL` by default.
 * @param {string} [params.password] The password, `PASSWORD` by default.
 * @param {Record<string, string>} [params.headers] More headers.
 * @returns {Promise<Response>} The answer of the Worker.
 */
function signIn({ email = EMAIL, password = PASSWORD, headers } = {}) {
  return callWorker({ route: '/api/auth/sign-in/email', body: { email, password }, headers });
}

/**
 * Reads the account of the player of the cookies.
 *
 * @param {string[]} cookies The cookies of the session.
 * @returns {Promise<Response>} The answer of `GET /api/me`.
 */
function readMe(cookies) {
  return callWorker({ route: '/api/me', cookies });
}

/**
 * Reads the code of an error of the API, from its JSON body.
 *
 * @param {Response} response The answer.
 * @returns {Promise<string>} The code.
 */
async function readCode(response) {
  const { code } = await response.json();
  return code;
}

beforeEach(async () => {
  await resetAccounts();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('a sign-up with an e-mail', () => {
  it('signs the player in with an HttpOnly, Secure, SameSite=Lax cookie', async () => {
    interceptEmails();
    const { response } = await signUp();

    expect(response.status).toBe(200);
    const [cookie] = response.headers.getSetCookie();
    expect(cookie.startsWith(`${SESSION_COOKIE}=`)).toBe(true);
    expect(cookie).toContain('; HttpOnly');
    expect(cookie).toContain('; Secure');
    expect(cookie).toContain('; SameSite=Lax');
    expect(cookie).toContain('; Path=/');
  });

  it('hashes the password with scrypt in a Durable Object, never keeping it as typed', async () => {
    interceptEmails();
    const newUniqueId = vi.spyOn(env.PASSWORD_HASHER, 'newUniqueId');
    await signUp();

    expect(newUniqueId).toHaveBeenCalledOnce();
    const { password } = await env.DB.prepare(
      `SELECT "password" FROM "account" WHERE "providerId" = 'credential'`
    ).first();
    expect(password).toMatch(/^[0-9a-f]{32}:[0-9a-f]{128}$/);
  });

  it('keeps the pseudo in the profile, and no name', async () => {
    interceptEmails();
    const { response, cookies } = await signUp({ pseudo: '  Issoufi ' });

    expect((await response.json()).user.name).toBe('');
    const me = await (await readMe(cookies)).json();
    expect(me).toMatchObject({ email: EMAIL, emailVerified: false, pseudo: 'Issoufi' });
  });

  it('sends the e-mail that confirms the address, through Resend, from the domain of the site', async () => {
    const emails = interceptEmails();
    await signUp();

    expect(emails).toHaveLength(1);
    const [email] = emails;
    expect(email).toMatchObject({
      from: EMAIL_FROM,
      to: [EMAIL],
      subject: 'Confirmez votre adresse e-mail',
      authorization: `Bearer ${env.RESEND_API_KEY}`,
    });
    const link = readEmailLink(email);
    expect(link.origin + link.pathname).toBe(`${ORIGIN}/api/auth/verify-email`);
    expect(link.searchParams.get('callbackURL')).toBe('/');
  });

  it('keeps the account when Resend refuses the e-mail, which the player can ask again', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    interceptEmails({ status: 500 });
    const { response, cookies } = await signUp();

    expect(response.status).toBe(200);
    expect((await readMe(cookies)).status).toBe(200);
  });

  it.each([
    ['too short', 'ab'],
    ['too long', 'a'.repeat(21)],
    ['with a space', 'Adam Issoufi'],
    ['in another alphabet', 'Вася'],
    ['with a sign', 'adam!'],
    ['of spaces only', '   '],
    ['empty', ''],
    ['not a string', 42],
    ['null', null],
  ])('refuses a pseudo %s, before any account is written', async (_case, pseudo) => {
    const emails = interceptEmails();
    const { response } = await signUp({ pseudo });

    expect(response.status).toBe(400);
    expect(await readCode(response)).toBe('INVALID_PSEUDO');
    expect(emails).toHaveLength(0);
    expect((await signIn()).status).toBe(401);
  });

  it('refuses a sign-up without a pseudo', async () => {
    const response = await callWorker({
      route: '/api/auth/sign-up/email',
      body: { name: 'Adam', email: EMAIL, password: PASSWORD },
    });

    expect(response.status).toBe(400);
    expect(await readCode(response)).toBe('INVALID_PSEUDO');
  });

  it('refuses a body that is not an object', async () => {
    const response = await callWorker({ route: '/api/auth/sign-up/email', body: [EMAIL] });

    expect(response.status).toBe(400);
  });

  it('refuses a pseudo that another player has, whatever the case of its letters', async () => {
    const emails = interceptEmails();
    await signUp();
    const { response } = await signUp({ pseudo: 'ISSOUFI', email: 'autre@exemple.fr' });

    expect(response.status).toBe(409);
    expect(await readCode(response)).toBe('PSEUDO_TAKEN');
    expect(emails).toHaveLength(1);
  });

  it('refuses a pseudo that differs from another by the case of an accented letter', async () => {
    const emails = interceptEmails();
    await signUp({ pseudo: 'Élodie' });
    const { response } = await signUp({ pseudo: 'élodie', email: 'autre@exemple.fr' });

    expect(response.status).toBe(409);
    expect(await readCode(response)).toBe('PSEUDO_TAKEN');
    expect(emails).toHaveLength(1);
  });

  it.each([['not-an-e-mail'], ['adam@'], ['']])('refuses the e-mail address %j', async (email) => {
    interceptEmails();
    const { response } = await signUp({ email });

    expect(response.status).toBe(400);
  });

  it('refuses an e-mail address that has an account', async () => {
    interceptEmails();
    await signUp();
    const { response } = await signUp({ pseudo: 'Autre', email: EMAIL.toUpperCase() });

    expect(response.status).toBe(422);
    expect(await readCode(response)).toBe('USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL');
  });

  it('refuses a password under 10 characters', async () => {
    const { response } = await signUp({ password: 'echecs26' });

    expect(response.status).toBe(400);
    expect(await readCode(response)).toBe('PASSWORD_TOO_SHORT');
  });

  it.each([
    ['without a digit', 'echecsetmat'],
    ['without a letter', '2026202620'],
  ])('refuses a password %s', async (_case, password) => {
    const { response } = await signUp({ password });

    expect(response.status).toBe(400);
    expect(await readCode(response)).toBe('PASSWORD_TOO_WEAK');
  });
});

describe('the link of the confirmation e-mail', () => {
  it('confirms the address, then sends the browser to the page given at sign-up', async () => {
    const emails = interceptEmails();
    const { cookies } = await signUp();
    const link = readEmailLink(emails[0]);
    const response = await callWorker({ route: `${link.pathname}${link.search}`, cookies });

    expect(response.status).toBe(302);
    expect(response.headers.get('Location')).toBe('/');
    expect((await (await readMe(cookies)).json()).emailVerified).toBe(true);
  });

  it('signs in a browser that has no session', async () => {
    const emails = interceptEmails();
    await signUp();
    const link = readEmailLink(emails[0]);
    const response = await callWorker({ route: `${link.pathname}${link.search}` });

    expect(response.status).toBe(302);
    const me = await readMe(readCookies(response));
    expect(me.status).toBe(200);
    expect((await me.json()).emailVerified).toBe(true);
  });

  it('can be sent again once a minute from the same IP address', async () => {
    const emails = interceptEmails();
    const { cookies } = await signUp();
    const resend = () =>
      callWorker({
        route: '/api/auth/send-verification-email',
        body: { email: EMAIL, callbackURL: '/' },
        cookies,
      });

    expect((await resend()).status).toBe(200);
    expect((await resend()).status).toBe(429);
    expect(emails).toHaveLength(2);
  });
});

describe('a sign-in with an e-mail', () => {
  it('opens a session that reads the account', async () => {
    interceptEmails();
    await signUp();
    const response = await signIn();

    expect(response.status).toBe(200);
    const me = await readMe(readCookies(response));
    expect(me.status).toBe(200);
    expect((await me.json()).pseudo).toBe('Issoufi');
  });

  it('refuses a wrong password', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    interceptEmails();
    await signUp();
    const response = await signIn({ password: 'mauvais-mot-2' });

    expect(response.status).toBe(401);
    expect(await readCode(response)).toBe('INVALID_EMAIL_OR_PASSWORD');
    expect(response.headers.getSetCookie()).toEqual([]);
  });

  it('refuses an address without an account with the same answer', async () => {
    const response = await signIn({ email: 'inconnu@exemple.fr' });

    expect(response.status).toBe(401);
    expect(await readCode(response)).toBe('INVALID_EMAIL_OR_PASSWORD');
  });

  it('refuses a bad e-mail address', async () => {
    const response = await signIn({ email: 'pas-une-adresse' });

    expect(response.status).toBe(400);
  });

  it('keeps neither the IP address nor the browser of the session, nor the photo', async () => {
    interceptEmails();
    const image = 'https://exemple.fr/photo.png';
    const body = { pseudo: 'Issoufi', email: EMAIL, password: PASSWORD, image };
    expect((await callWorker({ route: '/api/auth/sign-up/email', body })).status).toBe(200);
    await signIn({ headers: { 'User-Agent': 'Mozilla/5.0 Firefox/150.0' } });

    const { results: sessions } = await env.DB.prepare(
      'SELECT "ipAddress", "userAgent" FROM "session"'
    ).all();
    expect(sessions).toEqual([
      { ipAddress: null, userAgent: null },
      { ipAddress: null, userAgent: null },
    ]);
    expect(await env.DB.prepare('SELECT "image" FROM "user"').first()).toEqual({ image: null });
    const { results: counts } = await env.DB.prepare('SELECT "key" FROM "rateLimit"').all();
    expect(counts.length).toBeGreaterThan(0);
    expect(counts.every(({ key }) => /^[0-9a-f]{64}$/.test(key))).toBe(true);
  });

  it('has a database that refuses an IP address, a browser or a photo', async () => {
    interceptEmails();
    await signUp();

    await expect(
      env.DB.prepare(`UPDATE "session" SET "ipAddress" = '203.0.113.7'`).run()
    ).rejects.toThrow('CHECK constraint failed');
    await expect(
      env.DB.prepare(`UPDATE "session" SET "userAgent" = 'Firefox'`).run()
    ).rejects.toThrow('CHECK constraint failed');
    await expect(env.DB.prepare(`UPDATE "user" SET "image" = 'photo.png'`).run()).rejects.toThrow(
      'CHECK constraint failed'
    );
  });

  it('blocks the IP address for 15 minutes after 5 attempts', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    interceptEmails();
    await signUp();
    for (let attempt = 1; attempt <= 5; attempt += 1) {
      expect((await signIn({ password: 'mauvais-mot-2' })).status).toBe(401);
    }

    const blocked = await signIn();
    expect(blocked.status).toBe(429);
    expect(Number(blocked.headers.get('X-Retry-After'))).toBeGreaterThan(14 * 60);
    expect((await signIn({ headers: { 'CF-Connecting-IP': '198.51.100.4' } })).status).toBe(200);
  });
});

describe('a sign-out', () => {
  it('ends the session, which no longer reads the account', async () => {
    interceptEmails();
    const { cookies } = await signUp();
    const response = await callWorker({ route: '/api/auth/sign-out', body: {}, cookies });

    expect(response.status).toBe(200);
    expect((await readMe(cookies)).status).toBe(401);
  });
});

describe('the password reset', () => {
  /**
   * Asks for the e-mail of the password reset.
   *
   * @param {string} [email] The address of the account, `EMAIL` by default.
   * @returns {Promise<Response>} The answer of the Worker.
   */
  function askReset(email = EMAIL) {
    return callWorker({
      route: '/api/auth/request-password-reset',
      body: { email, redirectTo: '/connexion' },
    });
  }

  it('sends a link that leads to the page of the new password with its token', async () => {
    const emails = interceptEmails();
    await signUp();
    expect((await askReset()).status).toBe(200);

    expect(emails).toHaveLength(2);
    expect(emails[1]).toMatchObject({ to: [EMAIL], subject: 'Choisissez un nouveau mot de passe' });
    const link = readEmailLink(emails[1]);
    const response = await callWorker({ route: `${link.pathname}${link.search}` });
    expect(response.status).toBe(302);
    const location = new URL(response.headers.get('Location'), ORIGIN);
    expect(location.pathname).toBe('/connexion');
    expect(location.searchParams.get('token')).toBeTruthy();
  });

  it('changes the password and signs every device out', async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => {});
    const emails = interceptEmails();
    const { cookies } = await signUp();
    await askReset();
    const token = readEmailLink(emails[1]).pathname.split('/').at(-1);
    const response = await callWorker({
      route: '/api/auth/reset-password',
      body: { newPassword: NEW_PASSWORD, token },
    });

    expect(response.status).toBe(200);
    expect((await readMe(cookies)).status).toBe(401);
    expect((await signIn()).status).toBe(401);
    expect((await signIn({ password: NEW_PASSWORD })).status).toBe(200);
  });

  it('refuses a new password without a digit', async () => {
    const response = await callWorker({
      route: '/api/auth/reset-password',
      body: { newPassword: 'echecsetmat', token: 'any' },
    });

    expect(response.status).toBe(400);
    expect(await readCode(response)).toBe('PASSWORD_TOO_WEAK');
  });

  it('answers an address without an account the same way, without sending anything', async () => {
    const emails = interceptEmails();
    const response = await askReset('inconnu@exemple.fr');

    expect(response.status).toBe(200);
    expect(emails).toHaveLength(0);
  });
});

describe('an answer of Better Auth', () => {
  it('is never cached, nor guessed another type by the browser', async () => {
    const response = await callWorker({ route: '/api/auth/get-session' });

    expect(response.status).toBe(200);
    expect(response.headers.get('Cache-Control')).toBe('no-store');
    expect(response.headers.get('X-Content-Type-Options')).toBe('nosniff');
  });
});
