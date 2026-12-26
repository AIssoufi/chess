import { RESULTS } from '../../constants.js';

/** The letter of each result of the player in the square of a row, after « Mobile historique ». */
export const RESULT_LETTERS = Object.freeze({
  [RESULTS.win]: 'V',
  [RESULTS.loss]: 'D',
  [RESULTS.draw]: 'N',
});

/** The color of the side that won on one screen, whose king the square shows (deviation of #496). */
export const WINNER_COLORS = Object.freeze({
  [RESULTS.whiteWins]: 'white',
  [RESULTS.blackWins]: 'black',
});
