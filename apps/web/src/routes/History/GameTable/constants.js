import { RESULTS } from '../constants.js';

/**
 * The class of the badge of each result: sage for a win of the player, coral for a loss, and neutral
 * for a draw and for the side that won on one screen, which is neither (deviation of #496).
 */
export const BADGE_CLASSES = Object.freeze({
  [RESULTS.win]: 'ec-badge--win',
  [RESULTS.loss]: 'ec-badge--loss',
  [RESULTS.draw]: 'ec-badge--draw',
  [RESULTS.whiteWins]: 'ec-badge--draw',
  [RESULTS.blackWins]: 'ec-badge--draw',
});
