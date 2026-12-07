import { describe, it, expect } from 'vitest';
import Chessboard from '../src/Chessboard.js';
import { DRAW_REASONS } from '../src/draws/constants.js';
import { MIN_FIELD_COUNT, STARTING_FEN } from '../src/fen/constants.js';
import { loadFen, toFen } from '../src/fen/utils.js';
import { PERFT_POSITIONS } from './helpers/perft/constants.js';

const CASTLING_FEN = 'r3k2r/8/8/8/8/8/8/R3K2R';

describe('loadFen', () => {
  it('builds the starting position of the model, clocks included or not', () => {
    const initialGame = new Chessboard();
    initialGame.initialize();

    for (const fen of [STARTING_FEN, 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -']) {
      const game = loadFen(fen);
      expect(game.board).toEqual(initialGame.board);
      expect(game.currentColor).toBe('white');
      expect(game.enPassantSquare).toBeNull();
      expect(game.promotionSquare).toBeNull();
      expect(game.halfMoveClock).toBe(initialGame.halfMoveClock);
      expect(game.fullMoveNumber).toBe(initialGame.fullMoveNumber);
      expect(game.positionCounts).toEqual(initialGame.positionCounts);
      expect(game.isOver).toBe(false);
    }
  });

  it('reads the side to move and the en passant square', () => {
    const game = loadFen('rnbqkbnr/ppp1pppp/8/8/3pP3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 3');

    expect(game.currentColor).toBe('black');
    expect(game.enPassantSquare).toBe('e3');
    expect(game.getMoves('d4')).toContain('e3');
  });

  it('reads the halfmove clock and the fullmove number, which then go on counting', () => {
    const game = loadFen(`${CASTLING_FEN} b KQkq - 7 31`);

    expect(game.halfMoveClock).toBe(7);
    expect(game.fullMoveNumber).toBe(31);
    game.move({ from: 'a8', to: 'a7' });
    expect(game.halfMoveClock).toBe(8);
    expect(game.fullMoveNumber).toBe(32);
  });

  it.each([
    ['no move counter', `${CASTLING_FEN} w KQkq -`, { halfMoveClock: 0, fullMoveNumber: 1 }],
    [
      'the halfmove clock alone',
      `${CASTLING_FEN} w KQkq - 12`,
      { halfMoveClock: 12, fullMoveNumber: 1 },
    ],
  ])('gives the default of each move counter a FEN with %s leaves out', (_label, fen, counters) => {
    expect(loadFen(fen)).toMatchObject(counters);
  });

  it('reads move counters up to the largest exact integer', () => {
    const largest = Number.MAX_SAFE_INTEGER;

    expect(loadFen(`${CASTLING_FEN} w - - ${largest} ${largest}`)).toMatchObject({
      halfMoveClock: largest,
      fullMoveNumber: largest,
    });
  });

  it('marks as moved every pawn off its starting squares, and no other piece', () => {
    const game = loadFen('4k3/1P6/8/8/8/2N5/1p2P3/4K3 w - -');

    expect(game.getPiece('e2').hasMoved).toBe(false);
    expect(game.getPiece('b2').hasMoved).toBe(true);
    expect(game.getPiece('b7').hasMoved).toBe(true);
    expect(game.getPiece('c3').hasMoved).toBe(false);
  });

  it('leaves unmoved only the kings and rooks of the castling rights', () => {
    const game = loadFen(`${CASTLING_FEN} w Kq -`);

    expect(game.getPiece('e1').hasMoved).toBe(false);
    expect(game.getPiece('h1').hasMoved).toBe(false);
    expect(game.getPiece('a1').hasMoved).toBe(true);
    expect(game.getPiece('e8').hasMoved).toBe(false);
    expect(game.getPiece('a8').hasMoved).toBe(false);
    expect(game.getPiece('h8').hasMoved).toBe(true);
    expect(game.getMoves('e1')).toContain('g1');
    expect(game.getMoves('e1')).not.toContain('c1');
  });

  it('marks every king and rook as moved without castling rights', () => {
    const game = loadFen(`${CASTLING_FEN} w - -`);

    for (const square of ['a1', 'e1', 'h1', 'a8', 'e8', 'h8']) {
      expect(game.getPiece(square).hasMoved).toBe(true);
    }
  });

  it('ignores the spaces around and between the fields', () => {
    const game = loadFen(`  ${CASTLING_FEN}   b   KQkq   -  `);

    expect(game.currentColor).toBe('black');
    expect(game.board.size).toBe(6);
  });

  it.each([
    [undefined, 'not a string'],
    [null, 'not a string'],
    [42, 'not a string'],
    ['', '1 fields'],
    ['   ', '1 fields'],
    [`${CASTLING_FEN} w KQkq`, '3 fields'],
    [`${CASTLING_FEN} w KQkq - 0 1 extra`, '7 fields'],
    ['8/8/8/8/8/8/4k2K w - -', '7 ranks instead of 8'],
    ['4k3/8/8/8/8/8/8/4K3/8 w - -', '9 ranks instead of 8'],
    ['4k3/8/8/8/8/8/8/4K2 w - -', 'rank 1 holds 7 squares'],
    ['4k3/8/8/8/8/8/8/54K w - -', 'rank 1 is too long'],
    ['4k3/8/8/8/8/8/8/4K4 w - -', 'rank 1 holds 9 squares'],
    ['4k3/8/8/8/8/8/8/4K2X w - -', 'unknown piece "X"'],
    ['4k3/8/8/8/8/8/8/4K203 w - -', 'unknown piece "0"'],
    ['4k2P/8/8/8/8/8/8/4K3 w - -', 'pawn on rank 8'],
    ['4k3/8/8/8/8/8/8/p3K3 w - -', 'pawn on rank 1'],
    ['8/8/8/8/8/8/8/4K3 w - -', '0 black kings'],
    ['4k3/8/8/8/8/8/8/3KK3 w - -', '2 white kings'],
    [`${CASTLING_FEN} x KQkq -`, 'bad side to move "x"'],
    [`${CASTLING_FEN} W KQkq -`, 'bad side to move "W"'],
    [`${CASTLING_FEN} toString KQkq -`, 'bad side to move "toString"'],
    [`${CASTLING_FEN} __proto__ KQkq -`, 'bad side to move "__proto__"'],
    [`${CASTLING_FEN} w qk -`, 'bad castling rights "qk"'],
    [`${CASTLING_FEN} w KK -`, 'bad castling rights "KK"'],
    [`${CASTLING_FEN} w K- -`, 'bad castling rights "K-"'],
    ['r3k2r/8/8/8/8/8/8/R3K3 w K -', 'castling right "K" without its king and rook'],
    ['r3k2r/8/8/8/8/8/8/R2K3R w Q -', 'castling right "Q" without its king and rook'],
    ['r3k2R/8/8/8/8/8/8/R3K3 w k -', 'castling right "k" without its king and rook'],
    [`${CASTLING_FEN} w - e9`, 'bad en passant square "e9"'],
    [`${CASTLING_FEN} w - e3`, 'bad en passant square "e3"'],
    [`${CASTLING_FEN} b - e6`, 'bad en passant square "e6"'],
    [`${CASTLING_FEN} w - e6`, 'no pawn to capture en passant on "e6"'],
    ['4k3/8/8/4P3/8/8/8/4K3 w - e6', 'no pawn to capture en passant on "e6"'],
    [`${CASTLING_FEN} w - - -1 1`, 'bad halfmove clock "-1"'],
    [`${CASTLING_FEN} w - - x 1`, 'bad halfmove clock "x"'],
    [`${CASTLING_FEN} w - - 1.5 1`, 'bad halfmove clock "1.5"'],
    [`${CASTLING_FEN} w - - 1e2 1`, 'bad halfmove clock "1e2"'],
    [`${CASTLING_FEN} w - - 07 1`, 'bad halfmove clock "07"'],
    [`${CASTLING_FEN} w - - +7 1`, 'bad halfmove clock "+7"'],
    [`${CASTLING_FEN} w - - 99999999999999999999 1`, 'bad halfmove clock "99999999999999999999"'],
    [`${CASTLING_FEN} w - - 9007199254740992 1`, 'bad halfmove clock "9007199254740992"'],
    [`${CASTLING_FEN} w - - x`, 'bad halfmove clock "x"'],
    [`${CASTLING_FEN} w - - 0 0`, 'bad fullmove number "0"'],
    [`${CASTLING_FEN} w - - 0 -1`, 'bad fullmove number "-1"'],
    [`${CASTLING_FEN} w - - 0 x`, 'bad fullmove number "x"'],
    [`${CASTLING_FEN} w - - 0 1.5`, 'bad fullmove number "1.5"'],
    [`${CASTLING_FEN} w - - 0 01`, 'bad fullmove number "01"'],
    [`${CASTLING_FEN} w - - 0 99999999999999999999`, 'bad fullmove number "99999999999999999999"'],
    [`${CASTLING_FEN} w - - 0 9007199254740992`, 'bad fullmove number "9007199254740992"'],
  ])('refuses %j: %s', (fen, reason) => {
    expect(() => loadFen(fen)).toThrow(reason);
  });
});

/** Both knights of each side leave and come back: four half-moves that repeat the position. */
const KNIGHT_ROUND_TRIP = Object.freeze(['g1-f3', 'g8-f6', 'f3-g1', 'f6-g8']);

/** A white rook and both kings, enough material to mate. */
const LONE_ROOK_PLACEMENT = '4k3/8/8/8/8/8/8/R3K3';

/** The lone rook position, one half-move short of the fifty-move rule. */
const LAST_HALF_MOVE_FEN = `${LONE_ROOK_PLACEMENT} w - - 99 80`;

/** The lone rook position, once the fifty-move rule ends the game. */
const FIFTY_MOVE_RULE_FEN = `${LONE_ROOK_PLACEMENT} w - - 100 80`;

/**
 * Plays a move written as `'from-to'`, or `'from-to=type'` for a promotion, such as
 * `'b7-b8=queen'`.
 *
 * @param {object} params
 * @param {Chessboard} params.game The game, changed in place.
 * @param {string} params.move The move.
 * @returns {object | null} What `move` returned.
 */
function playMove({ game, move }) {
  const [squares, promotionType] = move.split('=');
  const [from, to] = squares.split('-');
  const result = game.move({ from, to });
  if (promotionType) game.promote({ position: to, type: promotionType });
  return result;
}

/**
 * Lists the moves that `getMoves` gives the pieces of the side to move, in the order of their
 * squares, so that two games in the same position give the same list.
 *
 * @param {Chessboard} game The game.
 * @returns {Array<{ from: string, to: string }>} The moves.
 */
function listLegalMoves(game) {
  const ownSquares = [...game.board.entries()]
    .filter(([, piece]) => piece.color === game.currentColor)
    .map(([square]) => square)
    .sort();
  return ownSquares.flatMap((from) =>
    game
      .getMoves(from)
      .sort()
      .map((to) => ({ from, to }))
  );
}

describe('a loaded game', () => {
  it('counts its position once, so that two more occurrences end the game', () => {
    const game = loadFen(STARTING_FEN);

    expect(game.positionCounts.get(game.positionKey)).toBe(1);
    for (const move of [...KNIGHT_ROUND_TRIP, ...KNIGHT_ROUND_TRIP]) playMove({ game, move });
    expect(game.getDrawReason()).toBe(DRAW_REASONS.threefoldRepetition);
    expect(game.isOver).toBe(true);
  });

  it('ends on the fifty-move rule after its loaded halfmove clock', () => {
    const game = loadFen(LAST_HALF_MOVE_FEN);

    expect(game.isOver).toBe(false);
    game.move({ from: 'a1', to: 'a2' });
    expect(game.getDrawReason()).toBe(DRAW_REASONS.fiftyMoveRule);
    expect(game.isOver).toBe(true);
  });

  it.each([
    ['a checkmate', 'rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3', null],
    ['a stalemate', '7k/8/6Q1/8/8/8/8/4K3 b - - 1 60', null],
    ['two lone kings', '4k3/8/8/8/8/8/8/4K3 w - - 0 70', DRAW_REASONS.insufficientMaterial],
    ['a fifty-move count', FIFTY_MOVE_RULE_FEN, DRAW_REASONS.fiftyMoveRule],
  ])('is over at once in %s, and refuses every move', (_label, fen, drawReason) => {
    const game = loadFen(fen);

    expect(game.isOver).toBe(true);
    expect(game.getDrawReason()).toBe(drawReason);
    for (const move of listLegalMoves(game)) expect(game.move(move)).toBeNull();
  });
});

/** The position after 1. e4, with the en passant square that no pawn of black can take. */
const AFTER_E4_FEN = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1';

/** The same position written without its en passant square, as some writers do. */
const AFTER_E4_WITHOUT_EN_PASSANT_FEN =
  'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq - 0 1';

/** The move counters that `toFen` writes for a FEN that leaves them out. */
const DEFAULT_MOVE_COUNTERS = '0 1';

/**
 * Starts a game in the starting position, as the page does.
 *
 * @returns {Chessboard} The game.
 */
function startNewGame() {
  const game = new Chessboard();
  game.initialize();
  return game;
}

/**
 * Gives a FEN the move counters that `toFen` writes when it leaves them out.
 *
 * @param {string} fen The FEN, with or without its move counters.
 * @returns {string} The FEN with its move counters.
 */
function withMoveCounters(fen) {
  const hasMoveCounters = fen.split(' ').length > MIN_FIELD_COUNT;
  return hasMoveCounters ? fen : `${fen} ${DEFAULT_MOVE_COUNTERS}`;
}

/**
 * Checks that a game read back from a FEN plays on like the game the FEN was written from: the
 * same FEN, the same legal moves, the same position for the repetition rule and the same end.
 *
 * @param {object} params
 * @param {Chessboard} params.game The game the FEN was written from.
 * @param {Chessboard} params.readBack The game read back from that FEN.
 */
function expectSamePlay({ game, readBack }) {
  expect(toFen(readBack)).toBe(toFen(game));
  expect(listLegalMoves(readBack)).toEqual(listLegalMoves(game));
  expect(readBack.positionKey).toBe(game.positionKey);
  expect(readBack.isOver).toBe(game.isOver);
  expect(readBack.getDrawReason()).toBe(game.getDrawReason());
}

describe('toFen', () => {
  it('writes the starting position of a new game', () => {
    expect(toFen(startNewGame())).toBe(STARTING_FEN);
  });

  it('writes the side to move, the en passant square and the move counters after each move', () => {
    const game = startNewGame();
    const fens = ['e2-e4', 'c7-c5', 'g1-f3'].map((move) => {
      playMove({ game, move });
      return toFen(game);
    });

    expect(fens).toEqual([
      AFTER_E4_FEN,
      'rnbqkbnr/pp1ppppp/8/2p5/4P3/8/PPPP1PPP/RNBQKBNR w KQkq c6 0 2',
      'rnbqkbnr/pp1ppppp/8/2p5/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2',
    ]);
  });

  it('writes no FEN while a promotion is pending, and the FEN once it is done', () => {
    const game = loadFen('4k3/1P6/8/8/8/8/8/4K3 w - - 0 40');

    game.move({ from: 'b7', to: 'b8' });
    expect(toFen(game)).toBeNull();
    game.promote({ position: 'b8', type: 'queen' });
    expect(toFen(game)).toBe('1Q2k3/8/8/8/8/8/8/4K3 b - - 0 40');
  });

  it('writes the empty board of a game that was never initialized', () => {
    expect(toFen(new Chessboard())).toBe('8/8/8/8/8/8/8/8 w - - 0 1');
  });

  it.each([
    ['no move counter', `${CASTLING_FEN} w KQkq -`, `${CASTLING_FEN} w KQkq - 0 1`],
    ['the halfmove clock alone', `${CASTLING_FEN} w KQkq - 12`, `${CASTLING_FEN} w KQkq - 12 1`],
    ['extra spaces', `  ${CASTLING_FEN}   b  KQkq  -  3   9 `, `${CASTLING_FEN} b KQkq - 3 9`],
  ])('writes back a FEN with %s in the full form', (_label, fen, writtenFen) => {
    expect(toFen(loadFen(fen))).toBe(writtenFen);
  });

  it.each([undefined, null, 42, STARTING_FEN, {}, { board: new Map(), promotionSquare: null }])(
    'writes no FEN for %j, which is not a game',
    (value) => {
      expect(toFen(value)).toBeNull();
    }
  );

  it('reads a two-square step with or without its en passant square as the same position', () => {
    const withSquare = loadFen(AFTER_E4_FEN);
    const withoutSquare = loadFen(AFTER_E4_WITHOUT_EN_PASSANT_FEN);

    expect(withSquare.enPassantSquare).toBe('e3');
    expect(withoutSquare.enPassantSquare).toBeNull();
    expect(withSquare.positionKey).toBe(withoutSquare.positionKey);
    expect(listLegalMoves(withSquare)).toEqual(listLegalMoves(withoutSquare));
  });
});

/**
 * Games played from the starting position or from a FEN: the moves played, the FEN of the
 * position they reach, and moves to play on from there.
 */
const PLAYED_GAMES = Object.freeze([
  {
    name: 'a two-square step that no pawn can take',
    moves: ['e2-e4'],
    fen: AFTER_E4_FEN,
    nextMoves: ['c7-c5', 'g1-f3'],
  },
  {
    name: 'a two-square step that a pawn can take',
    moves: ['e2-e4', 'g8-f6', 'e4-e5', 'd7-d5'],
    fen: 'rnbqkb1r/ppp1pppp/5n2/3pP3/8/8/PPPP1PPP/RNBQKBNR w KQkq d6 0 3',
    nextMoves: ['e5-d6', 'c7-d6'],
  },
  {
    name: 'an en passant capture',
    moves: ['e2-e4', 'g8-f6', 'e4-e5', 'd7-d5', 'e5-d6'],
    fen: 'rnbqkb1r/ppp1pppp/3P1n2/8/8/8/PPPP1PPP/RNBQKBNR b KQkq - 0 3',
    nextMoves: ['c7-d6', 'd2-d4'],
  },
  {
    name: 'castling',
    moves: ['e2-e4', 'e7-e5', 'g1-f3', 'b8-c6', 'f1-c4', 'g8-f6', 'e1-g1'],
    fen: 'r1bqkb1r/pppp1ppp/2n2n2/4p3/2B1P3/5N2/PPPP1PPP/RNBQ1RK1 b kq - 5 4',
    nextMoves: ['f8-c5', 'd2-d3', 'e8-g8'],
  },
  {
    name: 'a rook that leaves its corner and comes back',
    startingFen: `${CASTLING_FEN} w KQkq - 0 1`,
    moves: ['h1-h2', 'a8-a7', 'h2-h1'],
    fen: '4k2r/r7/8/8/8/8/8/R3K2R b Qk - 3 2',
    nextMoves: ['a7-a8', 'e1-c1'],
  },
  {
    name: 'a promotion of each color',
    startingFen: '4k3/1P6/8/8/8/8/6p1/4K3 w - - 3 50',
    moves: ['b7-b8=queen', 'e8-e7', 'e1-d2', 'g2-g1=knight'],
    fen: '1Q6/4k3/8/8/8/8/3K4/6n1 w - - 0 52',
    nextMoves: ['b8-b7', 'e7-e6'],
  },
  {
    name: 'a fifty-move count',
    startingFen: `${LONE_ROOK_PLACEMENT} w - - 97 80`,
    moves: ['a1-a2', 'e8-e7'],
    fen: '8/4k3/8/8/8/8/R7/4K3 w - - 99 81',
    nextMoves: ['a2-a3'],
  },
]);

/** The FENs that `toFen` must write back as `loadFen` reads them. */
const ROUND_TRIP_FENS = Object.freeze([
  ...PERFT_POSITIONS.map(({ name, fen }) => ({ name: `perft: ${name}`, fen })),
  ...PLAYED_GAMES.map(({ name, fen }) => ({ name: `after ${name}`, fen })),
  {
    name: 'a two-square step written without its en passant square',
    fen: AFTER_E4_WITHOUT_EN_PASSANT_FEN,
  },
  { name: 'a fifty-move count that ends the game', fen: FIFTY_MOVE_RULE_FEN },
]);

describe('FEN round trips', () => {
  it.each(ROUND_TRIP_FENS)('writes back $name and reads it as the same game', ({ fen }) => {
    const game = loadFen(fen);
    const writtenFen = toFen(game);

    expect(writtenFen).toBe(withMoveCounters(fen));
    expectSamePlay({ game, readBack: loadFen(writtenFen) });
  });

  it.each(PLAYED_GAMES)(
    'reads back the FEN after $name as a game that plays on like the played one',
    ({ startingFen, moves, fen, nextMoves }) => {
      const game = startingFen ? loadFen(startingFen) : startNewGame();
      for (const move of moves) expect(playMove({ game, move })).not.toBeNull();
      expect(toFen(game)).toBe(fen);

      const readBack = loadFen(fen);
      expectSamePlay({ game, readBack });
      for (const move of nextMoves) {
        const result = playMove({ game, move });
        expect(result).not.toBeNull();
        // The same FEN after the move tells that both games played it. The moved piece may differ
        // by its hasMoved flag where no rule reads it, such as on a queen, since no FEN holds it
        const { specialMove, promotion } = result;
        expect(playMove({ game: readBack, move })).toMatchObject({ specialMove, promotion });
        expectSamePlay({ game, readBack });
      }
    }
  );
});
