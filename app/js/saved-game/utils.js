import { Chessboard, getRivalSquares, parseUci, playUci } from '@chess/rules';
import { getGameOutcome } from '../game-over/utils.js';
import { getMoveNotation } from '../notation/utils.js';
import { SAVED_GAME_VERSION } from './constants.js';

/**
 * Tells whether a value is a list of strings, as the moves of a saved game must be.
 *
 * @param {unknown} value The value to check.
 * @returns {boolean} `true` for an array whose entries are all strings, an empty one included.
 */
function isStringList(value) {
  return Array.isArray(value) && value.every((entry) => typeof entry === 'string');
}

/**
 * Reads a JSON text without throwing.
 *
 * @param {string} text The text to read.
 * @returns {unknown} The value of the text, or `undefined` when it is not JSON.
 */
function parseJson(text) {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/**
 * Writes the moves of a game as the text that `localStorage` keeps: JSON that holds the version
 * of the format and the moves in UCI, in the order they were played.
 *
 * @param {unknown} moves The moves in UCI, such as `['e2e4', 'e7e5']`. A value that is not a list
 *   of strings is written as a game without moves.
 * @returns {string} The text to keep, such as `'{"version":1,"moves":["e2e4","e7e5"]}'`.
 * @example
 * serializeSavedGame(['e2e4']); // '{"version":1,"moves":["e2e4"]}'
 */
export function serializeSavedGame(moves) {
  const savedMoves = isStringList(moves) ? moves : [];
  return JSON.stringify({ version: SAVED_GAME_VERSION, moves: savedMoves });
}

/**
 * Reads the text that `serializeSavedGame` wrote back into the moves of the game. It checks the
 * format only, not the moves: `replayMoves` tells whether they are legal UCI moves.
 *
 * @param {unknown} text The text kept in `localStorage`, `null` when nothing is kept there.
 * @returns {string[] | null} The moves in UCI, or `null` for a value that is not a string, a text
 *   that is not JSON, a format of another version, and moves that are not a list of strings.
 * @example
 * parseSavedGame('{"version":1,"moves":["e2e4"]}'); // ['e2e4']
 * parseSavedGame('{"version":1,"moves":"e2e4"}'); // null
 */
export function parseSavedGame(text) {
  if (typeof text !== 'string') return null;

  const savedGame = parseJson(text);
  const isCurrentVersion = savedGame?.version === SAVED_GAME_VERSION;
  const isReadable = isCurrentVersion && isStringList(savedGame.moves);
  return isReadable ? savedGame.moves : null;
}

/**
 * Replays the moves of a saved game on a game at its starting position, as the page plays them:
 * each move with its promotion, and its notation in the move list.
 *
 * @param {object | null} [params]
 * @param {Chessboard} params.game The game, at its starting position, changed in place.
 * @param {unknown} params.moves The moves in UCI, as `parseSavedGame` reads them.
 * @returns {{ moves: string[], notations: string[], lastMove: object | null } | null} A copy of
 *   the moves, the notation of each one, and the last move as `Chessboard#move` returns it, `null`
 *   for a game without moves. `null` when the game is not a `Chessboard`, the moves are not a list,
 *   or a move is not UCI or is illegal, a promotion without its letter included: the game then
 *   holds the moves played before that one.
 * @example
 * const game = new Chessboard();
 * game.initialize();
 * replayMoves({ game, moves: ['e2e4', 'd7d5', 'e4d5'] });
 * // { moves: ['e2e4', 'd7d5', 'e4d5'], notations: ['e4', 'd5', 'exd5'], lastMove: { ... } }
 */
export function replayMoves(params) {
  const { game, moves } = params ?? {};
  const isReplayable = game instanceof Chessboard && Array.isArray(moves);
  if (!isReplayable) return null;

  const notations = [];
  let lastMove = null;
  for (const uci of moves) {
    const parsedMove = parseUci(uci);
    if (!parsedMove) return null;
    const rivalSquares = getRivalSquares({ game, from: parsedMove.from, to: parsedMove.to });
    const playedMove = playUci({ game, uci });
    if (!playedMove) return null;

    const promotedType = playedMove.promotion ?? undefined;
    // The page keeps the move as `Chessboard#move` returns it, with a boolean `promotion`.
    lastMove = { ...playedMove, promotion: playedMove.promotion !== null };
    const { outcome, isCheck } = getGameOutcome({ game });
    notations.push(
      getMoveNotation({ move: lastMove, promotedType, outcome, isCheck, rivalSquares })
    );
  }
  return { moves: [...moves], notations, lastMove };
}
