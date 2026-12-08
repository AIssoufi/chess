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

/**
 * The name of each screen, keyed as `ROUTE_PATHS` with the not-found screen in addition: the
 * heading of the screen, and the start of the title of its document, except on the home screen,
 * whose heading is the title of its hero (`HERO_TITLE` of `Home/HomeHero/constants.js`) and whose
 * document has the title of the site alone.
 */
export const SCREEN_NAMES = Object.freeze({
  home: 'Accueil',
  computerSettings: "Réglages contre l'ordinateur",
  localGame: 'Partie locale',
  computerGame: "Partie contre l'ordinateur",
  notFound: 'Page introuvable',
});
