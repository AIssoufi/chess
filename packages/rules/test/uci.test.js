import { describe, it, expect } from 'vitest';
import { STARTING_FEN } from '../src/fen/constants.js';
import { loadFen, toFen } from '../src/fen/utils.js';
import { PROMOTION_PIECE_TYPES, SPECIAL_MOVES } from '../src/moves/constants.js';
import { parseUci, playUci, toUci } from '../src/uci/utils.js';
import { PERFT_POSITIONS } from './helpers/perft/constants.js';

/** White to move, and each king may castle on both sides. */
const WHITE_CASTLING_FEN = 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1';

/** Black to move, and each king may castle on both sides. */
const BLACK_CASTLING_FEN = 'r3k2r/8/8/8/8/8/8/R3K2R b KQkq - 0 1';

/** Black to move, and its pawn on d4 may take en passant the pawn that has just reached e4. */
const EN_PASSANT_FEN = 'rnbqkbnr/ppp1pppp/8/8/3pP3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 3';

/** White to move, with a pawn on a7 that is promoted on a8, or on b8 by taking the rook. */
const WHITE_PROMOTION_FEN = '1r2k3/P7/8/8/8/8/8/4K3 w - - 0 1';

/** Black to move, with a pawn on h2 that is promoted on h1. */
const BLACK_PROMOTION_FEN = '4k3/8/8/8/8/8/7p/K7 b - - 0 1';

/** White to move, with a pawn on a7 that a knight on a8 stops. */
const BLOCKED_PROMOTION_FEN = 'n3k3/P7/8/8/8/8/8/4K3 w - - 0 1';

/** Fool's mate: white is checkmated, and the game is over. */
const CHECKMATE_FEN = 'rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3';

/** Two bare kings: a draw by insufficient material, and the game is over. */
const BARE_KINGS_FEN = 'k7/8/8/8/8/8/8/K7 w - - 0 1';

/** The UCI letter of each promotion piece type. */
const PROMOTION_CASES = Object.freeze([
  ['queen', 'q'],
  ['rook', 'r'],
  ['bishop', 'b'],
  ['knight', 'n'],
]);

/** The values that are not a well-formed UCI move. */
const MALFORMED_UCI_CASES = Object.freeze([
  ['undefined', undefined],
  ['null', null],
  ['a number', 42],
  ['an object', {}],
  ['an object that writes as a move', { toString: () => 'e2e4' }],
  ['a String object', new String('e2e4')],
  ['an array of squares', ['e2', 'e4']],
  ['an empty string', ''],
  ['one square', 'e2'],
  ['three characters', 'e2e'],
  ['six characters', 'e7e8qq'],
  ['a leading space', ' e2e4'],
  ['a trailing space', 'e2e4 '],
  ['a trailing newline', 'e2e4\n'],
  ['a hyphen between the squares', 'e2-e4'],
  ['an equals sign before the promotion', 'e7e8=q'],
  ['uppercase squares', 'E2E4'],
  ['an uppercase promotion', 'e7e8Q'],
  ['a king as the promotion', 'e7e8k'],
  ['a pawn as the promotion', 'e7e8p'],
  ['an unknown promotion letter', 'e7e8x'],
  ['a file off the board', 'i2i4'],
  ['rank 0', 'e1e0'],
  ['rank 9', 'e8e9'],
  ['the same square twice', 'e2e2'],
  ['the null move', '0000'],
  ['a move in SAN', 'Nf3'],
]);

/**
 * Lists the legal moves of the side to move, each promotion piece counting as a move of its own,
 * as perft counts them. A move is a promotion when `Chessboard#move` says so.
 *
 * @param {string} fen The position.
 * @returns {{ from: string, to: string, promotion: string | null }[]} The moves.
 */
function listLegalMoves(fen) {
  const game = loadFen(fen);
  const ownSquares = [...game.board.entries()]
    .filter(([, piece]) => piece.color === game.currentColor)
    .map(([from]) => from);
  return ownSquares.flatMap((from) =>
    game.getMoves(from).flatMap((to) => {
      const isPromotion = loadFen(fen).move({ from, to }).promotion;
      const promotions = isPromotion ? PROMOTION_PIECE_TYPES : [null];
      return promotions.map((promotion) => ({ from, to, promotion }));
    })
  );
}

