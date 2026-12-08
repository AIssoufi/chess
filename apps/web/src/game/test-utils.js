import { replayMoves } from './moves/utils.js';
import { readGameView } from './view/utils.js';

/** The fool's mate, the quickest checkmate: black mates on its second move. */
export const FOOLS_MATE = Object.freeze(['f2f3', 'e7e5', 'g2g4', 'd8h4']);

/** A game where white is about to promote the pawn of b7, on b8 or by taking the rook of a8. */
export const BEFORE_PROMOTION = Object.freeze([
  'a2a4',
  'b7b5',
  'a4b5',
  'a7a6',
  'b5a6',
  'c8b7',
  'a6b7',
  'b8c6',
]);

/** A game where white may take en passant on d6, with the pawn of e5. */
export const BEFORE_EN_PASSANT = Object.freeze(['e2e4', 'a7a6', 'e4e5', 'd7d5']);

/** A game where white may castle on both sides. */
export const BEFORE_CASTLING = Object.freeze([
  'e2e4',
  'e7e5',
  'd2d4',
  'd7d5',
  'g1f3',
  'g8f6',
  'f1d3',
  'f8d6',
  'b1c3',
  'b8c6',
  'c1e3',
  'c8e6',
  'd1e2',
  'd8e7',
]);

/** A game that ends in a stalemate, the quickest known: black is stalemated after ten moves. */
export const STALEMATE = Object.freeze([
  'e2e3',
  'a7a5',
  'd1h5',
  'a8a6',
  'h5a5',
  'h7h5',
  'h2h4',
  'a6h6',
  'a5c7',
  'f7f6',
  'c7d7',
  'e8f7',
  'd7b7',
  'd8d3',
  'b7b8',
  'd3h7',
  'b8c8',
  'f7g6',
  'c8e6',
]);

/** A game drawn by threefold repetition: both knights go out and back twice. */
export const REPETITION = Object.freeze([
  'g1f3',
  'g8f6',
  'f3g1',
  'f6g8',
  'g1f3',
  'g8f6',
  'f3g1',
  'f6g8',
]);

/**
 * Plays moves in UCI from the starting position, for a test. An illegal move makes it throw, as
 * `readGameView` cannot read a game that `replayMoves` refused.
 *
 * @param {readonly string[]} [ucis] The moves.
 * @returns {{ game: import('@chess/rules').Chessboard,
 *   moves: import('./types.js').PlayedMove[], view: import('./types.js').GameView }} The game,
 *   its moves and its view.
 */
export function playGame(ucis = []) {
  const replayed = replayMoves([...ucis]);
  return { ...replayed, view: readGameView(replayed) };
}
