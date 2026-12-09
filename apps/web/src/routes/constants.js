/**
 * The paths of the routes of phase 2, and of the privacy policy that phase 3 needs first (#406),
 * in French since players see them in the address bar (docs/architecture.md, Routes). Every route
 * and link of the app reads its path from here. The settings need no account in phase 2 (deviation
 * #335).
 */
export const ROUTE_PATHS = Object.freeze({
  home: '/',
  computerSettings: '/ordinateur',
  localGame: '/partie/locale',
  computerGame: '/partie/ordinateur',
  settings: '/parametres',
  privacy: '/confidentialite',
});

/**
 * The paths of the game screens, which a phone held sideways shows without the header
 * (deviation #391).
 */
export const GAME_SCREEN_PATHS = Object.freeze([ROUTE_PATHS.localGame, ROUTE_PATHS.computerGame]);

/** The path of the route that matches any path no other route matches. */
export const UNKNOWN_PATH = '*';

/**
 * The name of each screen, keyed as `ROUTE_PATHS` with the not-found screen and the « Hors ligne »
 * state in addition: the heading of the screen, and the start of the title of its document, with
 * four exceptions. The home screen is headed by the title of its hero (`HERO_TITLE` of
 * `Home/HomeHero/constants.js`), and its document has the title of the site alone. The not-found
 * screen is headed by the sentence of the « Erreur » artboard (`NOT_FOUND_TEXTS` of
 * `NotFound/constants.js`). Both screens of the computer are headed « Contre l’ordinateur », as
 * the "Ordinateur" and "Partie" artboards do (`COMPUTER_SETTINGS_TEXTS` of
 * `ComputerSettings/constants.js`, `COMPUTER_TEXTS` of `game/sources/computer/constants.js`). The
 * « Hors ligne » state is headed by the sentence of its artboard (`OFFLINE_TEXTS` of
 * `Offline/constants.js`), and its document takes the title of that artboard.
 */
export const SCREEN_NAMES = Object.freeze({
  home: 'Accueil',
  computerSettings: "Réglages contre l'ordinateur",
  localGame: 'Partie locale',
  computerGame: "Partie contre l'ordinateur",
  settings: 'Paramètres',
  privacy: 'Politique de confidentialité',
  notFound: 'Page introuvable',
  offline: 'Pas de connexion',
});
