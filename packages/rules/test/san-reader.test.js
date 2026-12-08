import { describe, it, expect } from 'vitest';
import Chessboard from '../src/Chessboard.js';
import { loadFen, toFen } from '../src/fen/utils.js';
import { PROMOTION_PIECE_TYPES } from '../src/moves/constants.js';
import { isPromotionMove } from '../src/moves/utils.js';
import { parseSan } from '../src/san/reader/utils.js';
import { getRivalSquares, toSan } from '../src/san/utils.js';
import { playUci, toUci } from '../src/uci/utils.js';
import { FOOLS_MATE, OPERA_GAME } from './helpers/pgn/constants.js';
import { PERFT_POSITIONS } from './helpers/perft/constants.js';

/** White to move, with both castlings open and nothing between the kings and the rooks. */
const CASTLING_FEN = 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1';

/** Knights on b1 and f3, both of which can reach d2. */
const TWO_KNIGHTS_FEN = '4k3/8/8/8/8/5N2/8/1N2K3 w - - 0 1';

/** Rooks on a1 and a5, both of which can reach a3. */
const TWO_ROOKS_FEN = '4k3/8/8/R7/8/8/8/R3K3 w - - 0 1';

/** Queens on a1, a3 and c1, all of which can reach b2: only the square tells a1 apart. */
const THREE_QUEENS_FEN = '4k3/8/8/8/8/Q7/8/Q1Q1K3 w - - 0 1';

/** The pawn of e7 can advance to e8 or take on d8, and promote either way. */
const PROMOTION_CAPTURE_FEN = '3r3k/4P3/8/8/8/8/8/4K3 w - - 0 1';

/** The rook of a5 can take the pawn of d5. */
const ROOK_CAPTURE_FEN = '4k3/8/8/R2p4/8/8/8/4K3 w - - 0 1';

/** White can take the pawn of d5 en passant on d6. */
const EN_PASSANT_FEN = '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1';

/**
 * Lists every legal move of a game, each promotion once per new piece, in the shape that
 * `parseSan` returns.
 */
function listLegalMoves(game) {
  const isPieceToMove = ([, piece]) => piece.color === game.currentColor;
  const pieces = [...game.board.entries()].filter(isPieceToMove);
  return pieces.flatMap(([from, piece]) =>
    game.getMoves(from).flatMap((to) => {
      const promotions = isPromotionMove({ piece, to }) ? PROMOTION_PIECE_TYPES : [null];
      return promotions.map((promotion) => ({ from, to, promotion }));
    })
  );
}

/** Writes a legal move of a game in English SAN, as the PGN writer does, without changing it. */
function writeSan({ game, move }) {
  const { from, to } = move;
  const copy = loadFen(toFen(game));
  const rivalSquares = getRivalSquares({ game: copy, from, to });
  const playedMove = playUci({ game: copy, uci: toUci(move) });
  const sideToPlay = copy.currentColor;
  return toSan({
    move: playedMove,
    rivalSquares,
    isCheck: copy.isInCheck(sideToPlay),
    isCheckmate: copy.isCheckmate(sideToPlay),
  });
}

/** Returns a game in the initial position. */
function createInitialGame() {
  const game = new Chessboard();
  game.initialize();
  return game;
}

/** Returns the SANs of a published movetext, without its move numbers and its result. */
function getSans(movetext) {
  const isMove = (token) => !/^\d+\.$/.test(token) && !/^(1-0|0-1|1\/2-1\/2|\*)$/.test(token);
  return movetext.split(' ').filter(isMove);
}

describe('parseSan of a reference game', () => {
  it('reads every move of the Opera Game as published', () => {
    const game = createInitialGame();
    const sans = getSans(OPERA_GAME.publishedMovetext);

    const moves = sans.map((san) => {
      const move = parseSan({ game, san });
      playUci({ game, uci: toUci(move) });
      return toUci(move);
    });

    expect(moves).toEqual(OPERA_GAME.moves);
    expect(game.isCheckmate('black')).toBe(true);
  });

  it.each(PERFT_POSITIONS.map(({ name, fen }) => [name, fen]))(
    'reads back the SAN that toSan writes for every legal move of %s',
    (_name, fen) => {
      const game = loadFen(fen);
      const legalMoves = listLegalMoves(game);
      expect(legalMoves.length).toBeGreaterThan(0);

      for (const move of legalMoves) {
        const san = writeSan({ game, move });
        expect(parseSan({ game, san }), san).toEqual(move);
      }
    }
  );
});

