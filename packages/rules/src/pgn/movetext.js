import { getRivalSquares, toSan } from '../san/utils.js';
import { parseUci, playUci } from '../uci/utils.js';
import {
  BLACK_MOVE_NUMBER_SUFFIX,
  MAX_LINE_LENGTH,
  TOKEN_SEPARATOR,
  WHITE_MOVE_NUMBER_SUFFIX,
} from './constants.js';

/**
 * Returns the move number indication written before a move, as the export format asks (section
 * 8.2.2.2): before every move of white, and before a move of black only when it opens the game.
 *
 * @param {object} params
 * @param {Chessboard} params.game The game, before the move.
 * @param {boolean} params.isFirstMove Whether the move is the first of the game.
 * @returns {string | null} The indication, such as `'12.'` or `'12...'`, or `null` for none.
 */
function getMoveNumberIndication({ game, isFirstMove }) {
  const isWhiteMove = game.currentColor === 'white';
  if (isWhiteMove) return `${game.fullMoveNumber}${WHITE_MOVE_NUMBER_SUFFIX}`;
  return isFirstMove ? `${game.fullMoveNumber}${BLACK_MOVE_NUMBER_SUFFIX}` : null;
}

/**
 * Plays one UCI move on the game and writes it in English SAN, as the standard asks.
 *
 * @param {object} params
 * @param {Chessboard} params.game The game, changed in place.
 * @param {unknown} params.uci The move.
 * @returns {string | null} The SAN of the move, or `null` when the move is not well-formed UCI or
 *   the game refuses it.
 */
function playSan({ game, uci }) {
  const parsedMove = parseUci(uci);
  if (!parsedMove) return null;
  const rivalSquares = getRivalSquares({ game, from: parsedMove.from, to: parsedMove.to });
  const move = playUci({ game, uci });
  if (!move) return null;

  const sideToPlay = game.currentColor;
  return toSan({
    move,
    rivalSquares,
    isCheck: game.isInCheck(sideToPlay),
    isCheckmate: game.isCheckmate(sideToPlay),
  });
}

/**
 * Plays the moves on the game and writes the tokens of the movetext: each move in English SAN,
 * with its move number indication.
 *
 * @param {object} params
 * @param {Chessboard} params.game The game, changed in place.
 * @param {unknown[]} params.moves The moves in UCI.
 * @returns {string[] | null} The tokens, or `null` as soon as a move cannot be played.
 */
export function writeMoveTokens({ game, moves }) {
  const tokens = [];
  for (const [index, uci] of moves.entries()) {
    const indication = getMoveNumberIndication({ game, isFirstMove: index === 0 });
    const san = playSan({ game, uci });
    if (san === null) return null;
    if (indication !== null) tokens.push(indication);
    tokens.push(san);
  }
  return tokens;
}

/**
 * Puts the tokens of the movetext on lines of less than 80 characters, as many on each line as
 * fit, with one space between two tokens.
 *
 * @param {string[]} tokens The tokens, at least one, none of them longer than a line.
 * @returns {string[]} The lines.
 */
export function wrapTokens(tokens) {
  const [firstToken, ...otherTokens] = tokens;
  const lines = [firstToken];
  for (const token of otherTokens) {
    const lastIndex = lines.length - 1;
    const extendedLine = `${lines[lastIndex]}${TOKEN_SEPARATOR}${token}`;
    const fitsOnLine = extendedLine.length <= MAX_LINE_LENGTH;
    if (fitsOnLine) lines[lastIndex] = extendedLine;
    else lines.push(token);
  }
  return lines;
}
