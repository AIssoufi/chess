import { Chessboard, getOpponent, playUci } from '@chess/rules';
import { MAX_GAME_PLIES, TERMINATIONS, WHITE_SCORES } from '../constants.js';

/**
 * @typedef {object} MoveFinder
 * @property {(moves: readonly string[]) => Promise<string | null>} findMove Gives the move of the
 *   side to play after moves in UCI from the starting position.
 */

/**
 * @typedef {object} GameOutcome
 * @property {number} whiteScore The score of white: 1 for a win, 0.5 for a draw, 0 for a loss.
 * @property {string} termination Why the game ended: one of `TERMINATIONS`, or the draw rule, one
 *   of `DRAW_REASONS`.
 * @property {string[]} moves The moves of the game in UCI, its opening included.
 */

/**
 * Tells how a finished game ended, or one stopped at the most half-moves, which counts as a draw.
 *
 * @param {Chessboard} game The game.
 * @returns {Omit<GameOutcome, 'moves'>} Its score and why it ended.
 */
export function readOutcome(game) {
  const sideToMove = game.currentColor;
  if (!game.isOver) return { whiteScore: WHITE_SCORES.draw, termination: TERMINATIONS.moveLimit };
  if (game.isCheckmate(sideToMove)) {
    const isWhiteWinner = getOpponent(sideToMove) === 'white';
    const whiteScore = isWhiteWinner ? WHITE_SCORES.win : WHITE_SCORES.loss;
    return { whiteScore, termination: TERMINATIONS.checkmate };
  }
  const termination = game.isStalemate(sideToMove) ? TERMINATIONS.stalemate : game.getDrawReason();
  return { whiteScore: WHITE_SCORES.draw, termination };
}

/**
 * @typedef {object} PlayGameParams
 * @property {MoveFinder} white The engine that plays white.
 * @property {MoveFinder} black The engine that plays black.
 * @property {readonly string[]} [opening] The first moves of the game in UCI, played before the
 *   engines take over: none by default.
 * @property {number} [maxPlies] The most half-moves of the game, its opening included, after which
 *   it counts as a draw: `MAX_GAME_PLIES` by default.
 */

/**
 * Plays a game between two engines from an opening, with the rules of `@chess/rules`, until a
 * mate, a stalemate, a draw rule or the most half-moves.
 *
 * @param {PlayGameParams} params
 * @returns {Promise<GameOutcome>} How the game ended, and its moves.
 * @throws {Error} When a move of the opening or of an engine is not legal, or an engine fails.
 */
export async function playGame({ white, black, opening = [], maxPlies = MAX_GAME_PLIES }) {
  const game = new Chessboard();
  game.initialize();
  const moves = [];
  const engines = { white, black };

  for (const uci of opening) {
    if (playUci({ game, uci }) === null) throw new Error(`Not a legal opening move: ${uci}`);
    moves.push(uci);
  }
  while (!game.isOver && moves.length < maxPlies) {
    const uci = await engines[game.currentColor].findMove([...moves]);
    if (playUci({ game, uci }) === null) {
      throw new Error(`The engine of ${game.currentColor} played an illegal move: ${uci}`);
    }
    moves.push(uci);
  }
  return { ...readOutcome(game), moves };
}
