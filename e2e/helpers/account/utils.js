import {
  ACCOUNT_API_PATHS,
  ACCOUNT_METHODS,
  SIGNED_IN_STORAGE_KEY,
} from '../../../apps/web/src/account/constants.js';
import {
  ACCOUNT_API_PATTERN,
  NOT_IMPLEMENTED_STATUS,
  OK_STATUS,
  SAMPLE_ACCOUNT,
  SESSION_PATHS,
  STATUS_ONLY_PATHS,
} from './constants.js';

/**
 * Reads the JSON body of a request.
 *
 * @param {import('@playwright/test').Request} request The request.
 * @returns {unknown} Its body, `null` without one or when it is not JSON.
 */
function readJsonBody(request) {
  try {
    return request.postDataJSON();
  } catch {
    return null;
  }
}

/**
 * Changes the settings that an account keeps, as `PATCH /api/me` does: the changes replace the
 * kept values, and the first settings of a device fill only what the account does not keep.
 *
 * @param {object} params
 * @param {typeof SAMPLE_ACCOUNT} params.account The account.
 * @param {{ settings?: object, initialSettings?: object } | null} params.body The body of the
 *   request.
 * @returns {typeof SAMPLE_ACCOUNT} The account with its new settings.
 */
function changeSettings({ account, body }) {
  const settings = { ...body?.initialSettings, ...account.settings, ...body?.settings };
  return { ...account, settings };
}

/**
 * Answers the requests of the API of the accounts in place of the Worker, as Better Auth and
 * `/api/me` answer a success: the sign-up and the sign-in start a session, the sign-out ends it,
 * the account of the sign-up waits for the confirmation of its address, and the account keeps the
 * settings that the page gives it. The page keeps no
 * cookie: the session lives in the returned state. A path that the API does not know answers
 * `NOT_IMPLEMENTED_STATUS`, which fails the test through its console error.
 *
 * @param {object} params
 * @param {import('@playwright/test').Page} params.page The page.
 * @param {Partial<typeof SAMPLE_ACCOUNT>} [params.account] What the account changes from
 *   `SAMPLE_ACCOUNT`.
 * @param {boolean} [params.isSignedIn] Whether the session has started, `false` by default; the
 *   page also keeps the hint of a session then, as after a sign-in.
 * @returns {Promise<{ isSignedIn: boolean, account: object, requests: { path: string,
 *   body: unknown }[] }>} The state of the API, which the answers change, and every request it
 *   received, in order.
 */
export async function answerAccountApi({ page, account = {}, isSignedIn = false }) {
  const state = { isSignedIn, account: { ...SAMPLE_ACCOUNT, ...account }, requests: [] };
  if (isSignedIn) {
    await page.addInitScript((key) => localStorage.setItem(key, 'true'), SIGNED_IN_STORAGE_KEY);
  }

  await page.route(ACCOUNT_API_PATTERN, (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    const body = readJsonBody(request);
    state.requests.push({ path, body });

    if (path === ACCOUNT_API_PATHS.signUp) {
      state.account = { ...state.account, email: body.email, pseudo: body.pseudo };
      state.account.emailVerified = false;
    }
    if (SESSION_PATHS.start.has(path)) state.isSignedIn = true;
    if (SESSION_PATHS.end.has(path)) state.isSignedIn = false;

    const isMeOfSession = path === ACCOUNT_API_PATHS.me && state.isSignedIn;
    const isChange = isMeOfSession && request.method() === ACCOUNT_METHODS.change;
    if (isChange) state.account = changeSettings({ account: state.account, body });
    if (isMeOfSession) return route.fulfill({ status: OK_STATUS, json: state.account });
    if (SESSION_PATHS.start.has(path)) {
      return route.fulfill({ status: OK_STATUS, json: { user: state.account } });
    }
    if (SESSION_PATHS.end.has(path)) {
      return route.fulfill({ status: OK_STATUS, json: { success: true } });
    }
    if (STATUS_ONLY_PATHS.has(path)) {
      return route.fulfill({ status: OK_STATUS, json: { status: true } });
    }
    return route.fulfill({ status: NOT_IMPLEMENTED_STATUS, json: {} });
  });
  return state;
}

/**
 * Finds the body of the last request of the API to a path.
 *
 * @param {object} params
 * @param {{ requests: { path: string, body: unknown }[] }} params.state The state of
 *   `answerAccountApi`.
 * @param {string} params.path One of `ACCOUNT_API_PATHS`.
 * @returns {unknown} Its body, `undefined` when the page sent no such request.
 */
export function readLastBody({ state, path }) {
  return state.requests.findLast((request) => request.path === path)?.body;
}
