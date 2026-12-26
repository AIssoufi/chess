import { isColor } from '@chess/rules';
import {
  COMPUTER_LEVEL_RANGE,
  DECLARED_ENDINGS,
  GAME_MODES,
  MAX_HALF_MOVES,
} from '../domain/constants.js';
import { GAME_ID_PATTERN, MAX_UCI_LENGTH } from './constants.js';

/**
 * Tells whether a value may be the moves of a finished game, before their replay: a list of 1 to
 * 1,000 short texts.
 *
 * @param {unknown} moves The value.
 * @returns {moves is string[]} Whether it is such a list.
 */
function areMoves(moves) {
  const hasAllowedLength =
    Array.isArray(moves) && moves.length > 0 && moves.length <= MAX_HALF_MOVES;
  return (
    hasAllowedLength &&
    moves.every((move) => typeof move === 'string' && move.length <= MAX_UCI_LENGTH)
  );
}

/**
 * Tells whether a value is a level of the computer.
 *
 * @param {unknown} level The value.
 * @returns {level is number} Whether it is an integer from 1 to 8.
 */
function isComputerLevel(level) {
  const { min, max } = COMPUTER_LEVEL_RANGE;
  return Number.isInteger(level) && level >= min && level <= max;
}

/**
 * Reads a finished game from the body of a request, all that a request can check at little cost;
 * the replay of its moves tells the rest. A result in the body is left aside.
 *
 * @param {Record<string, unknown> | null} body The body.
 * @returns {{ accountId: string, finishedGame: import('../domain/types.js').FinishedGame } | null}
 *   The game and the account it belongs to, or `null` when a field is missing or wrong. A game on
 *   one screen has neither level nor color of the player, whatever the body says.
 */
export function readFinishedGame(body) {
  const { accountId, id, mode, moves, ending = null, level, playerColor } = body ?? {};
  const isIdentified =
    typeof accountId === 'string' && typeof id === 'string' && GAME_ID_PATTERN.test(id);
  const isKnownEnding = ending === null || Object.values(DECLARED_ENDINGS).includes(ending);
  const isReadable = isIdentified && isKnownEnding && areMoves(moves);
  if (!isReadable) return null;

  const game = { id, mode, moves, ending };
  if (mode === GAME_MODES.local) {
    return { accountId, finishedGame: { ...game, level: null, playerColor: null } };
  }
  const isComputerGame =
    mode === GAME_MODES.computer && isComputerLevel(level) && isColor(playerColor);
  return isComputerGame ? { accountId, finishedGame: { ...game, level, playerColor } } : null;
}
