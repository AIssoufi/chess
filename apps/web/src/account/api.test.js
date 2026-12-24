import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  changeAccountSettings,
  fetchAccount,
  requestPasswordReset,
  resetPassword,
  sendVerificationEmail,
  signIn,
  signOut,
  signUp,
} from './api.js';
import { AccountRequestError } from './errors.js';
import { readRequestBody, stubAccountApi } from './test-utils.js';

/** An account as `GET /api/me` gives it. */
const ACCOUNT = Object.freeze({
  id: 'user-1',
  email: 'adam@exemple.fr',
  emailVerified: false,
  pseudo: 'Issoufi',
  createdAt: '2026-12-09T10:00:00.000Z',
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('fetchAccount', () => {
  it('reads the account of the session with the cookie of the site', async () => {
    const fetchStub = stubAccountApi({ '/api/me': { body: ACCOUNT } });

    expect(await fetchAccount()).toEqual(ACCOUNT);
    expect(fetchStub).toHaveBeenCalledWith('/api/me', {
      method: 'GET',
      credentials: 'same-origin',
    });
  });

  it('gives null without a session', async () => {
    stubAccountApi({ '/api/me': { status: 401, body: { code: 'UNAUTHORIZED' } } });

    expect(await fetchAccount()).toBeNull();
  });

  it('fails with the code of any other answer', async () => {
    stubAccountApi({ '/api/me': { status: 503, body: { code: 'ACCOUNTS_UNAVAILABLE' } } });

    await expect(fetchAccount()).rejects.toMatchObject({
      code: 'ACCOUNTS_UNAVAILABLE',
      status: 503,
    });
  });

  it('fails with a network error when no answer comes', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    const error = await fetchAccount().catch((reason) => reason);

    expect(error).toBeInstanceOf(AccountRequestError);
    expect([error.code, error.status]).toEqual(['NETWORK_ERROR', null]);
  });
});

describe('the requests of the forms', () => {
  it('signs in with the address and the password, as JSON', async () => {
    const fetchStub = stubAccountApi({ '/api/auth/sign-in/email': { body: { token: 'x' } } });

    expect(await signIn({ email: 'adam@exemple.fr', password: 'echecs2026' })).toEqual({
      token: 'x',
    });
    const [, init] = fetchStub.mock.calls[0];
    expect(init).toMatchObject({
      method: 'POST',
      credentials: 'same-origin',
      headers: { 'Content-Type': 'application/json' },
    });
    expect(readRequestBody({ fetchStub, path: '/api/auth/sign-in/email' })).toEqual({
      email: 'adam@exemple.fr',
      password: 'echecs2026',
    });
  });

  it('signs up with the pseudo, and the home as the end of the confirmation link', async () => {
    const fetchStub = stubAccountApi({ '/api/auth/sign-up/email': { body: {} } });

    await signUp({ pseudo: 'Issoufi', email: 'adam@exemple.fr', password: 'echecs2026' });

    expect(readRequestBody({ fetchStub, path: '/api/auth/sign-up/email' })).toEqual({
      pseudo: 'Issoufi',
      email: 'adam@exemple.fr',
      password: 'echecs2026',
      callbackURL: '/?adresse=confirmee',
    });
  });

  it('signs out with an empty body', async () => {
    const fetchStub = stubAccountApi({ '/api/auth/sign-out': { body: { success: true } } });

    await signOut();

    expect(readRequestBody({ fetchStub, path: '/api/auth/sign-out' })).toEqual({});
  });

  it('asks for a reset link that leads to the sign-in screen', async () => {
    const fetchStub = stubAccountApi({ '/api/auth/request-password-reset': { body: {} } });

    await requestPasswordReset({ email: 'adam@exemple.fr' });

    expect(readRequestBody({ fetchStub, path: '/api/auth/request-password-reset' })).toEqual({
      email: 'adam@exemple.fr',
      redirectTo: '/connexion',
    });
  });

  it('saves a new password with the token of the link', async () => {
    const fetchStub = stubAccountApi({ '/api/auth/reset-password': { body: { status: true } } });

    await resetPassword({ token: 'abc', newPassword: 'nouveau2026' });

    expect(readRequestBody({ fetchStub, path: '/api/auth/reset-password' })).toEqual({
      token: 'abc',
      newPassword: 'nouveau2026',
    });
  });

  it('sends the confirmation e-mail again, with the home as its end', async () => {
    const fetchStub = stubAccountApi({ '/api/auth/send-verification-email': { body: {} } });

    await sendVerificationEmail({ email: 'adam@exemple.fr' });

    expect(readRequestBody({ fetchStub, path: '/api/auth/send-verification-email' })).toEqual({
      email: 'adam@exemple.fr',
      callbackURL: '/?adresse=confirmee',
    });
  });

  it('fails with the code and the wait of the rate limit', async () => {
    stubAccountApi({
      '/api/auth/sign-in/email': {
        status: 429,
        body: { message: 'Too many requests.' },
        headers: { 'X-Retry-After': '840' },
      },
    });

    await expect(signIn({ email: 'a@b.fr', password: 'x' })).rejects.toMatchObject({
      code: 'TOO_MANY_REQUESTS',
      status: 429,
      retryAfterS: 840,
    });
  });

  it('fails with a server error for an answer without a JSON body', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('<html>', { status: 502 })));

    await expect(signOut()).rejects.toMatchObject({ code: 'SERVER_ERROR', status: 502 });
  });

  it('gives null for a success without a body', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response(null, { status: 200 })));

    expect(await signOut()).toBeNull();
  });
});

describe('changeAccountSettings', () => {
  it('sends the changes and the settings of the device, and gives the account', async () => {
    const account = { ...ACCOUNT, settings: { theme: 'light', autoQueen: true } };
    const fetchStub = stubAccountApi({ '/api/me': { body: account } });

    const answer = await changeAccountSettings({
      accountId: 'a1',
      settings: { theme: 'light' },
      initialSettings: { autoQueen: true },
    });

    expect(answer).toEqual(account);
    expect(fetchStub.mock.calls[0][1]).toMatchObject({
      method: 'PATCH',
      credentials: 'same-origin',
    });
    expect(readRequestBody({ fetchStub, path: '/api/me' })).toEqual({
      accountId: 'a1',
      settings: { theme: 'light' },
      initialSettings: { autoQueen: true },
    });
  });

  it('sends no setting without parameters, and names no account', async () => {
    const fetchStub = stubAccountApi({ '/api/me': { body: ACCOUNT } });

    await changeAccountSettings();

    expect(readRequestBody({ fetchStub, path: '/api/me' })).toEqual({
      settings: {},
      initialSettings: {},
    });
  });

  it('gives the error of a session that ended, unlike the reading of the account', async () => {
    stubAccountApi({ '/api/me': { status: 401, body: { code: 'UNAUTHORIZED' } } });

    await expect(changeAccountSettings({ settings: { theme: 'light' } })).rejects.toMatchObject({
      code: 'UNAUTHORIZED',
      status: 401,
    });
  });
});
