import { createGameId } from '../game-id/utils.js';
import { createGame, replayMoves } from '../moves/utils.js';
import { readGameView } from '../view/utils.js';

/**
 * A game of a source and what the screen shows of it, which the source keeps in one state.
 *
 * @typedef {object} GameSession
 * @property {string} id The id of the game, which it keeps from its first move to its end, a move
 *   taken back and a reload included.
 * @property {import('@chess/rules').Chessboard} game The game, which each move changes in place.
 * @property {import('../types.js').GameView} view What the screen shows of it.
 */

/**
 * Starts a session on a new game, at the starting position, with an id of its own.
 *
 * @returns {GameSession} The session.
 * @example
 * createSession().view.moves; // []
 */
export function createSession() {
  const game = createGame();
  return { id: createGameId(), game, view: readGameView({ game, moves: [] }) };
}

/**
 * Starts a session on moves in UCI, replayed from the starting position: a saved game, or the
 * moves left once some are taken back, a promotion, a castling and an en passant capture
 * included, with the draw rules that count the positions.
 *
 * @param {object} params
 * @param {unknown} params.moves The moves, such as `['e2e4', 'e7e5']`.
 * @param {string} [params.id] The id of the game: a new one by default, such as for a game kept
 *   before the games had one.
 * @returns {GameSession | null} The session, or `null` when the moves are not a list of legal
 *   moves in UCI.
 * @example
 * replaySession({ moves: ['e2e4', 'e7e5'] }).view.turn; // 'white'
 * replaySession({ moves: ['e2e5'] }); // null
 */
export function replaySession({ moves, id = createGameId() }) {
  const replayed = replayMoves(moves);
  if (!replayed) return null;
  return { id, game: replayed.game, view: readGameView(replayed) };
}
