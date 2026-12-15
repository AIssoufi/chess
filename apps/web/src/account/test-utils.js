import { QueryClientProvider } from '@tanstack/react-query';
import { createElement, useState } from 'react';
import { MemoryRouter } from 'react-router';
import { vi } from 'vitest';
import { createQueryClient } from '../App/utils.js';
import { JSON_MEDIA_TYPE } from './constants.js';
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
 * @param {Record<string, TestResponse | ((init: RequestInit) => TestResponse | Promise<never>)>} [routes]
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
