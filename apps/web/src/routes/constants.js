/**
 * The paths of the routes of phase 2, in French since players see them in the address bar
 * (docs/architecture.md, Routes). Every route and link of the app reads its path from here.
 */
export const ROUTE_PATHS = Object.freeze({
  home: '/',
  computerSettings: '/ordinateur',
  localGame: '/partie/locale',
  computerGame: '/partie/ordinateur',
});

/** The path of the route that matches any path no other route matches. */
export const UNKNOWN_PATH = '*';
