import { parseSan } from '../san/reader/utils.js';
import { getRivalSquares, toSan } from '../san/utils.js';
import { parseUci, playUci, toUci } from '../uci/utils.js';
import {
  ANNOTATION_TOKEN_KINDS,
  BLACK_MOVE_NUMBER_SUFFIX,
  MAX_LINE_LENGTH,
  MOVE_NUMBER_PATTERN,
  MOVE_NUMBER_PERIOD,
  PGN_RESULTS,
  TOKEN_SEPARATOR,
  VARIATION_DELIMITERS,
  WHITE_MOVE_NUMBER_SUFFIX,
} from './constants.js';
import { invalidPgn } from './errors.js';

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

/**
 * Tells whether a value is a game termination marker, the result of a game: `1-0`, `0-1`,
 * `1/2-1/2` or `*`.
 *
 * @param {unknown} value The value, such as a token of the movetext or the `Result` tag.
 * @returns {boolean} true for one of the values of `PGN_RESULTS`.
 */
export function isPgnResult(value) {
  return Object.values(PGN_RESULTS).includes(value);
}

/**
 * Tells whether a token of the movetext carries nothing that the reader needs: a move number
 * such as `12` and the periods after it, a numeric annotation glyph such as `$14`, or a suffix
 * annotation written apart from its move, such as `!`.
 *
 * @param {{ kind: string, text: string }} token The token.
 * @returns {boolean} true for a token that the reader skips.
 */
function isIgnoredToken(token) {
  const isMoveNumber = token.kind === 'symbol' && MOVE_NUMBER_PATTERN.test(token.text);
  const isPeriod = token.text === MOVE_NUMBER_PERIOD;
  const isAnnotation = ANNOTATION_TOKEN_KINDS.includes(token.kind);
  return isMoveNumber || isPeriod || isAnnotation;
}

/**
 * Writes the number of the move that the side to move plays next, as an error names it.
 *
 * @param {Chessboard} game The game.
 * @returns {string} The number, such as `'12.'` for white or `'12...'` for black.
 */
function formatMoveNumber(game) {
  const isWhiteMove = game.currentColor === 'white';
  const suffix = isWhiteMove ? WHITE_MOVE_NUMBER_SUFFIX : BLACK_MOVE_NUMBER_SUFFIX;
  return `${game.fullMoveNumber}${suffix}`;
}

/**
 * Plays a move of the movetext, written in English SAN, on the game.
 *
 * @param {object} params
 * @param {Chessboard} params.game The game, changed in place.
 * @param {string} params.san The move, such as `'Nf3!'`.
 * @returns {string} The move in UCI, such as `'g1f3'`.
 * @throws {Error} `Invalid PGN: move <number> <san> is malformed, illegal or ambiguous`, when
 *   `parseSan` reads no move.
 */
function playSanToken({ game, san }) {
  const move = parseSan({ game, san });
  if (!move) {
    const moveNumber = formatMoveNumber(game);
    throw invalidPgn({ reason: `move ${moveNumber} ${san} is malformed, illegal or ambiguous` });
  }
  const uci = toUci(move);
  playUci({ game, uci });
  return uci;
}

/**
 * Reads the movetext of a game (section 8.2 of the PGN standard) and plays its moves on the game:
 * the moves in English SAN, then the result. It skips the move numbers, the numeric annotation
 * glyphs, the suffix annotations and the variations between parentheses, with all they hold;
 * the comments are no longer among the tokens.
 *
 * @param {object} params
 * @param {Chessboard} params.game The game in its starting position, changed in place.
 * @param {Array<{ kind: string, text: string }>} params.tokens The tokens after the tag pairs.
 * @returns {{ moves: string[], result: string | null }} The moves in UCI, such as
 *   `['e2e4', 'e7e5']`, and the game termination marker, `null` when the movetext ends without
 *   one.
 * @throws {Error} `Invalid PGN: <reason>` for a move that `parseSan` cannot read, with its number,
 *   a `)` that closes no variation, a variation never closed, a token that has no place in the
 *   movetext, such as a string or a tag pair, and any token after the result, such as a second
 *   game.
 */
export function readMovetext({ game, tokens }) {
  const moves = [];
  let result = null;
  let variationDepth = 0;
  for (const token of tokens) {
    if (result !== null) throw invalidPgn({ reason: `${token.text} follows the result ${result}` });

    if (token.text === VARIATION_DELIMITERS.start) {
      variationDepth += 1;
      continue;
    }
    if (token.text === VARIATION_DELIMITERS.end) {
      if (variationDepth === 0) throw invalidPgn({ reason: 'a ) closes no variation' });
      variationDepth -= 1;
      continue;
    }

    const isInVariation = variationDepth > 0;
    if (isInVariation || isIgnoredToken(token)) continue;
    if (isPgnResult(token.text)) {
      result = token.text;
      continue;
    }
    const isMove = token.kind === 'symbol';
    if (!isMove) throw invalidPgn({ reason: `unexpected ${token.text} in the movetext` });
    moves.push(playSanToken({ game, san: token.text }));
  }

  if (variationDepth > 0) throw invalidPgn({ reason: 'a variation opened by ( is never closed' });
  return { moves, result };
}
