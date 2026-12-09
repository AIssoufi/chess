import { LOADED_DOCUMENT_STATE, SERVICE_WORKER_SCOPE, SERVICE_WORKER_URL } from './constants.js';

/**
 * @typedef {object} RegisterServiceWorkerParams
 * @property {Pick<ServiceWorkerContainer, 'register'> | null} [container] Where to register it:
 *   `navigator.serviceWorker`, which a browser leaves out where it runs no service worker, such
 *   as a page served over plain HTTP from another host than the machine itself.
 */

/**
 * Registers the service worker of the build, which keeps the app for offline play. Offline play is
 * a bonus, never a condition: a browser without service workers, or a registration that fails,
 * leaves the app as it is, online only, with no error.
 *
 * @param {RegisterServiceWorkerParams} [params]
 * @returns {Promise<ServiceWorkerRegistration | null>} The registration, or `null` when the
 *   browser has no service worker or refused it.
 */
export async function registerServiceWorker({
  container = globalThis.navigator?.serviceWorker ?? null,
} = {}) {
  const canRegister = typeof container?.register === 'function';
  if (!canRegister) return null;

  try {
    return await container.register(SERVICE_WORKER_URL, { scope: SERVICE_WORKER_SCOPE });
  } catch {
    return null;
  }
}

/**
 * @typedef {object} StartServiceWorkerParams
 * @property {boolean} [isProduction] Whether the page comes from a build, which holds the service
 *   worker; the dev server has none. Defaults to the mode of Vite.
 * @property {Pick<Window, 'addEventListener'> & { document: Pick<Document, 'readyState'> }}
 *   [target] The window of the page.
 * @property {() => unknown} [register] What registers the worker, `registerServiceWorker` by
 *   default.
 */

/**
 * Registers the service worker of a build once the page has loaded, so that the files it
 * precaches, the engine among them, never slow down the first screen. Does nothing in the dev
 * server, which serves no service worker.
 *
 * @param {StartServiceWorkerParams} [params]
 * @returns {boolean} Whether the registration was started or planned for the `load` event.
 */
export function startServiceWorker({
  isProduction = import.meta.env.PROD,
  target = globalThis.window,
  register = registerServiceWorker,
} = {}) {
  const hasWindow = typeof target?.addEventListener === 'function';
  const canStart = isProduction === true && hasWindow;
  if (!canStart) return false;

  const isLoaded = target.document?.readyState === LOADED_DOCUMENT_STATE;
  if (isLoaded) {
    register();
    return true;
  }
  target.addEventListener('load', () => register(), { once: true });
  return true;
}
