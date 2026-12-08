import { describe, it, expect } from 'vitest';
import Chessboard from '../src/Chessboard.js';
import { STARTING_FEN } from '../src/fen/constants.js';
import { loadFen, toFen } from '../src/fen/utils.js';
import { PGN_RESULTS, PGN_TERMINATIONS, TAG_NAMES } from '../src/pgn/constants.js';
import { parsePgn } from '../src/pgn/reader.js';
import { toPgn } from '../src/pgn/utils.js';
import { playUci } from '../src/uci/utils.js';
import {
  AFTER_E4_FEN,
  FOOLS_MATE,
  IMMORTAL_GAME,
  OPERA_GAME,
  PROMOTION_FEN,
} from './helpers/pgn/constants.js';

/** The byte order mark that some Windows editors write at the start of a file. */
const BYTE_ORDER_MARK = String.fromCodePoint(0xfeff);

/** The position after 1. e4 e5 2. Nf3 Nc6, white to move: the start of a Ruy Lopez. */
const RUY_LOPEZ_FEN = 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3';

/** Knights on b1 and f3, both of which can reach d2. */
const TWO_KNIGHTS_FEN = '4k3/8/8/8/8/5N2/8/1N2K3 w - - 0 1';

/**
 * The games of the export tests, as `toPgn` takes them: each one must come back from its PGN
 * with the same moves, and write the same PGN again.
 */
