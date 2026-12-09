import {
  Chessboard,
  SAN_LANGUAGES,
  getOpponent,
  getRivalSquares,
  parseUci,
  playUci,
  toSan,
  toUci,
} from '@chess/rules';
import { CASTLING_ROOK_FILES, GAME_OUTCOMES } from '../constants.js';

/**
 * Tells what a position leaves the side to play in: checkmate, stalemate, a draw by another
 * rule, check or nothing, and whether its king is in check, which a draw does not tell.
 *
 * @param {Chessboard} game The game.
 * @returns {import('../types.js').GameOutcome} The outcome.
 * @example
 * // After the fool's mate (f3 e5 g4 Qh4):
 * getGameOutcome(game);
 * // { outcome: 'checkmate', color: 'white', winner: 'black', isCheck: true, drawReason: null }
 */
export function getGameOutcome(game) {
  const color = game.currentColor;
  const isCheck = game.isInCheck(color);
  const base = { color, winner: null, isCheck, drawReason: null };
  if (game.isCheckmate(color)) {
    return { ...base, outcome: GAME_OUTCOMES.checkmate, winner: getOpponent(color) };
  }
  if (game.isStalemate(color)) return { ...base, outcome: GAME_OUTCOMES.stalemate };
  const drawReason = game.getDrawReason();
  if (drawReason) return { ...base, outcome: GAME_OUTCOMES.draw, drawReason };
  return { ...base, outcome: isCheck ? GAME_OUTCOMES.check : GAME_OUTCOMES.ongoing };
}

/**
 * Returns the squares of the rook of a castling.
 *
 * @param {object} params
 * @param {string | null} params.specialMove The special move of the move.
 * @param {string} params.to The square the king reached, whose rank the rook shares.
 * @returns {{ from: string, to: string } | null} The squares, or `null` for another move.
 */
function getCastlingRook({ specialMove, to }) {
  const files = CASTLING_ROOK_FILES[specialMove];
  if (!files) return null;
  const rank = to[1];
  return { from: `${files.from}${rank}`, to: `${files.to}${rank}` };
}

/** Starts a game at the starting position. */
export function createGame() {
  const game = new Chessboard();
  game.initialize();
  return game;
}

/**
 * Plays a move on a game, its promotion included, and describes it as the game screen shows it.
 *
 * @param {object} params
 * @param {Chessboard} params.game The game, changed in place when the move is legal.
 * @param {string} params.from The square of the piece to move.
 * @param {string} params.to The square it moves to.
 * @param {string} [params.promotion] The type of the new piece, for a pawn that reaches its last
 *   rank, one of `PROMOTION_PIECE_TYPES`.
 * @param {number} params.ply The number of the move in the game.
 * @returns {import('../types.js').PlayedMove | null} The move, or `null`, the game unchanged, when
 *   it is illegal, lacks its promotion or names one it does not need.
 * @example
 * playMove({ game: createGame(), from: 'g1', to: 'f3', ply: 1 }); // { notation: 'Cf3', … }
 */
export function playMove({ game, from, to, promotion, ply }) {
  const uci = toUci({ from, to, promotion });
  if (!uci) return null;
  const rivalSquares = getRivalSquares({ game, from, to });
  const played = playUci({ game, uci });
  if (!played) return null;

  const { outcome, isCheck } = getGameOutcome(game);
  const notation = toSan({
    move: played,
    isCheck,
    isCheckmate: outcome === GAME_OUTCOMES.checkmate,
    rivalSquares,
    language: SAN_LANGUAGES.french,
  });
  const { piece, specialMove } = played;
  return {
    ply,
    uci,
    notation,
    from,
    to,
    piece: { type: piece.type, color: piece.color },
    ...getCapture(played),
    rook: getCastlingRook({ specialMove, to }),
    specialMove,
    promotion: played.promotion,
  };
}

/**
 * Returns the piece that a move took and its square: the piece of the target square, or the pawn
 * taken en passant, which stands beside it.
 *
 * @param {{ to: string, piece: { color: string }, captured: object | null,
 *   enPassantCaptureSquare: string | null }} move The move, as `playUci` returns it.
 * @returns {{ captured: import('../types.js').Piece | null, capturedSquare: string | null }} The
 *   piece taken and its square, both `null` for a move that takes nothing.
 */
function getCapture({ to, piece, captured, enPassantCaptureSquare }) {
  if (enPassantCaptureSquare) {
    const pawn = { type: 'pawn', color: getOpponent(piece.color) };
    return { captured: pawn, capturedSquare: enPassantCaptureSquare };
  }
  if (!captured) return { captured: null, capturedSquare: null };
  return { captured: { type: captured.type, color: captured.color }, capturedSquare: to };
}

/**
 * Plays a move given in UCI on a game, as the engine and a saved game give it, and describes it as
 * the game screen shows it.
 *
 * @param {object} params
 * @param {Chessboard} params.game The game, changed in place when the move is legal.
 * @param {unknown} params.uci The move in UCI, such as `'e7e8q'`.
 * @param {number} params.ply The number of the move in the game.
 * @returns {import('../types.js').PlayedMove | null} The move, or `null`, the game unchanged, when
 *   it is not UCI or is illegal.
 * @example
 * playUciMove({ game: createGame(), uci: 'g1f3', ply: 1 }); // { notation: 'Cf3', … }
 * playUciMove({ game: createGame(), uci: 'e2e5', ply: 1 }); // null
 */
export function playUciMove({ game, uci, ply }) {
  const parsed = parseUci(uci);
  if (!parsed) return null;
  const { from, to } = parsed;
  const promotion = parsed.promotion ?? undefined;
  return playMove({ game, from, to, promotion, ply });
}

/**
 * Replays moves in UCI on a game at its starting position, as a saved game keeps them.
 *
 * @param {unknown} moves The moves in UCI, such as `['e2e4', 'e7e5']`.
 * @returns {{ game: Chessboard, moves: import('../types.js').PlayedMove[] } | null} The game after
 *   the moves and their descriptions, or `null` when the moves are not a list, or one of them is
 *   not UCI or is illegal.
 * @example
 * replayMoves(['e2e4', 'e7e5']); // { game, moves: [{ notation: 'e4', … }, { notation: 'e5', … }] }
 * replayMoves(['e2e5']); // null
 */
export function replayMoves(moves) {
  if (!Array.isArray(moves)) return null;
  const game = createGame();
  const playedMoves = [];
  for (const uci of moves) {
    const played = playUciMove({ game, uci, ply: playedMoves.length + 1 });
    if (!played) return null;
    playedMoves.push(played);
  }
  return { game, moves: playedMoves };
}

/**
 * Lists played moves in UCI, as a saved game keeps them.
 *
 * @param {readonly import('../types.js').PlayedMove[]} moves The moves, as `playMove` describes
 *   them.
 * @returns {string[]} Their UCI, in the same order.
 * @example
 * getUciMoves(replayMoves(['e2e4', 'e7e5']).moves); // ['e2e4', 'e7e5']
 */
export function getUciMoves(moves) {
  return moves.map(({ uci }) => uci);
}
