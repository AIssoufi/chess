import { matchPath } from 'react-router';
import { GAME_SCREEN_PATHS } from '../../routes/constants.js';

/**
 * Tells whether an address of the app shows a game screen, the local game or the game against the
 * computer, as React Router matches it: with or without a slash at its end, in any case.
 *
 * @param {unknown} pathname The path of the address, such as `/partie/locale`.
 * @returns {boolean} `true` for the path of a game screen; `false` for any other path, and for a
 *   value that is not a string.
 * @example
 * isGameScreenPath('/partie/locale'); // true
 * isGameScreenPath('/parametres'); // false
 */
export function isGameScreenPath(pathname) {
  if (typeof pathname !== 'string') return false;
  return GAME_SCREEN_PATHS.some((gamePath) => matchPath(gamePath, pathname) !== null);
}
