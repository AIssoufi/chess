/**
 * The options of the client of TanStack Query of the app, which keeps the data of the REST API
 * (docs/architecture/web-app.md). A request that failed is not sent again by itself: a
 * screen shows its error at once, and offers to try again where the mockup does. Only the account of
 * the player, which almost every screen shows without a word on an error, has its own rule
 * (`ACCOUNT_RETRY_DELAYS_MS`).
 */
export const QUERY_CLIENT_OPTIONS = Object.freeze({
  defaultOptions: Object.freeze({
    queries: Object.freeze({ retry: false }),
    mutations: Object.freeze({ retry: false }),
  }),
});
