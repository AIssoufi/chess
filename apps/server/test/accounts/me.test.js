import { env } from 'cloudflare:workers';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { serveApi } from '../../src/api/serveApi.js';
import { ORIGIN, callWorker, interceptEmails, resetAccounts, signUp } from '../helpers/accounts.js';

/** The headers of every answer of the API. */
const API_HEADERS = Object.freeze({
  'Cache-Control': 'no-store',
  'X-Content-Type-Options': 'nosniff',
});

/**
 * Changes the account of the player of the cookies.
 *
 * @param {object} params
 * @param {string[]} params.cookies The cookies of the session.
 * @param {unknown} params.body The body, sent as JSON.
 * @returns {Promise<Response>} The answer of `PATCH /api/me`.
 */
function patchMe({ cookies, body }) {
  return callWorker({ route: '/api/me', method: 'PATCH', body, cookies });
}

/**
 * Checks that a response is an error of the API, in JSON, with the headers of the API.
 *
 * @param {object} params
 * @param {Response} params.response The answer.
 * @param {number} params.status The expected status.
 * @param {string} params.code The expected code.
 */
async function expectApiError({ response, status, code }) {
  expect(response.status).toBe(status);
  expect(response.headers.get('Content-Type')).toBe('application/json');
  expect(await response.json()).toEqual({ code });
  for (const [name, value] of Object.entries(API_HEADERS)) {
    expect(response.headers.get(name), name).toBe(value);
  }
}

/**
 * Reads the settings that the account of the player of the cookies keeps.
 *
 * @param {string[]} cookies The cookies of the session.
 * @returns {Promise<Record<string, unknown>>} The settings of `GET /api/me`.
 */
async function readSettings(cookies) {
  const response = await callWorker({ route: '/api/me', cookies });
  return (await response.json()).settings;
}

/** The cookies of the signed-in player of each test, `Issoufi`. */
let cookies;