const ROUND_TRIP_GAMES = Object.freeze([
  ['the Opera Game with its tags', { moves: OPERA_GAME.moves, tags: OPERA_GAME.tags }],
  ['the Immortal Game, on four lines', { moves: IMMORTAL_GAME.moves }],
  ["Fool's mate", { moves: FOOLS_MATE }],
  ['a mate of white', { moves: ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6', 'h5f7'] }],
  ['a stalemate', { fen: 'k7/8/8/1Q6/8/8/8/7K w - - 0 1', moves: ['b5b6'] }],
  ['a draw by insufficient material', { fen: '4k3/8/8/8/8/8/3q4/4K3 w - - 0 1', moves: ['e1d2'] }],
  ['a draw by the fifty-move rule', { fen: '4k3/8/8/8/8/8/8/R3K3 w - - 99 60', moves: ['a1a2'] }],
  [
    'a draw by repetition',
    { moves: ['g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1', 'f6g8'] },
  ],
  [
    'a mated position, without a move',
    { fen: 'rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3' },
  ],
  ['a stalemate position, without a move', { fen: 'k7/8/1Q6/8/8/8/8/7K b - - 0 1' }],
  ['a game that starts with black to move', { fen: AFTER_E4_FEN, moves: ['e7e5', 'g1f3'] }],
  ['a game numbered from its FEN', { fen: RUY_LOPEZ_FEN, moves: ['f1b5', 'a7a6'] }],
  ['a promotion', { fen: PROMOTION_FEN, moves: ['e7e8q'] }],
  [
    'the initial position with other move counters',
    { fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 7', moves: ['e2e4'] },
  ],
  ['an unfinished game', { moves: ['e2e4'] }],
  ['a game without a move', {}],
  ['a resignation', { moves: ['e2e4', 'e7e5'], result: PGN_RESULTS.blackWins }],
  ['an agreed draw', { moves: ['e2e4', 'e7e5'], result: PGN_RESULTS.draw }],
  [
    'a flag fall',
    {
      moves: ['e2e4', 'e7e5'],
      result: PGN_RESULTS.whiteWins,
      termination: PGN_TERMINATIONS.timeForfeit,
    },
  ],
  [
    'an abandoned game',
    { moves: ['e2e4'], result: PGN_RESULTS.unfinished, termination: PGN_TERMINATIONS.abandoned },
  ],
  [
    'a movetext wrapped before a move that would not fit',
    {
      moves:
        'a2a3 h7h5 g1h3 b8c6 b2b4 g8h6 h3g5 h5h4 g5e4 c6b8 e4g3 h4h3 d2d3 f7f5 c1d2 b8a6'.split(
          ' '
        ),
    },
  ],
  [
    'every tag, with quotes and backslashes',
    {
      fen: AFTER_E4_FEN,
      moves: ['c7c5'],
      tags: {
        event: 'Le "Fou" de C:\\echecs\\',
        site: 'https://example.com',
        date: '2026.12.08',
        round: '-',
        white: 'Alice',
        black: 'Bob',
        timeControl: '180+2',
        whiteElo: 1500,
        blackElo: '-',
      },
    },
  ],
]);

/** Replays UCI moves from a FEN, or from the initial position, and returns the game. */
function playMoves({ fen, moves = [] }) {
  const game = fen === undefined ? new Chessboard() : loadFen(fen);
  if (fen === undefined) game.initialize();
  for (const uci of moves) expect(playUci({ game, uci })).not.toBeNull();
  return game;
}

/** Turns what `parsePgn` returns into the parameters of `toPgn`. */
function toPgnParams({ tags, fen, moves, result }) {
  const tagEntries = Object.entries(TAG_NAMES).map(([key, name]) => [key, tags[name]]);
  const termination = tags[TAG_NAMES.termination];
  return { moves, fen, result, termination, tags: Object.fromEntries(tagEntries) };
}

/** Returns the message of the error that a call throws, or fails when it throws none. */
function getErrorMessage(call) {
  try {
    call();
  } catch (error) {
    expect(error).toBeInstanceOf(Error);
    return error.message;
  }
  throw new Error('The call threw no error');
}

describe('parsePgn round trip', () => {
  it.each(ROUND_TRIP_GAMES)('reads %s back, then writes the same PGN', (_label, params) => {
    const pgn = toPgn(params);

    const read = parsePgn(pgn);

    expect(read.moves).toEqual(params.moves ?? []);
    expect(toFen(read.game)).toBe(toFen(playMoves(params)));
    expect(toPgn(toPgnParams(read))).toBe(pgn);
  });

  it('reads the tags, the starting position and the result of the Opera Game', () => {
    const read = parsePgn(toPgn({ moves: OPERA_GAME.moves, tags: OPERA_GAME.tags }));

    expect(read.tags).toEqual({
      Event: 'Paris',
      Site: 'Paris FRA',
      Date: '1858.??.??',
      Round: '?',
      White: 'Paul Morphy',
      Black: 'Duke Karl / Count Isouard',
      Result: '1-0',
      Termination: 'normal',
    });
    expect(read.fen).toBe(STARTING_FEN);
    expect(read.result).toBe(PGN_RESULTS.whiteWins);
    expect(read.game).toBeInstanceOf(Chessboard);
    expect(read.game.isCheckmate('black')).toBe(true);
  });

  it('reads the starting position of the FEN tag', () => {
    const read = parsePgn(toPgn({ fen: AFTER_E4_FEN, moves: ['e7e5'] }));

    expect(read.fen).toBe(AFTER_E4_FEN);
    expect(read.tags.SetUp).toBe('1');
  });
});

describe('parsePgn of a PGN written by another program', () => {
  /** A Ruy Lopez from a set-up position, with every kind of annotation and Windows line ends. */
  const ANNOTATED_PGN = [
    '[Event "Rated blitz game"]',
    '[Site "https://example.org/abc"]',
    '[Date "2026.12.08"]',
    '[White "Alice"]',
    '[Black "Bob"]',
    '[Result "1-0"]',
    '[SetUp "1"]',
    `[FEN "${RUY_LOPEZ_FEN}"]`,
    '[ECO "C60"]',
    '',
    '{Une ouverture espagnole, très jouée.} 3. Bb5 $1 a6 (3... Nf6 4. O-O (4. d3 {calme})',
    '4... Nxe4) 4. Ba4!? Nf6 ; un commentaire de ligne, avec ( et {',
    '5. O-O Be7?! 6. Re1 b5 7. Bb3 d6 8. c3 O-O $14 {Fin de la théorie.} 1-0',
    '',
  ].join('\r\n');

  const ANNOTATED_MOVES = Object.freeze(
    'f1b5 a7a6 b5a4 g8f6 e1g1 f8e7 f1e1 b7b5 a4b3 d7d6 c2c3 e8g8'.split(' ')
  );

  it('reads the moves, skipping comments, glyphs, annotations and variations', () => {
    const read = parsePgn(ANNOTATED_PGN);

    expect(read.moves).toEqual(ANNOTATED_MOVES);
    expect(read.result).toBe(PGN_RESULTS.whiteWins);
    expect(read.fen).toBe(RUY_LOPEZ_FEN);
    expect(toFen(read.game)).toBe(toFen(playMoves({ fen: RUY_LOPEZ_FEN, moves: ANNOTATED_MOVES })));
  });

  it('keeps every tag, those that toPgn does not write included', () => {
    expect(parsePgn(ANNOTATED_PGN).tags).toEqual({
      Event: 'Rated blitz game',
      Site: 'https://example.org/abc',
      Date: '2026.12.08',
      White: 'Alice',
      Black: 'Bob',
      Result: '1-0',
      SetUp: '1',
      FEN: RUY_LOPEZ_FEN,
      ECO: 'C60',
    });
  });

  it.each([
    ['Unix line ends', '\n'],
    ['Windows line ends', '\r\n'],
    ['old Mac OS line ends', '\r'],
  ])('reads a PGN with %s', (_label, lineEnd) => {
    const pgn = toPgn({ moves: OPERA_GAME.moves, tags: OPERA_GAME.tags });

    const read = parsePgn(pgn.replaceAll('\n', lineEnd));

    expect(read.moves).toEqual(OPERA_GAME.moves);
    expect(read.tags.White).toBe('Paul Morphy');
  });

  it('reads a PGN that starts with a byte order mark', () => {
    const read = parsePgn(`${BYTE_ORDER_MARK}[Event "Paris"]\n\n1. e4 *`);

    expect(read.tags).toEqual({ Event: 'Paris' });
    expect(read.moves).toEqual(['e2e4']);
  });

  it.each([
    ['moves without move numbers', 'e4 e5 Nf3 *'],
    ['move numbers glued to their moves', '1.e4 e5 2.Nf3 *'],
    ['move numbers before the moves of black', '1. e4 1... e5 2. Nf3 *'],
    ['suffix annotations apart from their moves', '1. e4 ! e5 ?! 2. Nf3 !! *'],
    ['numeric annotation glyphs', '1. e4 $1 e5 $2 $14 2. Nf3 $0 *'],
    ['castling and check signs that nothing checks', '1. e4+ e5# 2. Nf3 *'],
    ['a line that starts with %', '1. e4 e5\n% an escaped line ( {\n2. Nf3 *'],
    ['a comment that holds a parenthesis', '1. e4 {(} e5 {)} 2. Nf3 *'],
    ['a comment over several lines', '1. e4 {one\ntwo\n} e5 2. Nf3 *'],
    ['a line comment that holds a brace', '1. e4 ; } {\ne5 2. Nf3 *'],
    ['a line comment ended by \\r\\n', '1. e4 ; a comment\r\ne5 2. Nf3 *'],
    ['a line comment ended by \\r', '1. e4 ; a comment\re5 2. Nf3 *'],
    ['a line that starts with % after \\r\\n', '1. e4 e5\r\n% escaped {\r\n2. Nf3 *'],
    ['a line that starts with % after \\r', '1. e4 e5\r% escaped {\r2. Nf3 *'],
    ['a line comment at the end of the text', '1. e4 e5 2. Nf3 * ; the end'],
    ['nested variations', '1. e4 (1. d4 d5 (1... Nf6 2. c4 (2. Nf3))) e5 2. Nf3 *'],
    ['a variation that holds a result', '1. e4 (1. d4 1-0) e5 2. Nf3 *'],
    ['tag pairs on one line', '[Event "a"] [Site "b"] 1. e4 e5 2. Nf3 *'],
    ['spaces inside a tag pair', '[ Event   "a" ]\n1. e4 e5 2. Nf3 *'],
  ])('reads %s', (_label, pgn) => {
    expect(parsePgn(pgn).moves).toEqual(['e2e4', 'e7e5', 'g1f3']);
  });

  it('reads a game whose first move is black, numbered with three periods', () => {
    const read = parsePgn(`[FEN "${AFTER_E4_FEN}"]\n\n1... e5 2. Nf3 Nc6 *`);

    expect(read.moves).toEqual(['e7e5', 'g1f3', 'b8c6']);
  });

  it('reads a promotion written without =, with castlings written with zeros', () => {
    const fen = 'r3k3/6P1/8/8/8/8/8/4K2R w Kq - 0 1';
    const read = parsePgn(`[FEN "${fen}"]\n\n1. 0-0 0-0-0 2. g8Q *`);

    expect(read.moves).toEqual(['e1g1', 'e8c8', 'g7g8q']);
  });
});

describe('parsePgn tags', () => {
  it('unescapes the quotes and the backslashes of a value', () => {
    const read = parsePgn('[Event "Le \\"Fou\\" de C:\\\\echecs\\\\"]');

    expect(read.tags.Event).toBe('Le "Fou" de C:\\echecs\\');
  });

  it('reads an empty value, and names of letters, digits and underscores', () => {
    expect(parsePgn('[Event ""] [Board_2 "3"]').tags).toEqual({ Event: '', Board_2: '3' });
  });

  it('reads a tag named after a property of every object as a tag of its own', () => {
    const { tags } = parsePgn('[constructor "x"] [toString "y"] *');

    expect(tags).toEqual({ constructor: 'x', toString: 'y' });
    expect(Object.getPrototypeOf(tags)).toBe(Object.prototype);
  });

  it('refuses a tag named __proto__, since a tag name starts with a letter or a digit', () => {
    expect(() => parsePgn('[__proto__ "x"] *')).toThrow('Invalid PGN: unexpected character "_"');
  });

  it('reads a game of tags only, without a movetext', () => {
    const read = parsePgn('[Event "Paris"]\n[Result "1/2-1/2"]\n');

    expect(read.moves).toEqual([]);
    expect(read.result).toBe(PGN_RESULTS.draw);
    expect(read.fen).toBe(STARTING_FEN);
  });
});

describe('parsePgn result', () => {
  it.each([
    ['the marker that agrees with the Result tag', '[Result "0-1"] 1. e4 0-1', '0-1'],
    ['the marker without a Result tag', '1. e4 1/2-1/2', '1/2-1/2'],
    ['the marker when the Result tag holds no result', '[Result "?"] 1. e4 1-0', '1-0'],
    ['the Result tag without a marker', '[Result "1-0"] 1. e4', '1-0'],
    ['* without a marker nor a Result tag', '1. e4', '*'],
    ['* when the Result tag holds no result', '[Result "won"] 1. e4', '*'],
    ['the * marker', '1. e4 *', '*'],
  ])('gives %s', (_label, pgn, result) => {
    expect(parsePgn(pgn).result).toBe(result);
  });

  it('refuses a marker that differs from the Result tag', () => {
    expect(() => parsePgn('[Result "0-1"]\n\n1. e4 1-0')).toThrow(
      'Invalid PGN: the result 1-0 differs from the Result tag 0-1'
    );
  });
});

describe('parsePgn of malformed input', () => {
  it.each([[undefined], [null], [42], [{}], [['1. e4']], [true]])(
    'refuses the value %j, which is not a string',
    (pgn) => {
      expect(() => parsePgn(pgn)).toThrow('Invalid PGN: not a string');
    }
  );

  it.each([[''], ['   \n\t'], ['\r\n'], ['{only a comment}'], ['; a line comment'], ['% escaped']])(
    'refuses %j, which holds no game',
    (pgn) => {
      expect(() => parsePgn(pgn)).toThrow('Invalid PGN: the text holds no game');
    }
  );

  it('refuses a byte order mark alone', () => {
    expect(() => parsePgn(BYTE_ORDER_MARK)).toThrow('Invalid PGN: the text holds no game');
  });

  it.each([
    ['a comment never closed', '1. e4 {a comment', 'a comment opened by { is never closed'],
    ['a } that closes nothing', '1. e4 } e5', 'a } closes no comment'],
    ['a string never closed', '[Event "Paris]\n1. e4', 'a string is never closed on its line'],
    ['a string over two lines', '[Event "Pa\nris"]', 'a string is never closed on its line'],
    ['a string over a \\r\\n', '[Event "Pa\r\nris"]', 'a string is never closed on its line'],
    ['a string over a \\r', '[Event "Pa\rris"]', 'a string is never closed on its line'],
    ['a line end escaped in a string', '[Event "Pa\\\nris"]', 'a string is never closed'],
    ['a variation never closed', '1. e4 (1. d4 e5', 'a variation opened by ( is never closed'],
    ['a nested variation never closed', '1. e4 ((1. d4) e5 *', 'a variation opened by ('],
    ['a ) that closes nothing', '1. e4 ) e5', 'a ) closes no variation'],
    ['a ) after a closed variation', '1. e4 (1. d4)) e5', 'a ) closes no variation'],
    ['an unexpected character', '1. e4 @ e5', 'unexpected character "@"'],
    ['a % inside a line', '1. e4 % e5', 'unexpected character "%"'],
    ['a $ without a number', '1. e4 $ e5', 'unexpected character "$"'],
    ['a null move', '1. e4 -- 2. d4', 'unexpected character "-"'],
    [
      'a character outside the Basic Multilingual Plane',
      `1. e4 ${String.fromCodePoint(0x1f600)}`,
      `unexpected character "${String.fromCodePoint(0x1f600)}"`,
    ],
  ])('refuses %s', (_label, pgn, reason) => {
    expect(getErrorMessage(() => parsePgn(pgn))).toContain(`Invalid PGN: ${reason}`);
  });

  it.each([
    ['a tag pair without its ]', '[Event "Paris"\n1. e4', 'tag pair 1 is malformed'],
    ['a tag pair without a value', '[Event]', 'tag pair 1 is malformed'],
    ['a value that is not a string', '[Event Paris]', 'tag pair 1 is malformed'],
    ['a name that is a string', '["Event" "Paris"]', 'tag pair 1 is malformed'],
    ['a name with a hyphen', '[Ev-ent "Paris"]', 'tag pair 1 is malformed'],
    ['a [ alone', '[', 'tag pair 1 is malformed'],
    ['a malformed second tag pair', '[Event "a"]\n[Site]', 'tag pair 2 is malformed'],
    ['a tag that appears twice', '[Event "a"]\n[Event "b"]', 'the tag Event appears twice'],
  ])('refuses %s', (_label, pgn, reason) => {
    expect(() => parsePgn(pgn)).toThrow(`Invalid PGN: ${reason}`);
  });

  it.each([
    ['not a FEN', 'not a fen'],
    ['empty', ''],
    ['a FEN without a king', '8/8/8/8/8/8/8/8 w - - 0 1'],
  ])('refuses a FEN tag that is %s, with the reason of loadFen', (_label, fen) => {
    let thrown = null;
    try {
      parsePgn(`[FEN "${fen}"]\n\n1. e4 *`);
    } catch (error) {
      thrown = error;
    }

    expect(thrown.message).toMatch(/^Invalid PGN: the FEN tag does not load \(Invalid FEN ".*"/);
    expect(thrown.cause).toBeInstanceOf(Error);
    expect(thrown.message).toContain(thrown.cause.message);
  });

  it.each([
    ['an illegal move of white', '1. e4 e5 2. Ke3', 'move 2. Ke3'],
    ['an illegal move of black', '1. e4 e5 2. Nf3 Nf3', 'move 2... Nf3'],
    ['an ambiguous move', `[FEN "${TWO_KNIGHTS_FEN}"]\n\n1. Nd2 *`, 'move 1. Nd2'],
    ['a move in French SAN', '1. e4 e5 2. Cf3', 'move 2. Cf3'],
    ['a move after a checkmate', '1. f3 e5 2. g4 Qh4# 3. e4', 'move 3. e4'],
    [
      'a move numbered from the FEN',
      `[FEN "${RUY_LOPEZ_FEN}"]\n\n3. Bb5 a6 4. Bxa6 Bxa6`,
      'move 4... Bxa6',
    ],
  ])('refuses %s, with its number', (_label, pgn, move) => {
    expect(getErrorMessage(() => parsePgn(pgn))).toMatch(
      new RegExp(
        `^Invalid PGN: ${move.replaceAll('.', '\\.')}.* is malformed, illegal or ambiguous$`
      )
    );
  });

  it('refuses the Opera Game with its last move spoiled, rather than return the others', () => {
    const pgn = toPgn({ moves: OPERA_GAME.moves, tags: OPERA_GAME.tags });

    expect(() => parsePgn(pgn.replace('Rd8#', 'Rd9#'))).toThrow(
      'Invalid PGN: move 17. Rd9# is malformed, illegal or ambiguous'
    );
  });

  it.each([
    ['a string in the movetext', '1. e4 "e5"', 'unexpected "e5" in the movetext'],
    ['a tag pair after a move', '1. e4 [Event "a"] e5', 'unexpected [ in the movetext'],
    ['a ] in the movetext', '1. e4 ] e5', 'unexpected ] in the movetext'],
    ['a move after the result', '1. e4 1-0 e5', 'e5 follows the result 1-0'],
    ['two results', '1. e4 1-0 0-1', '0-1 follows the result 1-0'],
    [
      'a second game',
      '[Event "a"]\n\n1. e4 1-0\n\n[Event "b"]\n\n1. d4 0-1\n',
      '[ follows the result 1-0',
    ],
  ])('refuses %s', (_label, pgn, reason) => {
    expect(() => parsePgn(pgn)).toThrow(`Invalid PGN: ${reason}`);
  });
});
