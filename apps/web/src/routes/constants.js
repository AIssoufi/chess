/**
 * The paths of the routes of phase 2, and of those of the accounts of phase 3: the privacy policy
 * (#406), the sign-in and sign-up screen (#439) and the history of the games (#496), in French
 * since players see them in the address bar (docs/architecture/web-app.md, « Routes »). Every route and link of the app reads its
 * path from here, and so does the Worker. The settings need no account (deviation #335).
 */
export const ROUTE_PATHS = Object.freeze({
  home: '/',
  computerSettings: '/ordinateur',
  localGame: '/partie/locale',
  computerGame: '/partie/ordinateur',
  settings: '/parametres',
  privacy: '/confidentialite',
  signIn: '/connexion',
  history: '/profil/historique',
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
 * five exceptions. The home screen is headed by the title of its hero (`HERO_TITLE` of
 * `Home/HomeHero/constants.js`), and its document has the title of the site alone. The not-found
 * screen is headed by the sentence of the « Erreur » artboard (`NOT_FOUND_TEXTS` of
 * `NotFound/constants.js`). Both screens of the computer are headed « Contre l’ordinateur », as
 * the "Ordinateur" and "Partie" artboards do (`COMPUTER_SETTINGS_TEXTS` of
 * `ComputerSettings/constants.js`, `COMPUTER_TEXTS` of `game/sources/computer/constants.js`). The
 * « Hors ligne » state is headed by the sentence of its artboard (`OFFLINE_TEXTS` of
 * `Offline/constants.js`), and its document takes the title of that artboard.
 * The sign-in screen is headed by the sentence of the "Connexion" artboard (`SIGN_IN_TEXTS` of
 * `SignIn/constants.js`).
 */
export const SCREEN_NAMES = Object.freeze({
  home: 'Accueil',
  computerSettings: "Réglages contre l'ordinateur",
  localGame: 'Partie locale',
  computerGame: "Partie contre l'ordinateur",
  settings: 'Paramètres',
  privacy: 'Politique de confidentialité',
  signIn: 'Connexion et inscription',
  history: 'Historique des parties',
  notFound: 'Page introuvable',
  offline: 'Pas de connexion',
});

/**
 * The parameter of the address of the sign-in screen that names its tab, and the value of each
 * tab, so that « Créer un compte » of the home opens the sign-up and a reload keeps the tab shown.
 */
export const SIGN_IN_TAB_PARAM = 'onglet';

/** The tabs of the sign-in screen, as the values of `SIGN_IN_TAB_PARAM`. */
export const SIGN_IN_TABS = Object.freeze({ signIn: 'connexion', signUp: 'inscription' });

/** The address of the sign-in screen on its sign-up tab, where « Créer un compte » leads. */
export const SIGN_UP_PATH = `${ROUTE_PATHS.signIn}?${SIGN_IN_TAB_PARAM}=${SIGN_IN_TABS.signUp}`;
