import { SAN_LANGUAGES, toSan } from '@chess/rules';
import { GAME_OUTCOMES } from '../game-over/constants.js';
import { FIRST_TURN_NUMBER, MOVES_PER_TURN } from './constants.js';

/**
 * Writes a move of the move list in French algebraic notation, through the SAN writer of
 * `@chess/rules`: the letter of the piece (`R`, `D`, `T`, `F`, `C`, none for a pawn), what tells
 * it apart from a piece of the same kind, `x` for a capture, the target square, the new piece of a
 * promotion, then `+` for check or `#` for checkmate. Castling reads `O-O` or `O-O-O`, and an en
 * passant capture `exd6`.
 *
 * @param {object | null} [params]
 * @param {object} params.move The move, as `Chessboard#move` returns it.
 * @param {string} [params.promotedType] The type the pawn of the move was promoted to, if it was.
 * @param {string} [params.outcome] What the move leaves the side to play in, one of
 *   `GAME_OUTCOMES`, as `getGameOutcome` returns it once the move and its promotion are played:
 *   `checkmate` writes `#` and `check` writes `+`.
 * @param {boolean} [params.isCheck] Whether the move leaves the other king in check, as
 *   `getGameOutcome` returns it: a check that also ends the game in a draw still takes its `+`.
 * @param {string[]} [params.rivalSquares] The squares of the other pieces of the same type and
 *   color that could also reach the target square before the move, as `getRivalSquares` of
 *   `@chess/rules` returns them.
 * @returns {string | null} The notation, or `null` for a missing move, a move whose squares are not
 *   squares or whose piece type is unknown, and a promotion without a valid new piece.
 * @example
 * getMoveNotation({ move: { from: 'g1', to: 'f3', piece: { type: 'knight', color: 'white' } } });
 * // 'Cf3'
 * // The pawn of e7 takes on d8, becomes a queen and mates:
 * getMoveNotation({ move, promotedType: 'queen', outcome: 'checkmate' }); // 'exd8=D#'
 * // A bishop takes the last rook with check, a draw by insufficient material:
 * getMoveNotation({ move, outcome: 'draw', isCheck: true }); // 'Fxd5+'
 */
export function getMoveNotation(params) {
  const { move, promotedType, outcome, isCheck, rivalSquares } = params ?? {};
  const isCheckmate = outcome === GAME_OUTCOMES.checkmate;
  const givesCheck = outcome === GAME_OUTCOMES.check || isCheck === true;
  return toSan({
    move,
    promotedType,
    isCheck: givesCheck,
    isCheckmate,
    rivalSquares,
    language: SAN_LANGUAGES.french,
  });
}

/**
 * Groups the moves of a game by turn, white first, as the move list numbers them.
 *
 * @param {unknown} notations The notation of each move, in the order they were played.
 * @returns {{ number: number, white: string | null, black: string | null }[]} One turn per pair
 *   of moves, `black` being `null` while black has not answered. An entry that is not a string
 *   reads as `null`, and a value that is not an array gives no turn.
 * @example
 * getMoveTurns(['e4', 'e5', 'Cf3']);
 * // [{ number: 1, white: 'e4', black: 'e5' }, { number: 2, white: 'Cf3', black: null }]
 */
export function getMoveTurns(notations) {
  if (!Array.isArray(notations)) return [];

  const toNotationOrNull = (notation) => (typeof notation === 'string' ? notation : null);
  const turns = [];
  for (let index = 0; index < notations.length; index += MOVES_PER_TURN) {
    turns.push({
      number: FIRST_TURN_NUMBER + index / MOVES_PER_TURN,
      white: toNotationOrNull(notations[index]),
      black: toNotationOrNull(notations[index + 1]),
    });
  }
  return turns;
}