/**
 * Plays a move with `Chessboard#move`, then `promote` when it names a promotion piece: the two
 * calls that `playUci` makes in one.
 *
 * @param {object} params
 * @param {string} params.fen The position before the move.
 * @param {{ from: string, to: string, promotion: string | null }} params.move The move.
 * @returns {import('../src/Chessboard.js').default} The game after the move.
 */
function playWithModel({ fen, move: { from, to, promotion } }) {
  const game = loadFen(fen);
  game.move({ from, to });
  if (promotion) game.promote({ position: to, type: promotion });
  return game;
}

/**
 * Checks that `playUci` refuses a move and leaves every field of the game as it was.
 *
 * @param {object} params
 * @param {import('../src/Chessboard.js').default} params.game The game.
 * @param {unknown} params.uci The refused move.
 */
function expectRefusal({ game, uci }) {
  const snapshot = structuredClone({ ...game });
  expect(playUci({ game, uci })).toBeNull();
  expect({ ...game }).toEqual(snapshot);
}

const ROUND_TRIP_CASES = PERFT_POSITIONS.flatMap(({ name, fen }) =>
  listLegalMoves(fen).map((move) => ({ name, fen, move, uci: toUci(move) }))
);

describe('UCI round trip on the perft positions at depth 1', () => {
  it.each(PERFT_POSITIONS)('lists as many moves as perft counts in $name', (position) => {
    const [depthOneNodeCount] = position.nodeCounts;
    expect(listLegalMoves(position.fen)).toHaveLength(depthOneNodeCount);
  });

  it('writes the twenty first moves of a game', () => {
    const ucis = listLegalMoves(STARTING_FEN).map(toUci);
    const pawnMoves = [...'abcdefgh'].flatMap((file) => [`${file}2${file}3`, `${file}2${file}4`]);
    const knightMoves = ['b1a3', 'b1c3', 'g1f3', 'g1h3'];

    expect(ucis.toSorted()).toEqual([...pawnMoves, ...knightMoves].toSorted());
  });

  it.each(ROUND_TRIP_CASES)('$name: reads $uci back and plays it', ({ fen, move, uci }) => {
    expect(parseUci(uci)).toEqual(move);

    const game = loadFen(fen);
    const reference = playWithModel({ fen, move });
    const playedMove = playUci({ game, uci });

    expect(playedMove).toMatchObject(move);
    expect(toUci(playedMove)).toBe(uci);
    expect(toFen(game)).toBe(toFen(reference));
    expect(game).toEqual(reference);
  });
});

describe('toUci', () => {
  it.each([
    ['a move without promotion', { from: 'e2', to: 'e4' }, 'e2e4'],
    ['a null promotion', { from: 'e2', to: 'e4', promotion: null }, 'e2e4'],
    ['an undefined promotion', { from: 'e2', to: 'e4', promotion: undefined }, 'e2e4'],
    ['a move between corners', { from: 'a1', to: 'h8' }, 'a1h8'],
    ['white kingside castling', { from: 'e1', to: 'g1' }, 'e1g1'],
    ['black queenside castling', { from: 'e8', to: 'c8' }, 'e8c8'],
    ['a black promotion', { from: 'h2', to: 'h1', promotion: 'knight' }, 'h2h1n'],
  ])('writes %s', (_label, move, uci) => {
    expect(toUci(move)).toBe(uci);
  });

  it.each(PROMOTION_CASES)('writes a promotion to a %s with the letter %s', (type, letter) => {
    expect(toUci({ from: 'e7', to: 'e8', promotion: type })).toBe(`e7e8${letter}`);
  });

  it('ignores the other fields of a move', () => {
    const move = { from: 'e2', to: 'e4', piece: { type: 'pawn' }, captured: null };
    expect(toUci(move)).toBe('e2e4');
  });

  it.each([
    ['null', null],
    ['undefined', undefined],
    ['an empty object', {}],
    ['a string', 'e2e4'],
    ['a missing target', { from: 'e2' }],
    ['a missing origin', { to: 'e4' }],
    ['a target off the board', { from: 'e8', to: 'e9' }],
    ['uppercase squares', { from: 'E2', to: 'E4' }],
    ['a square with a space', { from: ' e2', to: 'e4' }],
    ['a square that is not a string', { from: ['e', '2'], to: 'e4' }],
    ['the same square twice', { from: 'e2', to: 'e2' }],
    ['a king as the promotion', { from: 'e7', to: 'e8', promotion: 'king' }],
    ['a pawn as the promotion', { from: 'e7', to: 'e8', promotion: 'pawn' }],
    ['a promotion letter', { from: 'e7', to: 'e8', promotion: 'q' }],
    ['a capitalized promotion', { from: 'e7', to: 'e8', promotion: 'Queen' }],
    ['an empty promotion', { from: 'e7', to: 'e8', promotion: '' }],
    ['an inherited key as the promotion', { from: 'e7', to: 'e8', promotion: 'toString' }],
    ['the boolean promotion of move', { from: 'e7', to: 'e8', promotion: true }],
    ['a false promotion', { from: 'e2', to: 'e4', promotion: false }],
  ])('returns null for %s', (_label, move) => {
    expect(toUci(move)).toBeNull();
  });
});