beforeEach(async () => {
  await resetAccounts();
  interceptEmails();
  ({ cookies } = await signUp());
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe('GET /api/me', () => {
  it('gives the account of the signed-in player, never cached', async () => {
    const response = await callWorker({ route: '/api/me', cookies });

    expect(response.status).toBe(200);
    const me = await response.json();
    expect(me).toEqual({
      id: expect.any(String),
      email: 'adam@exemple.fr',
      emailVerified: false,
      pseudo: 'Issoufi',
      createdAt: expect.stringMatching(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/),
      settings: {},
    });
    expect(response.headers.get('Cache-Control')).toBe('no-store');
  });

  it('answers 401 without the session cookie', async () => {
    const response = await callWorker({ route: '/api/me' });

    await expectApiError({ response, status: 401, code: 'UNAUTHORIZED' });
  });

  it('answers 401 with a forged session cookie', async () => {
    const response = await callWorker({
      route: '/api/me',
      cookies: ['__Secure-better-auth.session_token=forged.signature'],
    });

    await expectApiError({ response, status: 401, code: 'UNAUTHORIZED' });
  });

  it('gives no pseudo to an account without a profile', async () => {
    await env.DB.prepare('DELETE FROM profile').run();
    const response = await callWorker({ route: '/api/me', cookies });

    expect((await response.json()).pseudo).toBeNull();
  });
});

describe('PATCH /api/me', () => {
  it('changes the pseudo, which GET then gives', async () => {
    const response = await patchMe({ cookies, body: { pseudo: ' Adam_2 ' } });

    expect(response.status).toBe(200);
    expect((await response.json()).pseudo).toBe('Adam_2');
    const me = await callWorker({ route: '/api/me', cookies });
    expect((await me.json()).pseudo).toBe('Adam_2');
  });

  it('changes the case of the letters of its own pseudo', async () => {
    const response = await patchMe({ cookies, body: { pseudo: 'ISSOUFI' } });

    expect(response.status).toBe(200);
    expect((await response.json()).pseudo).toBe('ISSOUFI');
  });

  it('gives a pseudo to an account without a profile', async () => {
    await env.DB.prepare('DELETE FROM profile').run();
    const response = await patchMe({ cookies, body: { pseudo: 'Issoufi' } });

    expect(response.status).toBe(200);
    expect((await response.json()).pseudo).toBe('Issoufi');
  });

  it('refuses a pseudo that another player has, whatever its case', async () => {
    await signUp({ pseudo: 'Magnus', email: 'magnus@exemple.fr' });
    const response = await patchMe({ cookies, body: { pseudo: 'magnus' } });

    await expectApiError({ response, status: 409, code: 'PSEUDO_TAKEN' });
    const me = await callWorker({ route: '/api/me', cookies });
    expect((await me.json()).pseudo).toBe('Issoufi');
  });

  it('refuses a pseudo of another player, whatever the case of its accented letters', async () => {
    await signUp({ pseudo: 'Zoé', email: 'zoe@exemple.fr' });
    const response = await patchMe({ cookies, body: { pseudo: 'ZOÉ' } });

    await expectApiError({ response, status: 409, code: 'PSEUDO_TAKEN' });
    const me = await callWorker({ route: '/api/me', cookies });
    expect((await me.json()).pseudo).toBe('Issoufi');
  });

  it.each([['ab'], ['a'.repeat(21)], ['Adam Issoufi'], [''], [null], [42], [['Adam']]])(
    'refuses the pseudo %j',
    async (pseudo) => {
      const response = await patchMe({ cookies, body: { pseudo } });

      await expectApiError({ response, status: 400, code: 'INVALID_PSEUDO' });
    }
  );

  it.each([
    ['without a field', {}],
    ['without a field that it knows', { theme: 'light' }],
    ['that is an array', ['Adam']],
    ['that is a string', 'Adam'],
    ['that is null', null],
  ])('refuses a body %s', async (_case, body) => {
    const response = await patchMe({ cookies, body });

    await expectApiError({ response, status: 400, code: 'INVALID_BODY' });
  });

  it('refuses a body that is not JSON', async () => {
    const response = await callWorker({
      route: '/api/me',
      method: 'PATCH',
      cookies,
      headers: { 'Content-Type': 'application/json' },
    });

    await expectApiError({ response, status: 400, code: 'INVALID_BODY' });
  });

  it.each([['text/plain'], ['application/x-www-form-urlencoded'], ['']])(
    'refuses a body of the type %j',
    async (type) => {
      const response = await callWorker({
        route: '/api/me',
        method: 'PATCH',
        cookies,
        headers: { 'Content-Type': type },
      });

      await expectApiError({ response, status: 415, code: 'UNSUPPORTED_MEDIA_TYPE' });
    }
  );

  it('accepts a JSON body with a charset', async () => {
    const response = await callWorker({
      route: '/api/me',
      method: 'PATCH',
      cookies,
      body: { pseudo: 'Adam' },
      headers: { 'Content-Type': 'Application/JSON; charset=utf-8' },
    });

    expect(response.status).toBe(200);
  });

  it('answers 401 without the session cookie, before reading the body', async () => {
    const response = await patchMe({ cookies: [], body: { pseudo: 'Adam' } });

    await expectApiError({ response, status: 401, code: 'UNAUTHORIZED' });
  });
});

describe('PATCH /api/me with settings', () => {
  it('keeps the changes, which GET then gives', async () => {
    const response = await patchMe({ cookies, body: { settings: { theme: 'light' } } });

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      pseudo: 'Issoufi',
      settings: { theme: 'light' },
    });
    expect(await readSettings(cookies)).toEqual({ theme: 'light' });
  });

  it('keeps the changes of two devices to two settings, and the last one to the same', async () => {
    await patchMe({ cookies, body: { settings: { theme: 'light', autoQueen: true } } });
    await patchMe({ cookies, body: { settings: { showsCoordinates: false } } });
    await patchMe({ cookies, body: { settings: { theme: 'dark' } } });

    expect(await readSettings(cookies)).toEqual({
      theme: 'dark',
      autoQueen: true,
      showsCoordinates: false,
    });
  });

  it('fills with the settings of a device only those that it does not keep', async () => {
    await patchMe({ cookies, body: { settings: { theme: 'light' } } });
    await patchMe({ cookies, body: { initialSettings: { theme: 'dark', autoQueen: true } } });

    expect(await readSettings(cookies)).toEqual({ theme: 'light', autoQueen: true });
  });

  it('changes the pseudo and the settings together', async () => {
    const response = await patchMe({
      cookies,
      body: { pseudo: 'Adam', settings: { autoQueen: true }, initialSettings: { theme: 'dark' } },
    });

    expect(await response.json()).toMatchObject({
      pseudo: 'Adam',
      settings: { theme: 'dark', autoQueen: true },
    });
  });

  it('keeps the settings of an account without a profile', async () => {
    await env.DB.prepare('DELETE FROM profile').run();
    const response = await patchMe({ cookies, body: { settings: { theme: 'light' } } });

    expect(await response.json()).toMatchObject({ pseudo: null, settings: { theme: 'light' } });
  });

  it('keeps the settings of each player apart', async () => {
    const other = await signUp({ pseudo: 'Magnus', email: 'magnus@exemple.fr' });
    await patchMe({ cookies, body: { settings: { theme: 'light' } } });

    expect(await readSettings(other.cookies)).toEqual({});
  });

  it('keeps the changes that name the account of the session', async () => {
    const { id } = await (await callWorker({ route: '/api/me', cookies })).json();
    const response = await patchMe({
      cookies,
      body: { accountId: id, settings: { theme: 'light' } },
    });

    expect(response.status).toBe(200);
    expect(await readSettings(cookies)).toEqual({ theme: 'light' });
  });

  it.each([
    ['another player', (id) => id],
    ['nobody', () => 'z9'],
    ['an empty text', () => ''],
  ])('refuses the changes for the account of %s and changes nothing', async (_case, getId) => {
    const other = await signUp({ pseudo: 'Magnus', email: 'magnus@exemple.fr' });
    const { id } = await (await callWorker({ route: '/api/me', cookies: other.cookies })).json();
    const response = await patchMe({
      cookies,
      body: { accountId: getId(id), pseudo: 'Adam', settings: { theme: 'light' } },
    });

    await expectApiError({ response, status: 409, code: 'OTHER_ACCOUNT' });
    const me = await (await callWorker({ route: '/api/me', cookies })).json();
    expect(me).toMatchObject({ pseudo: 'Issoufi', settings: {} });
    expect(me.settings).toEqual({});
    expect(await readSettings(other.cookies)).toEqual({});
  });

  it.each([
    ['an unknown setting', { settings: { sounds: true } }],
    ['a bad value beside a good one', { settings: { autoQueen: true, theme: 'sepia' } }],
    ['a value that is null', { settings: { theme: null } }],
    ['settings that are not an object', { settings: null }],
    ['a bad initial setting', { settings: { autoQueen: true }, initialSettings: { theme: 1 } }],
    ['a good pseudo and a bad setting', { pseudo: 'Adam', settings: { theme: 'sepia' } }],
  ])('refuses %s and changes nothing', async (_case, body) => {
    await patchMe({ cookies, body: { settings: { theme: 'light' } } });
    const response = await patchMe({ cookies, body });

    await expectApiError({ response, status: 400, code: 'INVALID_SETTINGS' });
    const me = await (await callWorker({ route: '/api/me', cookies })).json();
    expect(me).toMatchObject({ pseudo: 'Issoufi', settings: { theme: 'light' } });
    expect(me.settings).toEqual({ theme: 'light' });
  });

  it.each([
    ['breaks the rules', { status: 400, code: 'INVALID_PSEUDO', pseudo: 'A' }],
    ['another player has', { status: 409, code: 'PSEUDO_TAKEN', pseudo: 'Magnus' }],
  ])('keeps no setting sent with a pseudo that %s', async (_case, { status, code, pseudo }) => {
    await signUp({ pseudo: 'Magnus', email: 'magnus@exemple.fr' });
    const response = await patchMe({ cookies, body: { pseudo, settings: { theme: 'light' } } });

    await expectApiError({ response, status, code });
    expect(await readSettings(cookies)).toEqual({});
  });

  it('answers 401 without the session cookie', async () => {
    const response = await patchMe({ cookies: [], body: { settings: { theme: 'light' } } });

    await expectApiError({ response, status: 401, code: 'UNAUTHORIZED' });
  });
});