describe('parseSan of each kind of move', () => {
  it.each([
    ['a pawn advance', undefined, 'e4', { from: 'e2', to: 'e4', promotion: null }],
    ['a knight move', undefined, 'Nf3', { from: 'g1', to: 'f3', promotion: null }],
    ['a kingside castling', CASTLING_FEN, 'O-O', { from: 'e1', to: 'g1', promotion: null }],
    ['a queenside castling', CASTLING_FEN, 'O-O-O', { from: 'e1', to: 'c1', promotion: null }],
    ['an en passant capture', EN_PASSANT_FEN, 'exd6', { from: 'e5', to: 'd6', promotion: null }],
    ['a promotion', PROMOTION_CAPTURE_FEN, 'e8=Q+', { from: 'e7', to: 'e8', promotion: 'queen' }],
    [
      'a promotion that captures',
      PROMOTION_CAPTURE_FEN,
      'exd8=N',
      { from: 'e7', to: 'd8', promotion: 'knight' },
    ],
    ['a capture', ROOK_CAPTURE_FEN, 'Rxd5', { from: 'a5', to: 'd5' }],
  ])('reads %s', (_label, fen, san, expected) => {
    const game = fen === undefined ? createInitialGame() : loadFen(fen);

    expect(parseSan({ game, san })).toEqual({ promotion: null, ...expected });
  });

  it('reads the castlings of black', () => {
    const game = loadFen(CASTLING_FEN.replace(' w ', ' b '));

    expect(parseSan({ game, san: 'O-O' })).toEqual({ from: 'e8', to: 'g8', promotion: null });
    expect(parseSan({ game, san: 'O-O-O' })).toEqual({ from: 'e8', to: 'c8', promotion: null });
  });

  it('leaves the game unchanged', () => {
    const game = loadFen(PROMOTION_CAPTURE_FEN);
    const fen = toFen(game);

    parseSan({ game, san: 'exd8=Q+' });

    expect(toFen(game)).toBe(fen);
    expect(game.promotionSquare).toBeNull();
  });
});

describe('parseSan variants', () => {
  it.each([
    ['castling with zeros', CASTLING_FEN, '0-0', { from: 'e1', to: 'g1' }],
    ['queenside castling with zeros', CASTLING_FEN, '0-0-0', { from: 'e1', to: 'c1' }],
    [
      'a promotion without =',
      PROMOTION_CAPTURE_FEN,
      'e8Q',
      { from: 'e7', to: 'e8', promotion: 'queen' },
    ],
    [
      'a capturing promotion without =',
      PROMOTION_CAPTURE_FEN,
      'exd8R',
      { from: 'e7', to: 'd8', promotion: 'rook' },
    ],
    ['a check sign', undefined, 'Nf3+', { from: 'g1', to: 'f3' }],
    ['a mate sign', undefined, 'Nf3#', { from: 'g1', to: 'f3' }],
    ['a castling with its check sign', CASTLING_FEN, 'O-O+', { from: 'e1', to: 'g1' }],
    ['a needless file', undefined, 'Ngf3', { from: 'g1', to: 'f3' }],
    ['a needless rank', undefined, 'N1f3', { from: 'g1', to: 'f3' }],
    ['a needless square', undefined, 'Ng1f3', { from: 'g1', to: 'f3' }],
  ])('reads %s', (_label, fen, san, expected) => {
    const game = fen === undefined ? createInitialGame() : loadFen(fen);

    expect(parseSan({ game, san })).toEqual({ promotion: null, ...expected });
  });

  it.each([['!'], ['?'], ['!!'], ['??'], ['!?'], ['?!']])(
    'reads a move followed by the annotation %s',
    (annotation) => {
      const game = createInitialGame();

      expect(parseSan({ game, san: `e4${annotation}` })).toEqual({
        from: 'e2',
        to: 'e4',
        promotion: null,
      });
      expect(parseSan({ game, san: `Nf3+${annotation}` })).toEqual({
        from: 'g1',
        to: 'f3',
        promotion: null,
      });
    }
  );

  it.each([['e4!!!'], ['e4?!?'], ['e4!+'], ['e4++'], ['e4+#'], ['e4 !']])(
    'refuses the suffix of %j',
    (san) => {
      expect(parseSan({ game: createInitialGame(), san })).toBeNull();
    }
  );
});