describe('parseUci', () => {
  it.each([
    ['a move without promotion', 'e2e4', { from: 'e2', to: 'e4', promotion: null }],
    ['a move between corners', 'h8a1', { from: 'h8', to: 'a1', promotion: null }],
    ['white kingside castling', 'e1g1', { from: 'e1', to: 'g1', promotion: null }],
    ['a black promotion', 'h2h1n', { from: 'h2', to: 'h1', promotion: 'knight' }],
  ])('reads %s', (_label, uci, move) => {
    expect(parseUci(uci)).toEqual(move);
  });

  it.each(PROMOTION_CASES)('reads a promotion to a %s from the letter %s', (type, letter) => {
    expect(parseUci(`e7e8${letter}`)).toEqual({ from: 'e7', to: 'e8', promotion: type });
  });

  it.each(MALFORMED_UCI_CASES)('returns null for %s', (_label, uci) => {
    expect(parseUci(uci)).toBeNull();
  });
});

describe('playUci', () => {
  it.each([
    ['white kingside', WHITE_CASTLING_FEN, 'e1g1', { rookFrom: 'h1', rookTo: 'f1' }],
    ['white queenside', WHITE_CASTLING_FEN, 'e1c1', { rookFrom: 'a1', rookTo: 'd1' }],
    ['black kingside', BLACK_CASTLING_FEN, 'e8g8', { rookFrom: 'h8', rookTo: 'f8' }],
    ['black queenside', BLACK_CASTLING_FEN, 'e8c8', { rookFrom: 'a8', rookTo: 'd8' }],
  ])('castles %s from %s', (_label, fen, uci, { rookFrom, rookTo }) => {
    const game = loadFen(fen);
    const color = game.currentColor;
    const { from, to } = parseUci(uci);
    const specialMove = rookTo[0] === 'f' ? 'kingsideCastling' : 'queensideCastling';

    expect(playUci({ game, uci })).toMatchObject({
      from,
      to,
      specialMove: SPECIAL_MOVES[specialMove],
      promotion: null,
    });
    expect(game.getPiece(to)).toMatchObject({ type: 'king', color });
    expect(game.getPiece(rookTo)).toMatchObject({ type: 'rook', color });
    expect(game.getPiece(from)).toBeNull();
    expect(game.getPiece(rookFrom)).toBeNull();
    expect(game.currentColor).not.toBe(color);
  });

  it('takes en passant', () => {
    const game = loadFen(EN_PASSANT_FEN);

    expect(playUci({ game, uci: 'd4e3' })).toMatchObject({
      specialMove: SPECIAL_MOVES.enPassant,
      enPassantCaptureSquare: 'e4',
      captured: null,
      promotion: null,
    });
    expect(game.getPiece('e3')).toMatchObject({ type: 'pawn', color: 'black' });
    expect(game.getPiece('e4')).toBeNull();
    expect(game.getPiece('d4')).toBeNull();
    expect(game.captures.black).toEqual([expect.objectContaining({ type: 'pawn' })]);
    expect(game.currentColor).toBe('white');
  });

  it.each(PROMOTION_CASES)('promotes a white pawn to a %s with the letter %s', (type, letter) => {
    const game = loadFen(WHITE_PROMOTION_FEN);

    expect(playUci({ game, uci: `a7a8${letter}` })).toMatchObject({
      from: 'a7',
      to: 'a8',
      piece: { type: 'pawn', color: 'white' },
      promotion: type,
    });
    expect(game.getPiece('a8')).toMatchObject({ type, color: 'white' });
    expect(game.promotionSquare).toBeNull();
    expect(game.currentColor).toBe('black');
  });

  it.each(PROMOTION_CASES)('promotes a black pawn to a %s with the letter %s', (type, letter) => {
    const game = loadFen(BLACK_PROMOTION_FEN);

    expect(playUci({ game, uci: `h2h1${letter}` })).toMatchObject({ promotion: type });
    expect(game.getPiece('h1')).toMatchObject({ type, color: 'black' });
    expect(game.promotionSquare).toBeNull();
    expect(game.currentColor).toBe('white');
  });

  it('promotes a pawn that takes a piece', () => {
    const game = loadFen(WHITE_PROMOTION_FEN);

    expect(playUci({ game, uci: 'a7b8n' })).toMatchObject({
      captured: { type: 'rook', color: 'black' },
      promotion: 'knight',
    });
    expect(game.getPiece('b8')).toMatchObject({ type: 'knight', color: 'white' });
    expect(game.captures.white).toEqual([expect.objectContaining({ type: 'rook' })]);
  });

  it('plays a refused promotion once its letter is given', () => {
    const game = loadFen(WHITE_PROMOTION_FEN);

    expectRefusal({ game, uci: 'a7a8' });
    expect(game.promotionSquare).toBeNull();
    expect(playUci({ game, uci: 'a7a8q' })).toMatchObject({ promotion: 'queen' });
  });

  it.each(MALFORMED_UCI_CASES)('refuses %s and leaves the game unchanged', (_label, uci) => {
    expectRefusal({ game: loadFen(STARTING_FEN), uci });
  });

  it.each([
    ['a move the piece cannot make', STARTING_FEN, 'e2e5'],
    ['a move of an opponent piece', STARTING_FEN, 'e7e5'],
    ['a move from an empty square', STARTING_FEN, 'e3e4'],
    ['a castling through pieces', STARTING_FEN, 'e1g1'],
    ['a castling written as the king taking its rook', WHITE_CASTLING_FEN, 'e1h1'],
    ['a promotion without its letter', WHITE_PROMOTION_FEN, 'a7a8'],
    ['a promotion by capture without its letter', WHITE_PROMOTION_FEN, 'a7b8'],
    ['a black promotion without its letter', BLACK_PROMOTION_FEN, 'h2h1'],
    ['a pawn move with a letter', STARTING_FEN, 'e2e4q'],
    ['a knight move with a letter', STARTING_FEN, 'g1f3n'],
    ['a castling with a letter', WHITE_CASTLING_FEN, 'e1g1q'],
    ['a king move to the last rank with a letter', BLACK_PROMOTION_FEN, 'e8d8q'],
    ['an illegal promotion of a blocked pawn', BLOCKED_PROMOTION_FEN, 'a7a8q'],
    ['a promotion of an opponent pawn', BLACK_PROMOTION_FEN.replace(' b ', ' w '), 'h2h1q'],
    ['a move after a checkmate', CHECKMATE_FEN, 'a2a3'],
    ['a move after a draw', BARE_KINGS_FEN, 'a1a2'],
  ])('refuses %s and leaves the game unchanged', (_label, fen, uci) => {
    expectRefusal({ game: loadFen(fen), uci });
  });

  it('refuses any move while a promotion is pending and leaves the game unchanged', () => {
    const game = loadFen(WHITE_PROMOTION_FEN);
    game.move({ from: 'a7', to: 'a8' });

    expectRefusal({ game, uci: 'e1e2' });
    expectRefusal({ game, uci: 'a7a8q' });
    expect(game.promotionSquare).toBe('a8');
  });

  it.each([
    ['null', null],
    ['undefined', undefined],
    ['an empty object', {}],
    ['a FEN', STARTING_FEN],
    ['the fields of a game', { ...loadFen(STARTING_FEN) }],
  ])('returns null for %s instead of a game', (_label, game) => {
    expect(playUci({ game, uci: 'e2e4' })).toBeNull();
  });

  it.each([
    ['null params', null],
    ['missing params', undefined],
  ])('returns null for %s', (_label, params) => {
    expect(playUci(params)).toBeNull();
  });
});
