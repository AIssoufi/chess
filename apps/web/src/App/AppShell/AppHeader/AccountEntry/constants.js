import { SCREEN_NAMES } from '../../../../routes/constants.js';

/**
 * The texts of the account entry of the header, as the « En-tête » artboard, the mobile artboards
 * and the menu of "Compte modales" write them.
 */
export const ACCOUNT_ENTRY_TEXTS = Object.freeze({
  signIn: 'Se connecter',
  signInShort: 'Connexion',
  menu: 'Menu du compte',
  history: SCREEN_NAMES.history,
  settings: SCREEN_NAMES.settings,
  signOut: 'Se déconnecter',
  signingOut: 'Déconnexion…',
});

/** The value of `aria-current` on the link of the sign-in screen while it shows. */
export const CURRENT_PAGE = 'page';

/** What an avatar shows when the account has neither a pseudo nor an e-mail address. */
export const UNKNOWN_INITIAL = '?';

/** The stroke icons of the items of the menu, on a grid of 24, as "Compte modales" draws them. */
export const MENU_ICON_PATHS = Object.freeze({
  history: 'M3 3v18h18M7 14l4-4 3 3 5-6',
  settings:
    'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z',
  signOut: 'M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9',
});

/** The keys that move the focus along the items of the menu. */
export const MENU_KEYS = Object.freeze({
  previous: 'ArrowUp',
  next: 'ArrowDown',
  first: 'Home',
  last: 'End',
  close: 'Escape',
});
