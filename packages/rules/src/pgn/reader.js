import Chessboard from '../Chessboard.js';
import { loadFen, toFen } from '../fen/utils.js';
import { PGN_RESULTS, TAG_NAMES } from './constants.js';
import { invalidPgn } from './errors.js';
import { tokenizePgn } from './lexer.js';
import { isPgnResult, readMovetext } from './movetext.js';
import { readTagPairs } from './tags.js';

/**
 * Builds the game that the moves start from: the position of the `FEN` tag, or the initial
 * position without one.
 *
 * @param {string | undefined} fen The value of the `FEN` tag, if any.
 * @returns {Chessboard} The game.
 * @throws {Error} `Invalid PGN: the FEN tag does not load (<reason>)` for a FEN that `loadFen`
 *   refuses.
 */
function loadStartingGame(fen) {
  if (fen === undefined) {
    const game = new Chessboard();
    game.initialize();
    return game;
  }
  try {
    return loadFen(fen);
  } catch (error) {
    throw invalidPgn({ reason: `the FEN tag does not load (${error.message})`, cause: error });
  }
}

/**
 * Tells the result of the game: its game termination marker, else its `Result` tag, else `*`.
 *
 * @param {object} params
 * @param {string | null} params.marker The game termination marker of the movetext, if any.
 * @param {string | undefined} params.resultTag The value of the `Result` tag, if any.
 * @returns {string} One of `PGN_RESULTS`.
 * @throws {Error} `Invalid PGN: <reason>` when the marker and a `Result` tag that holds a result
 *   disagree.
 */
function getResult({ marker, resultTag }) {
  const hasResultTag = isPgnResult(resultTag);
  if (marker === null) return hasResultTag ? resultTag : PGN_RESULTS.unfinished;

  const contradictsTag = hasResultTag && resultTag !== marker;
  if (contradictsTag) {
    throw invalidPgn({ reason: `the result ${marker} differs from the Result tag ${resultTag}` });
  }
  return marker;
}

/**
 * Reads one game written in PGN, the Portable Game Notation, and replays its moves: the reverse of
 * `toPgn`, and the reader of the import format of the standard (section 3.1), as other programs
 * write it.
 *
 * - The tag pairs, such as `[Event "Paris"]`, come first. Each tag keeps its name and its value,
 *   unescaped, whether `toPgn` writes it or not, such as `ECO` or `Annotator`.
 * - The movetext holds the moves in English SAN, as `parseSan` reads them, with or without their
 *   move numbers, then the result. The reader skips the comments, between braces or after `;`,
 *   the lines that start with `%`, the numeric annotation glyphs such as `$14`, the suffix
 *   annotations such as `!?`, and the variations between parentheses, nested or not.
 * - The game starts from the position of the `FEN` tag, whatever `SetUp` says, or from the
 *   initial position without one.
 * - Windows line ends, old Mac OS line ends and a byte order mark at the start are read as well.
 *
 * It reads the whole game or nothing: any text it cannot read throws, and it never returns a game
 * replayed in part.
 *
 * @param {unknown} pgn The PGN of one game, such as `toPgn` writes it.
 * @returns {{ tags: Record<string, string>, fen: string, moves: string[], result: string,
 *   game: Chessboard }} The value of each tag by its name, such as `{ Event: 'Paris' }`; the FEN
 *   of the starting position, `STARTING_FEN` without a `FEN` tag; the moves in UCI, as the server
 *   stores them and `toPgn` takes them; the result, one of `PGN_RESULTS`: the game termination
 *   marker of the movetext, else the `Result` tag, else `*`; and the game once every move is
 *   played.
 * @throws {Error} `Invalid PGN: <reason>` for a value that is not a string, a text that holds no
 *   game, such as an empty text or one of comments only, a comment, a string or a variation never
 *   closed, a `}` or a `)` that closes nothing, an unexpected character, a malformed tag pair or a
 *   tag that appears twice, a `FEN` tag that `loadFen` refuses, a move that is malformed, illegal
 *   or ambiguous, with its number, such as `move 12... Nf6 is malformed, illegal or ambiguous`,
 *   a result that differs from the `Result` tag, and any text after the result, such as a second
 *   game.
 * @example
 * const { tags, moves, result, game } = parsePgn(
 *   '[White "Alice"]\n[Black "Bob"]\n\n1. f3 e5 2. g4 {Une erreur} Qh4# 0-1\n'
 * );
 * // tags: { White: 'Alice', Black: 'Bob' }
 * // moves: ['f2f3', 'e7e5', 'g2g4', 'd8h4'], result: '0-1', game.isOver: true
 * parsePgn('1. e4 e5 2. Ke3');
 * // throws Invalid PGN: move 2. Ke3 is malformed, illegal or ambiguous
 */
export function parsePgn(pgn) {
  if (typeof pgn !== 'string') throw invalidPgn({ reason: 'not a string' });
  const tokens = tokenizePgn(pgn);
  const hasGame = tokens.length > 0;
  if (!hasGame) throw invalidPgn({ reason: 'the text holds no game' });

  const { tags, movetextTokens } = readTagPairs(tokens);
  const game = loadStartingGame(tags[TAG_NAMES.fen]);
  const fen = toFen(game);
  const { moves, result: marker } = readMovetext({ game, tokens: movetextTokens });
  const result = getResult({ marker, resultTag: tags[TAG_NAMES.result] });
  return { tags, fen, moves, result, game };
}
