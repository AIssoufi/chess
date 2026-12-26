import { ROUTE_PATHS } from '../../../routes/constants.js';

/**
 * A page below another one, whose header on a phone shows an arrow and its name.
 *
 * @typedef {object} SubPage
 * @property {string} path The path of the page.
 * @property {string} title Its short name in the header, such as « Historique ».
 * @property {string} backPath The path that the arrow leads to.
 */

/**
 * The sub-pages of the app. The history leads back home until the profile exists (#500, deviation of
 * #496).
 *
 * @type {readonly SubPage[]}
 */
export const SUB_PAGES = Object.freeze([
  { path: ROUTE_PATHS.history, title: 'Historique', backPath: ROUTE_PATHS.home },
]);

/**
 * The side of the icons of the header, in pixels: the design system draws an icon at 20 px in a
 * 44 px target.
 */
export const ICON_SIZE_PX = 20;

/** The box of the 24 px grid that the stroke icons of the design system are drawn in. */
export const ICON_VIEW_BOX = '0 0 24 24';

/** The stroke of an icon of the design system, in units of `ICON_VIEW_BOX`. */
export const ICON_STROKE_WIDTH = 2;
