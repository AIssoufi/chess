import Chessboard from '../Chessboard.js';
import { getOpponent } from '../colors/utils.js';
import { STARTING_FEN } from '../fen/constants.js';
import { loadFen, toFen } from '../fen/utils.js';
import { LINE_END, PGN_RESULTS, PGN_TERMINATIONS, WINNING_RESULTS } from './constants.js';
import { wrapTokens, writeMoveTokens } from './movetext.js';
import { writeTagPairs } from './tags.js';

/**
 * Builds the game that the moves start from.
 *
 * @param {unknown} fen The FEN of the starting position, or `undefined` or `null` for the
 *   initial position.
 * @returns {Chessboard | null} The game, or `null` for a FEN that `loadFen` refuses.
 */
function loadStartingGame(fen) {
  const isInitialPosition = fen === undefined || fen === null;
  if (isInitialPosition) {
    const game = new Chessboard();
    game.initialize();
    return game;
  }
  try {
    return loadFen(fen);
  } catch {
    return null;
  }
}

/**
 * Tells whether a value is one of the values of a frozen table of constants.
 *
 * @param {object} params
 * @param {Readonly<Record<string, string>>} params.table The table, such as `PGN_RESULTS`.
 * @param {unknown} params.value The value.
 * @returns {boolean} true when the table holds the value.
 */
function isTableValue({ table, value }) {
  return Object.values(table).includes(value);
}

/**
 * Tells how the game ended: from the model when it is over, by checkmate, stalemate or a draw
 * rule, and from the parameters otherwise.
 *
 * @param {object} params
 * @param {Chessboard} params.game The game, once every move is played.
 * @param {unknown} [params.result] The result for a game that the model does not end.
 * @param {unknown} [params.termination] The termination for a game that the model does not end.
 * @returns {{ result: string, termination: string }} The values of the `Result` and `Termination`
 *   tags.
 */
function getEnding({ game, result, termination }) {
  if (game.isOver) {
    const isCheckmate = game.isCheckmate(game.currentColor);
    const winner = getOpponent(game.currentColor);
    const modelResult = isCheckmate ? WINNING_RESULTS[winner] : PGN_RESULTS.draw;
    return { result: modelResult, termination: PGN_TERMINATIONS.normal };
  }

  const isGivenResult = isTableValue({ table: PGN_RESULTS, value: result });
  const givenResult = isGivenResult ? result : PGN_RESULTS.unfinished;
  const isGivenTermination = isTableValue({ table: PGN_TERMINATIONS, value: termination });
  if (isGivenTermination) return { result: givenResult, termination };

  const isUnfinished = givenResult === PGN_RESULTS.unfinished;
  const defaultTermination = isUnfinished ? PGN_TERMINATIONS.unterminated : PGN_TERMINATIONS.normal;
  return { result: givenResult, termination: defaultTermination };
}

/**
 * Writes a game in the export format of PGN, the Portable Game Notation (section 8 of its
 * standard): the tag pairs, an empty line, the movetext, then an empty line, each line ended by a
 * newline.
 *
 * - The tag pairs: the Seven Tag Roster in its order, `Event`, `Site`, `Date`, `Round`, `White`,
 *   `Black` and `Result`, with `?`, `????.??.??` and `*` for an unknown value; then, in the ASCII
 *   order of their names, `BlackElo`, `FEN` and `SetUp` for a game that does not start from the
 *   initial position, `Termination`, `TimeControl` and `WhiteElo`, each one when it has a value.
 *   The writer escapes each backslash and quote of a value, puts a space in place of a newline or
 *   a tab, and cuts a value to the 255 characters of a string of PGN.
 * - The movetext: each move in English SAN, with a move number before every move of white and
 *   before a first move of black, such as `12...`, then the result, on lines of less than 80
 *   characters.
 *
 * The model tells how a game it ends ended: a checkmate wins, a stalemate and each draw rule draw,
 * all of them a `normal` termination, whatever `result` and `termination` say. The model knows
 * nothing of a resignation, a flag fall or an agreed draw: `result` and `termination` tell them,
 * and a game they leave out is unfinished, `*` and `unterminated`. A missing `termination` is
 * `normal` for a game with a result.
 *
 * @param {object | null} [params]
 * @param {string[]} [params.moves] The moves of the game in UCI, as the server stores them, such
 *   as `['e2e4', 'e7e5']`; none when missing.
 * @param {string} [params.fen] The FEN of the position the game started from, for a game that
 *   does not start from the initial position: it writes `SetUp` and `FEN`, unless it is the
 *   initial position with its counters. The initial position when missing.
 * @param {object} [params.tags] The values of the tags, each one ignored when it is not of its
 *   format.
 * @param {string} [params.tags.event] The name of the tournament or match.
 * @param {string} [params.tags.site] The place of the game.
 * @param {Date | string} [params.tags.date] The date the game started: a `Date`, written as its
 *   day in UTC, or a text in the format of the tag, such as `'1858.??.??'`.
 * @param {string | number} [params.tags.round] The round, or `-` where a round means nothing.
 * @param {string} [params.tags.white] The name of the player of white.
 * @param {string} [params.tags.black] The name of the player of black.
 * @param {string} [params.tags.timeControl] The time control in the format of the tag: `-`
 *   without a clock, seconds such as `600`, seconds and increment such as `180+2`, or periods
 *   such as `40/9000:3600`.
 * @param {number | string} [params.tags.whiteElo] The rating of white, a whole number, or `-`
 *   for an unrated player.
 * @param {number | string} [params.tags.blackElo] The rating of black, likewise.
 * @param {string} [params.result] The result of a game that the model does not end, one of
 *   `PGN_RESULTS`; `*` when missing.
 * @param {string} [params.termination] Why a game that the model does not end ended, one of
 *   `PGN_TERMINATIONS`, such as `time forfeit`.
 * @returns {string | null} The PGN, or `null` when `moves` is not an array, `fen` is not a FEN
 *   that `loadFen` reads, or a move is not well-formed UCI or not legal where it is played.
 * @example
 * toPgn({
 *   moves: ['f2f3', 'e7e5', 'g2g4', 'd8h4'],
 *   tags: { white: 'Alice', black: 'Bob', date: '2026.12.08' },
 * });
 * // [Event "?"]
 * // [Site "?"]
 * // [Date "2026.12.08"]
 * // [Round "?"]
 * // [White "Alice"]
 * // [Black "Bob"]
 * // [Result "0-1"]
 * // [Termination "normal"]
 * //
 * // 1. f3 e5 2. g4 Qh4# 0-1
 * //
 * toPgn({ moves: ['e2e4'], result: PGN_RESULTS.draw }); // ... [Result "1/2-1/2"] ...
 */
export function toPgn(params) {
  const { moves, fen, tags, result, termination } = params ?? {};
  const playedMoves = moves ?? [];
  if (!Array.isArray(playedMoves)) return null;
  const game = loadStartingGame(fen);
  if (!game) return null;

  const startingFen = toFen(game);
  const setUpFen = startingFen === STARTING_FEN ? null : startingFen;
  const moveTokens = writeMoveTokens({ game, moves: playedMoves });
  if (!moveTokens) return null;

  const ending = getEnding({ game, result, termination });
  const tagLines = writeTagPairs({ tags: tags ?? {}, ending, setUpFen });
  const movetextLines = wrapTokens([...moveTokens, ending.result]);
  return [...tagLines, '', ...movetextLines, ''].map((line) => `${line}${LINE_END}`).join('');
}
