import { fillText, getLabel } from '../../../game/labels/utils.js';
import { GAME_MODES } from '../../../history/constants.js';
import {
  DETAIL_SEPARATOR,
  DRAW_RESULT,
  ENDING_LABELS,
  HISTORY_TEXTS,
  LEVEL_TEXT,
  MODE_LABELS,
  OPPONENT_LABELS,
  RESULT_LABELS,
  RESULTS,
} from '../constants.js';
import { formatDay } from './dates.js';

/** @typedef {import('../../../history/api.js').HistoryGame} HistoryGame */

/**
 * Tells the result of a game as its player sees it.
 *
 * @param {HistoryGame} game The game.
 * @returns {string} One of `RESULTS`: a win or a loss against the computer, the side that won on one
 *   screen, or a draw.
 * @example
 * getResult({ mode: 'computer', result: 'black', playerColor: 'white' }); // 'loss'
 */
export function getResult({ mode, result, playerColor }) {
  if (result === DRAW_RESULT) return RESULTS.draw;
  if (mode === GAME_MODES.computer) return result === playerColor ? RESULTS.win : RESULTS.loss;
  return result === 'white' ? RESULTS.whiteWins : RESULTS.blackWins;
}

/**
 * Tells whether a result names the side that won, on one screen, rather than how the player did.
 *
 * @param {string} result One of `RESULTS`.
 * @returns {boolean} `true` for « Blancs gagnent » and « Noirs gagnent ».
 */
export function isSideResult(result) {
  return result === RESULTS.whiteWins || result === RESULTS.blackWins;
}

/**
 * Names the opponent of a game.
 *
 * @param {HistoryGame} game The game.
 * @returns {string} « Joueur local », or « Ordinateur niv. 4 » with its level when the game has one.
 */
export function getOpponentName({ mode, level }) {
  const name = getLabel({ labels: OPPONENT_LABELS, key: mode }) ?? '';
  const hasLevel = Number.isInteger(level);
  return hasLevel ? `${name} ${fillText({ text: LEVEL_TEXT, values: { level } })}` : name;
}

/**
 * What a row of the history shows of a game, in French.
 *
 * @typedef {object} GameRow
 * @property {string} id The id of the game.
 * @property {string} result One of `RESULTS`, for its color.
 * @property {string} resultLabel Its name, such as « Victoire ».
 * @property {string} opponent Who the game was played against.
 * @property {string} mode The name of its mode.
 * @property {string} ending How it ended, such as « Mat »; empty for an ending that the page does
 *   not know, as when the API is more recent than the page.
 * @property {string} endedAt When it ended, in ISO 8601.
 * @property {string} day The day it ended, such as « Hier ».
 */

/**
 * Words a game for a row of the history.
 *
 * @param {object} params
 * @param {HistoryGame} params.game The game.
 * @param {number} params.now The present moment, in milliseconds since 1970.
 * @returns {GameRow} What the row shows.
 */
export function describeGame({ game, now }) {
  const result = getResult(game);
  return {
    id: game.id,
    result,
    resultLabel: RESULT_LABELS[result],
    opponent: getOpponentName(game),
    mode: getLabel({ labels: MODE_LABELS, key: game.mode }) ?? '',
    ending: getLabel({ labels: ENDING_LABELS, key: game.endReason }) ?? '',
    endedAt: game.endedAt,
    day: formatDay({ endedAt: game.endedAt, now }),
  };
}

/**
 * Words the second line of a game on a phone. The side that won on one screen reads there, since the
 * square of the row shows its king only.
 *
 * @param {GameRow} row What the row shows.
 * @returns {string} Such as « Ordinateur · Mat » or « Local · Blancs gagnent · Mat ».
 */
export function getRowDetail({ mode, ending, result, resultLabel }) {
  const parts = [mode, isSideResult(result) ? resultLabel : '', ending];
  return parts.filter((part) => part !== '').join(DETAIL_SEPARATOR);
}

/**
 * Counts the games of the account in words.
 *
 * @param {number} total How many games the account holds.
 * @returns {string} « 1 partie » or « 11 parties ».
 */
export function formatGameCount(total) {
  if (total === 1) return HISTORY_TEXTS.oneGame;
  return fillText({ text: HISTORY_TEXTS.manyGames, values: { count: total } });
}