describe('parseSan disambiguation', () => {
  it.each([
    ['two knights that reach the same square', TWO_KNIGHTS_FEN, 'Nd2'],
    ['two rooks on the same file', TWO_ROOKS_FEN, 'Ra3'],
    ['three queens, by file', THREE_QUEENS_FEN, 'Qab2'],
    ['three queens, by rank', THREE_QUEENS_FEN, 'Q1b2'],
  ])('refuses to guess between %s', (_label, fen, san) => {
    expect(parseSan({ game: loadFen(fen), san })).toBeNull();
  });

  it.each([
    [TWO_KNIGHTS_FEN, 'Nbd2', 'b1'],
    [TWO_KNIGHTS_FEN, 'Nfd2', 'f3'],
    [TWO_KNIGHTS_FEN, 'N3d2', 'f3'],
    [TWO_ROOKS_FEN, 'R1a3', 'a1'],
    [TWO_ROOKS_FEN, 'R5a3', 'a5'],
    [THREE_QUEENS_FEN, 'Qa1b2', 'a1'],
    [THREE_QUEENS_FEN, 'Qa3b2', 'a3'],
    [THREE_QUEENS_FEN, 'Qcb2', 'c1'],
  ])('reads %s %s from %s', (fen, san, from) => {
    expect(parseSan({ game: loadFen(fen), san })).toMatchObject({ from });
  });

  it('counts no pinned piece as a rival', () => {
    // The knight of e2 is pinned by the rook of e8, so Nc3 can only be the knight of b1
    const game = loadFen('4r1k1/8/8/8/8/8/4N3/1N2K3 w - - 0 1');

    expect(parseSan({ game, san: 'Nc3' })).toEqual({ from: 'b1', to: 'c3', promotion: null });
  });

  it('reads an unambiguous pawn capture when two pawns can take on the square', () => {
    const game = loadFen('4k3/8/8/3p4/2P1P3/8/8/4K3 w - - 0 1');

    expect(parseSan({ game, san: 'cxd5' })).toMatchObject({ from: 'c4' });
    expect(parseSan({ game, san: 'exd5' })).toMatchObject({ from: 'e4' });
  });
});

describe('parseSan of a move that the position refuses', () => {
  it.each([
    ['a move of the other side', undefined, 'Nf6'],
    ['a move to an occupied square of its own side', undefined, 'Nd2'],
    ['a piece that is not on the board', undefined, 'Qh5'],
    ['a pawn move that a piece blocks', 'k7/8/8/8/8/4n3/4P3/K7 w - - 0 1', 'e3'],
    ['a castling through a piece', undefined, 'O-O'],
    ['a castling through an attacked square', '4k3/8/8/8/8/8/5r2/4K2R w K - 0 1', 'O-O'],
    ['a castling without the right', CASTLING_FEN.replace('KQkq', 'Qkq'), 'O-O'],
    ['a castling written as a king move', CASTLING_FEN, 'Kg1'],
    ['a capture of an empty square', undefined, 'Nxf3'],
    ['a capture without its x', ROOK_CAPTURE_FEN, 'Rd5'],
    ['a pawn capture without its x', EN_PASSANT_FEN, 'ed6'],
    ['a pawn advance written with its file', undefined, 'ee4'],
    ['a pawn capture without the file of the pawn', EN_PASSANT_FEN, 'xd6'],
    ['a pawn move written with its square', undefined, 'e2e4'],
    ['a pawn move written with its rank', undefined, '2e4'],
    ['a promotion without its new piece', PROMOTION_CAPTURE_FEN, 'e8'],
    ['a promotion to a king', PROMOTION_CAPTURE_FEN, 'e8=K'],
    ['a promotion to a pawn', PROMOTION_CAPTURE_FEN, 'e8=P'],
    ['a new piece for a pawn that does not promote', undefined, 'e4=Q'],
    ['a new piece for a piece that is not a pawn', undefined, 'Nf3=Q'],
  ])('refuses %s', (_label, fen, san) => {
    const game = fen === undefined ? createInitialGame() : loadFen(fen);

    expect(parseSan({ game, san })).toBeNull();
  });

  it('refuses any move once the game is over', () => {
    const game = createInitialGame();
    for (const uci of FOOLS_MATE) playUci({ game, uci });

    expect(game.isOver).toBe(true);
    expect(parseSan({ game, san: 'Kf2' })).toBeNull();
  });

  it('refuses any move while a promotion is pending', () => {
    const game = loadFen(PROMOTION_CAPTURE_FEN);
    game.move({ from: 'e7', to: 'e8' });

    expect(game.promotionSquare).toBe('e8');
    expect(parseSan({ game, san: 'Kd2' })).toBeNull();
    expect(parseSan({ game, san: 'Kxe8' })).toBeNull();
  });
});

describe('parseSan bad values', () => {
  it.each([
    [''],
    [' e4'],
    ['e4 '],
    ['E4'],
    ['e9'],
    ['i4'],
    ['Cf3'],
    ['nf3'],
    ['Pe4'],
    ['o-o'],
    ['O-0'],
    ['O-O-O-O'],
    ['--'],
    ['e2-e4'],
    ['g1f3'],
    ['toString'],
    [42],
    [null],
    [undefined],
    [{}],
    [['e4']],
  ])('returns null for the SAN %j', (san) => {
    expect(parseSan({ game: createInitialGame(), san })).toBeNull();
  });

  it.each([[undefined], [null], [{}], ['e4'], [{ board: new Map(), currentColor: 'white' }]])(
    'returns null for the game %j',
    (game) => {
      expect(parseSan({ game, san: 'e4' })).toBeNull();
    }
  );

  it.each([[undefined], [null], [42], ['e4']])('returns null for the parameters %j', (params) => {
    expect(parseSan(params)).toBeNull();
  });
});
