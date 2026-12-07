import { describe, it, expect } from 'vitest';
import Chessboard from '../src/Chessboard.js';
import { DRAW_REASONS } from '../src/draws/constants.js';
import { STARTING_FEN } from '../src/fen/constants.js';
import { loadFen } from '../src/fen/utils.js';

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
const KNIGHT_ROUND_TRIP = Object.freeze([
  { from: 'g1', to: 'f3' },
  { from: 'g8', to: 'f6' },
  { from: 'f3', to: 'g1' },
  { from: 'f6', to: 'g8' },
]);

/** A white rook and both kings, one half-move short of the fifty-move rule. */
const LAST_HALF_MOVE_FEN = '4k3/8/8/8/8/8/8/R3K3 w - - 99 80';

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
    for (const move of [...KNIGHT_ROUND_TRIP, ...KNIGHT_ROUND_TRIP]) game.move(move);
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
    ['a fifty-move count', '4k3/8/8/8/8/8/8/R3K3 w - - 100 80', DRAW_REASONS.fiftyMoveRule],
  ])('is over at once in %s, and refuses every move', (_label, fen, drawReason) => {
    const game = loadFen(fen);

    expect(game.isOver).toBe(true);
    expect(game.getDrawReason()).toBe(drawReason);
    for (const move of listLegalMoves(game)) expect(game.move(move)).toBeNull();
  });
});
