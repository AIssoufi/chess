import { QueryClientProvider } from '@tanstack/react-query';
import { act } from '@testing-library/react';
import { createElement, useState } from 'react';
import { MemoryRouter } from 'react-router';
import { expect, vi } from 'vitest';
import { createQueryClient } from '../App/utils.js';
import { ACCOUNT_API_PATHS, ACCOUNT_METHODS, JSON_MEDIA_TYPE } from './constants.js';
import { signedInStore } from './store.js';

/**
 * @typedef {object} TestResponse
 * @property {number} [status] The HTTP status, 200 by default.
 * @property {unknown} [body] The JSON body, an empty object by default; `undefined` sends no body.
 * @property {Record<string, string>} [headers] The headers besides the JSON content type.
 */

/**
 * Builds a response of the API as the Worker sends it: JSON, with a status and headers.
 *
 * @param {TestResponse} [response]
 * @returns {Response} The response.
 */
export function jsonResponse({ status = 200, body = {}, headers = {} } = {}) {
  const text = body === undefined ? null : JSON.stringify(body);
  return new Response(text, { status, headers: { 'Content-Type': JSON_MEDIA_TYPE, ...headers } });
}

/**
 * Makes `fetch` answer as the API of the accounts: each path of `routes` gives its response, or a
 * function that builds it from the request; any other path answers 404. The tests undo it with
 * `vi.unstubAllGlobals()`.
 *
 * @param {Record<string, TestResponse | ((init: RequestInit) => TestResponse | Promise<TestResponse>)>} [routes]
 *   The response of each path, such as `{ '/api/me': { status: 401 } }`.
 * @returns {import('vitest').Mock} The stub of `fetch`, to read the requests it received.
 */
export function stubAccountApi(routes = {}) {
  const fetchStub = vi.fn(async (path, init) => {
    const route = Object.hasOwn(routes, path) ? routes[path] : { status: 404 };
    const response = typeof route === 'function' ? await route(init) : route;
    return jsonResponse(response);
  });
  vi.stubGlobal('fetch', fetchStub);
  return fetchStub;
}

/**
 * @typedef {object} HeldApi
 * @property {import('vitest').Mock} fetchStub The stub of `fetch`.
 * @property {(response?: TestResponse) => Promise<void>} answer Answers the oldest request that
 *   waits, once it is there, and lets the page show the answer.
 */

/**
 * Makes `fetch` hold each request to a path until the test answers it, to look at the page while
 * the server has not answered yet. Any other path answers 404.
 *
 * @param {string} path The path, such as `/api/auth/sign-in/email`.
 * @returns {HeldApi} The API, which the test makes answer.
 */
export function stubHeldAccountApi(path) {
  const heldRequests = [];
  const hold = () => new Promise((resolve) => heldRequests.push(resolve));
  const fetchStub = stubAccountApi({ [path]: hold });
  const answer = async (response = {}) => {
    await vi.waitFor(() => expect(heldRequests).not.toHaveLength(0));
    await act(async () => heldRequests.shift()(response));
  };
  return { fetchStub, answer };
}

/**
 * @typedef {object} SettingsApi
 * @property {import('vitest').Mock} fetchStub The stub of `fetch`.
 * @property {import('./api.js').Account} account The account that the API keeps, which a test may
 *   change as another device would.
 * @property {TestResponse | Error | null} failure What the API answers in place of the account and
 *   to a sign-out, or the error that `fetch` throws without network; `null` while it works.
 * @property {() => unknown[]} readChanges The bodies of the changes that it received, in order.
 * @property {() => number} countReadings How many times it was asked for the account.
 */

/**
 * Makes `fetch` answer as an API that keeps the settings of one account, as the Worker does: a
 * change replaces the settings that it names, and the settings of the device fill the missing ones.
 *
 * @param {import('./api.js').Account} account The account, copied.
 * @returns {SettingsApi} The API, whose fields the test reads and changes.
 */
export function stubSettingsApi(account) {
  /** Gives the answer of a failure, `null` while the API works. */
  const fail = () => {
    if (api.failure instanceof Error) throw api.failure;
    return api.failure;
  };
  const answer = (init) => {
    const failure = fail();
    if (failure !== null) return failure;
    if (init.method === ACCOUNT_METHODS.change) {
      const { settings, initialSettings } = JSON.parse(init.body);
      const kept = { ...initialSettings, ...api.account.settings, ...settings };
      api.account = { ...api.account, settings: kept };
    }
    return { body: api.account };
  };
  const answerSignOut = () => fail() ?? { body: { success: true } };
  const fetchStub = stubAccountApi({
    [ACCOUNT_API_PATHS.me]: answer,
    [ACCOUNT_API_PATHS.signOut]: answerSignOut,
  });
  /** @param {string} method One of `ACCOUNT_METHODS`. */
  const findRequests = (method) =>
    fetchStub.mock.calls.map(([, init]) => init).filter((init) => init.method === method);
  const readChanges = () =>
    findRequests(ACCOUNT_METHODS.change).map((init) => JSON.parse(init.body));
  const countReadings = () => findRequests(ACCOUNT_METHODS.read).length;
  const api = { fetchStub, account: { ...account }, failure: null, readChanges, countReadings };
  return api;
}

/**
 * @typedef {object} ReadRequestBodyParams
 * @property {import('vitest').Mock} fetchStub The stub of `stubAccountApi`.
 * @property {string} path The path of the request.
 */

/**
 * Reads the JSON body of a request that a stub of `fetch` received.
 *
 * @param {ReadRequestBodyParams} params
 * @returns {unknown} The body of the last request to that path, `undefined` without one.
 */
export function readRequestBody({ fetchStub, path }) {
  const call = fetchStub.mock.calls.findLast(([calledPath]) => calledPath === path);
  return call?.[1]?.body === undefined ? undefined : JSON.parse(call[1].body);
}

/**
 * Starts the session of the app, as after a sign-in, so that it asks the API who is signed in.
 */
export function markSignedIn() {
  signedInStore.set(true);
}

/** Ends the session of the app and forgets the hint in the storage, between two tests. */
export function resetAccountState() {
  signedInStore.set(false);
  localStorage.clear();
}

/**
 * The providers that the screens of the accounts need: a client of TanStack Query of its own,
 * which keeps nothing from one test to the next, and a router at `initialEntries`. Written
 * without JSX, so that this file of helpers stays a `.js` one.
 *
 * @param {object} props
 * @param {string[]} [props.initialEntries] The addresses of the history of the router; `/` by
 *   default; `null` leaves the router out, for a test that brings its own.
 * @param {import('react').ReactNode} [props.children] What to render.
 */
export function AccountTestProviders({ initialEntries = ['/'], children = null }) {
  const [queryClient] = useState(createQueryClient);
  const content =
    initialEntries === null ? children : createElement(MemoryRouter, { initialEntries }, children);
  return createElement(QueryClientProvider, { client: queryClient }, content);
}

/**
 * Builds the `wrapper` of `render` for a component of the accounts, at an address.
 *
 * @param {string[] | null} [initialEntries] The addresses of the router, `/` by default; `null`
 *   for a test that brings its own router.
 * @returns {(props: { children?: import('react').ReactNode }) => import('react').ReactNode} The
 *   wrapper.
 */
export function createAccountWrapper(initialEntries = ['/']) {
  return function AccountWrapper({ children }) {
    return createElement(AccountTestProviders, { initialEntries }, children);
  };
}
