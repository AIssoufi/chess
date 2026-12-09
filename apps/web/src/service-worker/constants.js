/**
 * The file of the service worker that `vite-plugin-pwa` writes at the root of the build, beside
 * `index.html` (the Vite config of the app).
 */
export const SERVICE_WORKER_FILE = 'sw.js';

/** The address of the service worker, at the root of the site. */
export const SERVICE_WORKER_URL = `/${SERVICE_WORKER_FILE}`;

/**
 * The pages that the service worker controls: the whole site, which the app is since #389.
 */
export const SERVICE_WORKER_SCOPE = '/';

/** The `readyState` of a document whose `load` event has fired. */
export const LOADED_DOCUMENT_STATE = 'complete';

/**
 * The navigations that the service worker leaves to the network, rather than answering them with
 * the page of the app: those of the API, under `/api/`, such as the links of the e-mails of the
 * accounts, `/api/auth/verify-email` and `/api/auth/reset-password`, which the Worker answers with
 * a redirect (deviation #459). Workbox tests it against the path and the query of the address.
 */
export const NETWORK_ONLY_NAVIGATIONS = Object.freeze([/^\/api\//]);
