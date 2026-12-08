import { ROUTE_PATHS } from '../../../../routes/constants.js';

/** The label of the main navigation, as the « En-tête » artboard words it. */
export const MAIN_NAV_LABEL = 'Navigation principale';

/** The value of `aria-current` on the link of the screen shown. */
export const CURRENT_PAGE = 'page';

/** The value of `aria-current` on the link of the section of the screen shown, on another screen. */
export const CURRENT_SECTION = 'true';

/**
 * @typedef {object} NavItem
 * @property {string} label The text of the link.
 * @property {string} path Where the link leads.
 * @property {readonly string[]} sectionPaths The paths of the screens of its section, where the
 *   link shows as current, as the artboards of those screens draw it.
 */

/**
 * The entries of the main navigation. The mockup also draws « Salon », « Classement » and
 * « Profil », which need the server of phases 3 and 4: they wait for it, as the écart of #293
 * on the navigation says. « Jouer » is the current entry of the home screen and of the screens of
 * a game without a server, as on the « Main », « Ordinateur » and « Partie locale » artboards.
 *
 * @type {readonly NavItem[]}
 */
export const NAV_ITEMS = Object.freeze([
  Object.freeze({
    label: 'Jouer',
    path: ROUTE_PATHS.home,
    sectionPaths: Object.freeze([
      ROUTE_PATHS.home,
      ROUTE_PATHS.computerSettings,
      ROUTE_PATHS.localGame,
      ROUTE_PATHS.computerGame,
    ]),
  }),
]);