describe('another method of /api/me', () => {
  it.each(['POST', 'PUT', 'DELETE', 'HEAD'])(
    'answers %s with 405 and the methods it allows',
    async (method) => {
      const response = await callWorker({ route: '/api/me', method, cookies });

      expect(response.status).toBe(405);
      expect(response.headers.get('Allow')).toBe('GET, PATCH');
      // The 405 starts no Better Auth, whose pending start would hold the next request for ever.
      expect((await callWorker({ route: '/api/me', cookies })).status).toBe(200);
    }
  );
});

describe('another path of the API', () => {
  it.each(['/api/', '/api/game', '/api/games/', '/api/me/', '/api/authors'])(
    '%s answers a JSON 404',
    async (route) => {
      const response = await callWorker({ route });

      await expectApiError({ response, status: 404, code: 'NOT_FOUND' });
    }
  );
});

describe('the accounts without their settings', () => {
  it.each([
    ['DB'],
    ['BETTER_AUTH_SECRET'],
    ['RESEND_API_KEY'],
    ['EMAIL_FROM'],
    ['PASSWORD_HASHER'],
    ['GAME_REFEREE'],
  ])('answer 503 while %s is missing', async (binding) => {
    const request = new Request(`${ORIGIN}/api/me`, { headers: { Cookie: cookies.join('; ') } });
    const response = await serveApi({ request, env: { ...env, [binding]: undefined } });

    await expectApiError({ response, status: 503, code: 'ACCOUNTS_UNAVAILABLE' });
  });

  it('answer 503 when the database fails', async () => {
    const error = vi.spyOn(console, 'error').mockImplementation(() => {});
    const brokenDatabase = new Proxy(env.DB, {
      get: () => () => {
        throw new Error('D1 is down');
      },
    });
    const request = new Request(`${ORIGIN}/api/me`, {
      method: 'PATCH',
      headers: { Cookie: cookies.join('; '), 'Content-Type': 'application/json' },
      body: JSON.stringify({ pseudo: 'Adam' }),
    });
    const response = await serveApi({ request, env: { ...env, DB: brokenDatabase } });

    await expectApiError({ response, status: 503, code: 'ACCOUNTS_UNAVAILABLE' });
    expect(error).toHaveBeenCalledWith('PATCH /api/me failed.', expect.any(Error));
  });
});
