import { Chessboard, getOpponent, playUci } from '@chess/rules';
import { DECLARED_ENDINGS, DRAW_RESULT, END_REASONS, GAME_MODES } from './constants.js';

/**
 * Replays moves from the starting position.
 *
 * @param {string[]} moves The moves in UCI.
 * @returns {Chessboard | null} The game after the last move, or `null` when one of them is not a
 *   legal move, such as a move after the end of the game.
 */
function replay(moves) {
  const game = new Chessboard();
  game.initialize();
  const isLegal = moves.every((uci) => playUci({ game, uci }) !== null);
  return isLegal ? game : null;
}

/**
 * Reads how the last move of a game ended it.
 *
 * @param {Chessboard} game A game that is over.
 * @returns {import('./types.js').Verdict} The verdict.
 */
function judgePosition(game) {
  const { currentColor } = game;
  if (game.isCheckmate(currentColor)) {
    return { result: getOpponent(currentColor), endReason: END_REASONS.checkmate };
  }
  const endReason = game.isStalemate(currentColor) ? END_REASONS.stalemate : game.getDrawReason();
  return { result: DRAW_RESULT, endReason };
}

/**
 * Finds how a finished game ended, from its moves and from what the players declared. The player
 * resigns against the computer, whoever is to move; on one screen, the side to move resigns. Only
 * the two players of one screen can agree on a draw.
 *
 * @param {import('./types.js').FinishedGame} finishedGame The game.
 * @returns {import('./types.js').Verdict | null} The verdict, or `null` when the game is not a
 *   finished one: without a move, with an illegal one, still going on, or declared over although
 *   its last move had already ended it.
 * @example
 * judgeGame({ mode: 'local', moves: ['f2f3', 'e7e5', 'g2g4', 'd8h4'], ending: null });
 * // { result: 'black', endReason: 'checkmate' }
 */
export function judgeGame({ mode, moves, ending, playerColor }) {
  const game = moves.length > 0 ? replay(moves) : null;
  if (game === null) return null;

  const isEndDeclared = ending !== null;
  if (game.isOver) return isEndDeclared ? null : judgePosition(game);

  const isComputerGame = mode === GAME_MODES.computer;
  if (ending === DECLARED_ENDINGS.resignation) {
    const loser = isComputerGame ? playerColor : game.currentColor;
    return { result: getOpponent(loser), endReason: END_REASONS.resignation };
  }
  const isAgreedDraw = ending === DECLARED_ENDINGS.agreement && !isComputerGame;
  return isAgreedDraw ? { result: DRAW_RESULT, endReason: END_REASONS.agreement } : null;
}
