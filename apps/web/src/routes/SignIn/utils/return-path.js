import { ROUTE_PATHS } from '../../constants.js';
import { RETURN_PATHS } from '../constants.js';

/**
 * Reads where a sign-in leads: back to the screen that sent the visitor to it, home otherwise. Only
 * the screens that need an account are allowed, whatever the state of the address holds.
 *
 * @param {unknown} state The state of the address, `{ returnPath }` from the screen that sent here.
 * @returns {string} One of `RETURN_PATHS`, or the path of the home.
 * @example
 * readReturnPath({ returnPath: '/profil/historique' }); // '/profil/historique'
 * readReturnPath(null); // '/'
 */
export function readReturnPath(state) {
  const returnPath = state?.returnPath;
  return RETURN_PATHS.includes(returnPath) ? returnPath : ROUTE_PATHS.home;
}
