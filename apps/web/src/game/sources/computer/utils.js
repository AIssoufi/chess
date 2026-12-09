import { getOpponent } from '@chess/rules';
import { GAME_OUTCOMES } from '../../constants.js';
import {
  countTurns,
  formatResignationMove,
  getDrawEnding,
  hasWinner,
} from '../../endings/utils.js';
import { fillText } from '../../labels/utils.js';
import { formatLevel } from '../../levels/utils.js';
import {
  COMPUTER_TEXTS,
  MS_PER_SECOND,
  REPLY_TIME_FORMAT,
  UNDONE_MOVE_COUNTS,
} from './constants.js';

/**
 * Writes the time the computer took to answer, in seconds.
 *
 * @param {number} replyTimeMs The time, in milliseconds.
 * @returns {string} The seconds with one decimal, such as `0,6`.
 * @example
 * formatReplyTime(640); // '0,6'
 */
export function formatReplyTime(replyTimeMs) {
  return REPLY_TIME_FORMAT.format(replyTimeMs / MS_PER_SECOND);
}

/**
 * Names the two players of a game against the computer: `Vous`, and `Ordinateur` with its level.
 *
 * @param {object} params
 * @param {'white' | 'black'} params.playerColor The side of the player.
 * @param {number} params.level The level of the computer.
 * @returns {Record<'white' | 'black', import('../../types.js').PlayerInfo>} The player of each
 *   color.
 * @example
 * getComputerPlayers({ playerColor: 'black', level: 4 });
 * // { black: { name: 'Vous' }, white: { name: 'Ordinateur', detail: 'niveau 4' } }
 */
export function getComputerPlayers({ playerColor, level }) {
  return {
    [playerColor]: { name: COMPUTER_TEXTS.player },
    [getOpponent(playerColor)]: { name: COMPUTER_TEXTS.computer, detail: formatLevel(level) },
  };
}

/**
 * Writes how the player lost a game against the computer, for its end of game card: the
 * checkmate of the computer and its count of moves, or the move the player gave up on.
 *
 * @param {import('../../types.js').GameView} view The game, won by the computer.
 * @returns {string} The subtitle of the card.
 */
function describeLoss(view) {
  if (view.outcome.outcome === GAME_OUTCOMES.resignation) {
    const move = formatResignationMove(view.moves);
    return fillText({ text: COMPUTER_TEXTS.resignation, values: { move } });
  }
  const count = String(countTurns(view.moves));
  return fillText({ text: COMPUTER_TEXTS.lossDetail, values: { count } });
}

/**
 * Writes the result of a finished game against the computer for its end of game card: the victory
 * of the player, the defeat, by a checkmate or by the resignation of the player, or the draw and
 * its reason.
 *
 * @param {object} params
 * @param {import('../../types.js').GameView} params.view The game.
 * @param {'white' | 'black'} params.playerColor The side of the player.
 * @param {number} params.level The level of the computer.
 * @returns {import('../../types.js').GameEnding | null} The result, or `null` while the game goes
 *   on.
 * @example
 * // After the fool's mate, the player with black:
 * getComputerEnding({ view, playerColor: 'black', level: 4 });
 * // { title: 'Victoire !', subtitle: 'Vous battez le niveau 4 en 2 coups.', isWin: true }
 */
export function getComputerEnding({ view, playerColor, level }) {
  if (!view.isOver) return null;
  if (!hasWinner(view)) return getDrawEnding(view);
  const isPlayerWin = view.outcome.winner === playerColor;
  if (!isPlayerWin) {
    return { title: COMPUTER_TEXTS.loss, subtitle: describeLoss(view), isWin: false };
  }
  const count = String(countTurns(view.moves));
  return {
    title: COMPUTER_TEXTS.win,
    subtitle: fillText({ text: COMPUTER_TEXTS.winDetail, values: { level: String(level), count } }),
    isWin: true,
  };
}

/**
 * @typedef {object} ComputerStatusParams
 * @property {import('../../types.js').GameView} view The game.
 * @property {import('../../types.js').GameEnding | null} ending Its result, if it is over.
 * @property {'white' | 'black'} playerColor The side of the player.
 * @property {number | null} replyTimeMs How long the computer took over its last move, `null`
 *   before its first one.
 * @property {boolean} hasFailed Whether the engine failed, and the computer cannot play.
 */

/**
 * Writes what the side panel of a game against the computer says: its result once it is over;
 * that the computer cannot play when its engine failed; that it thinks, with a spinner, on its
 * turn; else that the player is to play, and whether their king is in check or else how long the
 * computer took over its last move.
 *
 * @param {ComputerStatusParams} params
 * @returns {import('../../types.js').GameStatus} The status.
 * @example
 * getComputerStatus({ view, ending: null, playerColor: 'white', replyTimeMs: 640, hasFailed: false });
 * // { title: 'À vous de jouer', detail: 'l’ordinateur a répondu en 0,6 s', isPending: false }
 */
export function getComputerStatus({ view, ending, playerColor, replyTimeMs, hasFailed }) {
  if (ending) return { title: ending.title, detail: null, isPending: false };
  if (hasFailed) {
    return { title: COMPUTER_TEXTS.failed, detail: COMPUTER_TEXTS.failedDetail, isPending: false };
  }
  const isPlayerTurn = view.turn === playerColor;
  if (!isPlayerTurn) return { title: COMPUTER_TEXTS.thinking, detail: null, isPending: true };
  const status = { title: COMPUTER_TEXTS.playerTurn, detail: null, isPending: false };
  if (view.outcome.isCheck) return { ...status, detail: COMPUTER_TEXTS.check };
  if (replyTimeMs === null) return status;
  const seconds = formatReplyTime(replyTimeMs);
  return { ...status, detail: fillText({ text: COMPUTER_TEXTS.replied, values: { seconds } }) };
}

/**
 * Counts the moves that « Annuler le coup » takes back now in a game against the computer
 * (deviation #364): on the player's turn, the last reply of the computer and the move of the
 * player before it; while the computer thinks, or once its engine failed on its turn, the move of
 * the player alone; none before the first move of the player, such as when the computer has white
 * and has just opened the game, nor once the game is over.
 *
 * @param {object} params
 * @param {import('../../types.js').GameView} params.view The game.
 * @param {'white' | 'black'} params.playerColor The side of the player.
 * @returns {number} How many moves to take back, from the end of the game: 0, 1 or 2.
 * @example
 * // The player with white, after 1. e4 e5:
 * countMovesToUndo({ view, playerColor: 'white' }); // 2
 * // The player with black, after the first move of the computer:
 * countMovesToUndo({ view, playerColor: 'black' }); // 0
 */
export function countMovesToUndo({ view, playerColor }) {
  const hasPlayerMoved = view.moves.some(({ piece }) => piece.color === playerColor);
  if (view.isOver || !hasPlayerMoved) return 0;
  const isPlayerTurn = view.turn === playerColor;
  return isPlayerTurn ? UNDONE_MOVE_COUNTS.playerTurn : UNDONE_MOVE_COUNTS.computerTurn;
}
