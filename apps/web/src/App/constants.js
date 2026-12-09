/**
 * The options of the client of TanStack Query of the app, which keeps the data of the REST API
 * (docs/architecture.md, The web app). A request that failed is not sent again by itself: a
 * screen shows its error at once, and offers to try again where the mockup does.
 */
export const QUERY_CLIENT_OPTIONS = Object.freeze({
  defaultOptions: Object.freeze({
    queries: Object.freeze({ retry: false }),
    mutations: Object.freeze({ retry: false }),
  }),
});
