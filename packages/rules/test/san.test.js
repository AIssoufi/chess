import { describe, it, expect } from 'vitest';
import Chessboard from '../src/Chessboard.js';
import { STARTING_FEN } from '../src/fen/constants.js';
import { loadFen } from '../src/fen/utils.js';
import { SAN_LANGUAGES } from '../src/san/constants.js';
import { getRivalSquares, toSan } from '../src/san/utils.js';
import { parseUci, playUci } from '../src/uci/utils.js';

const WHITE_PAWN = Object.freeze({ type: 'pawn', color: 'white' });
const BLACK_PAWN = Object.freeze({ type: 'pawn', color: 'black' });
const WHITE_KNIGHT = Object.freeze({ type: 'knight', color: 'white' });
const WHITE_QUEEN = Object.freeze({ type: 'queen', color: 'white' });
const WHITE_KING = Object.freeze({ type: 'king', color: 'white' });
const BLACK_QUEEN = Object.freeze({ type: 'queen', color: 'black' });

/** Each language of the writer, with the letters of the pieces that its cases move. */
const LANGUAGE_LETTERS = Object.freeze([
  Object.freeze({ language: SAN_LANGUAGES.english, knight: 'N', queen: 'Q' }),
  Object.freeze({ language: SAN_LANGUAGES.french, knight: 'C', queen: 'D' }),
]);

/**
 * The Opera Game, Morphy against the Duke of Brunswick and Count Isouard, Paris 1858: the
 * squares of each move, then its published SAN in English and in French.
 */
const OPERA_GAME = Object.freeze([
  ['e2', 'e4', 'e4', 'e4'],
  ['e7', 'e5', 'e5', 'e5'],
  ['g1', 'f3', 'Nf3', 'Cf3'],
  ['d7', 'd6', 'd6', 'd6'],
  ['d2', 'd4', 'd4', 'd4'],
  ['c8', 'g4', 'Bg4', 'Fg4'],
  ['d4', 'e5', 'dxe5', 'dxe5'],
  ['g4', 'f3', 'Bxf3', 'Fxf3'],
  ['d1', 'f3', 'Qxf3', 'Dxf3'],
  ['d6', 'e5', 'dxe5', 'dxe5'],
  ['f1', 'c4', 'Bc4', 'Fc4'],
  ['g8', 'f6', 'Nf6', 'Cf6'],
  ['f3', 'b3', 'Qb3', 'Db3'],
  ['d8', 'e7', 'Qe7', 'De7'],
  ['b1', 'c3', 'Nc3', 'Cc3'],
  ['c7', 'c6', 'c6', 'c6'],
  ['c1', 'g5', 'Bg5', 'Fg5'],
  ['b7', 'b5', 'b5', 'b5'],
  ['c3', 'b5', 'Nxb5', 'Cxb5'],
  ['c6', 'b5', 'cxb5', 'cxb5'],
  ['c4', 'b5', 'Bxb5+', 'Fxb5+'],
  ['b8', 'd7', 'Nbd7', 'Cbd7'],
  ['e1', 'c1', 'O-O-O', 'O-O-O'],
  ['a8', 'd8', 'Rd8', 'Td8'],
  ['d1', 'd7', 'Rxd7', 'Txd7'],
  ['d8', 'd7', 'Rxd7', 'Txd7'],
  ['h1', 'd1', 'Rd1', 'Td1'],
  ['e7', 'e6', 'Qe6', 'De6'],
  ['b5', 'd7', 'Bxd7+', 'Fxd7+'],
  ['f6', 'd7', 'Nxd7', 'Cxd7'],
  ['b3', 'b8', 'Qb8+', 'Db8+'],
  ['d7', 'b8', 'Nxb8', 'Cxb8'],
  ['d1', 'd8', 'Rd8#', 'Td8#'],
]);

/**
 * Plays a move on a game and writes it in SAN, as a caller of the package does: the rival
 * squares before the move, then the promotion, then the check and the mate of the side to play.
 */
function playSan({ game, from, to, promotedType, language }) {
  const rivalSquares = getRivalSquares({ game, from, to });
  const move = game.move({ from, to });
  if (promotedType) game.promote({ position: to, type: promotedType });
  const color = game.currentColor;
  return toSan({
    move,
    promotedType,
    rivalSquares,
    language,
    isCheck: game.isInCheck(color),
    isCheckmate: game.isCheckmate(color),
  });
}

/**
 * A move played from a position, the FEN given, and its SAN in English (`en`) and in French
 * (`fr`).
 */
const PLAYED_MOVES = Object.freeze([
  { label: 'a pawn push', fen: STARTING_FEN, from: 'e2', to: 'e4', en: 'e4', fr: 'e4' },
  {
    label: 'a pawn capture',
    fen: 'rnbqkbnr/ppp1pppp/8/3p4/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2',
    from: 'e4',
    to: 'd5',
    en: 'exd5',
    fr: 'exd5',
  },
  {
    label: 'an en passant capture, without suffix',
    fen: '4k3/8/8/3pP3/8/8/8/4K3 w - d6 0 1',
    from: 'e5',
    to: 'd6',
    en: 'exd6',
    fr: 'exd6',
  },
  {
    label: 'a king move',
    fen: '4k3/p7/8/8/8/8/7P/4K3 w - - 0 1',
    from: 'e1',
    to: 'e2',
    en: 'Ke2',
    fr: 'Re2',
  },
  {
    label: 'a queen move',
    fen: '4k3/p7/8/8/8/8/7P/3QK3 w - - 0 1',
    from: 'd1',
    to: 'd4',
    en: 'Qd4',
    fr: 'Dd4',
  },
  {
    label: 'a rook move',
    fen: '4k3/p7/8/8/8/8/7P/R3K3 w - - 0 1',
    from: 'a1',
    to: 'a4',
    en: 'Ra4',
    fr: 'Ta4',
  },
  {
    label: 'a bishop move',
    fen: '4k3/p7/8/8/8/8/7P/2B1K3 w - - 0 1',
    from: 'c1',
    to: 'f4',
    en: 'Bf4',
    fr: 'Ff4',
  },
  { label: 'a knight move', fen: STARTING_FEN, from: 'g1', to: 'f3', en: 'Nf3', fr: 'Cf3' },
  {
    label: 'a piece capture',
    fen: '4k3/8/8/4p3/8/5N2/8/4K3 w - - 0 1',
    from: 'f3',
    to: 'e5',
    en: 'Nxe5',
    fr: 'Cxe5',
  },
  {
    label: 'a white kingside castling',
    fen: 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1',
    from: 'e1',
    to: 'g1',
    en: 'O-O',
    fr: 'O-O',
  },
  {
    label: 'a white queenside castling',
    fen: 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1',
    from: 'e1',
    to: 'c1',
    en: 'O-O-O',
    fr: 'O-O-O',
  },
  {
    label: 'a black kingside castling',
    fen: 'r3k2r/8/8/8/8/8/8/R3K2R b KQkq - 0 1',
    from: 'e8',
    to: 'g8',
    en: 'O-O',
    fr: 'O-O',
  },
  {
    label: 'a black queenside castling',
    fen: 'r3k2r/8/8/8/8/8/8/R3K2R b KQkq - 0 1',
    from: 'e8',
    to: 'c8',
    en: 'O-O-O',
    fr: 'O-O-O',
  },
  {
    label: 'a castling that gives check',
    fen: '5k2/p7/8/8/8/8/8/4K2R w K - 0 1',
    from: 'e1',
    to: 'g1',
    en: 'O-O+',
    fr: 'O-O+',
  },
  ...[
    ['queen', 'Q', 'D'],
    ['rook', 'R', 'T'],
    ['bishop', 'B', 'F'],
    ['knight', 'N', 'C'],
  ].flatMap(([promotedType, enLetter, frLetter]) => [
    {
      label: `a promotion to a ${promotedType}`,
      fen: '8/4P2k/8/8/8/8/8/4K3 w - - 0 1',
      from: 'e7',
      to: 'e8',
      promotedType,
      en: `e8=${enLetter}`,
      fr: `e8=${frLetter}`,
    },
    {
      label: `a capture that promotes to a ${promotedType}`,
      fen: '3r4/4P2k/8/8/8/8/8/4K3 w - - 0 1',
      from: 'e7',
      to: 'd8',
      promotedType,
      en: `exd8=${enLetter}`,
      fr: `exd8=${frLetter}`,
    },
  ]),
  {
    label: 'a promotion that mates',
    fen: '6k1/4P3/6K1/8/8/8/8/8 w - - 0 1',
    from: 'e7',
    to: 'e8',
    promotedType: 'queen',
    en: 'e8=Q#',
    fr: 'e8=D#',
  },
  {
    label: 'a check',
    fen: '4k3/7p/8/8/8/8/8/R3K3 w - - 0 1',
    from: 'a1',
    to: 'a8',
    en: 'Ra8+',
    fr: 'Ta8+',
  },
  {
    label: 'a checkmate',
    fen: '6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1',
    from: 'a1',
    to: 'a8',
    en: 'Ra8#',
    fr: 'Ta8#',
  },
  {
    label: 'a piece told apart by its file, though its rank differs too',
    fen: '4k3/7p/8/8/8/5N2/8/1N2K3 w - - 0 1',
    from: 'b1',
    to: 'd2',
    en: 'Nbd2',
    fr: 'Cbd2',
  },
  {
    label: 'a piece told apart by its rank, its file being shared',
    fen: 'R7/7k/8/8/8/8/8/R3K3 w - - 0 1',
    from: 'a1',
    to: 'a4',
    en: 'R1a4',
    fr: 'T1a4',
  },
  {
    label: 'a piece told apart by its square, its file and its rank being shared',
    fen: 'k7/8/8/8/8/3Q4/8/3Q1Q1K w - - 0 1',
    from: 'd1',
    to: 'e2',
    en: 'Qd1e2',
    fr: 'Dd1e2',
  },
  {
    label: 'a capture told apart, the file before the capture sign',
    fen: '4k3/8/8/8/8/5N2/3n4/1N2K3 w - - 0 1',
    from: 'b1',
    to: 'd2',
    en: 'Nbxd2',
    fr: 'Cbxd2',
  },
  {
    label: 'a piece whose only rival is pinned, without disambiguation',
    fen: '4k3/4r3/8/8/8/8/4N3/1N2K3 w - - 0 1',
    from: 'b1',
    to: 'c3',
    en: 'Nc3',
    fr: 'Cc3',
  },
  {
    label: 'a piece that a piece of the other color could replace',
    fen: '4k3/8/8/8/7r/8/8/R3K3 w - - 0 1',
    from: 'a1',
    to: 'a4',
    en: 'Ra4',
    fr: 'Ta4',
  },
]);

describe('toSan of a move played on the board', () => {
  it.each(PLAYED_MOVES)(
    'writes $label as $en and as $fr',
    ({ fen, from, to, promotedType, en, fr }) => {
      const { english: enLanguage, french: frLanguage } = SAN_LANGUAGES;
      const english = playSan({ game: loadFen(fen), from, to, promotedType, language: enLanguage });
      const french = playSan({ game: loadFen(fen), from, to, promotedType, language: frLanguage });
      expect(english).toBe(en);
      expect(french).toBe(fr);
    }
  );

  it.each([
    ['English', SAN_LANGUAGES.english, 2],
    ['French', SAN_LANGUAGES.french, 3],
  ])('writes the Opera Game move by move in %s', (_label, language, sanIndex) => {
    const game = new Chessboard();
    game.initialize();

    const sans = OPERA_GAME.map(([from, to]) => playSan({ game, from, to, language }));

    expect(sans).toEqual(OPERA_GAME.map((move) => move[sanIndex]));
    expect(game.isOver).toBe(true);
  });
});

/**
 * Plays a UCI move from a position with `playUci` and writes it in SAN, as the server does with
 * the moves it receives: the promotion piece comes in the move, without `promotedType`.
 */
function playUciSan({ fen, uci, language }) {
  const game = loadFen(fen);
  const { from, to } = parseUci(uci);
  const rivalSquares = getRivalSquares({ game, from, to });
  const move = playUci({ game, uci });
  const color = game.currentColor;
  return toSan({
    move,
    rivalSquares,
    language,
    isCheck: game.isInCheck(color),
    isCheckmate: game.isCheckmate(color),
  });
}

describe('toSan of a move that playUci played', () => {
  it.each([
    ['a promotion to a knight', '8/4P2k/8/8/8/8/8/4K3 w - - 0 1', 'e7e8n', 'e8=N', 'e8=C'],
    ['a capture that promotes', '3r4/4P2k/8/8/8/8/8/4K3 w - - 0 1', 'e7d8r', 'exd8=R', 'exd8=T'],
    ['a promotion that mates', '6k1/4P3/6K1/8/8/8/8/8 w - - 0 1', 'e7e8q', 'e8=Q#', 'e8=D#'],
    ['a castling', 'r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', 'e1c1', 'O-O-O', 'O-O-O'],
    ['a knight told apart', '4k3/7p/8/8/8/5N2/8/1N2K3 w - - 0 1', 'b1d2', 'Nbd2', 'Cbd2'],
  ])('writes %s as %s', (_label, fen, uci, en, fr) => {
    expect(playUciSan({ fen, uci, language: SAN_LANGUAGES.english })).toBe(en);
    expect(playUciSan({ fen, uci, language: SAN_LANGUAGES.french })).toBe(fr);
  });
});

describe('toSan', () => {
  const knightMove = { from: 'g1', to: 'f3', piece: WHITE_KNIGHT, captured: null };
  const queenMove = { from: 'd1', to: 'h5', piece: WHITE_QUEEN, captured: null };
  const promotionMove = {
    from: 'e7',
    to: 'e8',
    piece: WHITE_PAWN,
    captured: null,
    promotion: true,
  };

  it('writes standard English SAN when no language is given', () => {
    expect(toSan({ move: knightMove })).toBe('Nf3');
    expect(toSan({ move: knightMove, language: undefined })).toBe('Nf3');
  });

  it('writes the letters of the language asked for', () => {
    expect(toSan({ move: knightMove, language: SAN_LANGUAGES.english })).toBe('Nf3');
    expect(toSan({ move: knightMove, language: SAN_LANGUAGES.french })).toBe('Cf3');
  });

  it.each([
    ['an unknown language', 'de'],
    ['an uppercase language', 'EN'],
    ['the name of a language', 'english'],
    ['an inherited key', 'toString'],
    ['a null language', null],
    ['a number', 42],
    ['an object', {}],
  ])('returns null for %s', (_label, language) => {
    expect(toSan({ move: knightMove, language })).toBeNull();
  });

  describe.each(LANGUAGE_LETTERS)('in $language', ({ language, knight, queen }) => {
    it('writes # for a checkmate, whether the check is given or not', () => {
      expect(toSan({ move: queenMove, language, isCheckmate: true })).toBe(`${queen}h5#`);
      expect(toSan({ move: queenMove, language, isCheckmate: true, isCheck: true })).toBe(
        `${queen}h5#`
      );
    });

    it('writes + for a check, even one that ends the game in a draw', () => {
      expect(toSan({ move: queenMove, language, isCheck: true })).toBe(`${queen}h5+`);
      expect(toSan({ move: queenMove, language, isCheck: true, isCheckmate: false })).toBe(
        `${queen}h5+`
      );
    });

    it.each([
      ['false', false],
      ['the string true', 'true'],
      ['the number 1', 1],
      ['null', null],
    ])('writes no sign for a check or a checkmate that is %s', (_label, value) => {
      expect(toSan({ move: queenMove, language, isCheck: value })).toBe(`${queen}h5`);
      expect(toSan({ move: queenMove, language, isCheckmate: value })).toBe(`${queen}h5`);
    });

    it('writes the signs of a capture that promotes and mates in order', () => {
      const move = { ...promotionMove, to: 'd8', captured: BLACK_QUEEN };
      const san = toSan({
        move,
        language,
        promotedType: 'queen',
        isCheck: true,
        isCheckmate: true,
      });
      expect(san).toBe(`exd8=${queen}#`);
    });

    it('writes a castling without its rivals, and with its check', () => {
      const move = {
        from: 'e1',
        to: 'g1',
        piece: WHITE_KING,
        captured: null,
        specialMove: 'kingside-castling',
      };
      expect(toSan({ move, language, rivalSquares: ['a1'] })).toBe('O-O');
      expect(toSan({ move, language, isCheck: true })).toBe('O-O+');
    });

    it('never tells a pawn apart, its file being written for a capture only', () => {
      const move = { from: 'c4', to: 'd5', piece: WHITE_PAWN, captured: BLACK_PAWN };
      expect(toSan({ move, language, rivalSquares: ['e4'] })).toBe('cxd5');
      const push = { from: 'd4', to: 'd5', piece: WHITE_PAWN, captured: null };
      expect(toSan({ move: push, language, rivalSquares: ['e4'] })).toBe('d5');
    });

    it.each([
      ['no rival', []],
      ['its own square', ['g1']],
      ['values that are not squares', ['z9', null, 3, {}]],
      ['a list that is not an array', 'd2'],
      ['a null list', null],
    ])('does not tell a piece apart with %s', (_label, rivalSquares) => {
      expect(toSan({ move: knightMove, language, rivalSquares })).toBe(`${knight}f3`);
    });

    it.each([
      ['a promotion without its new piece', undefined],
      ['a promotion to a king', 'king'],
      ['a promotion to a pawn', 'pawn'],
      ['a promotion to an unknown type', 'dragon'],
      ['a promotion to an inherited key', 'toString'],
    ])('returns null for %s', (_label, promotedType) => {
      expect(toSan({ move: promotionMove, language, promotedType })).toBeNull();
    });

    it('writes the new piece that the move names, as playUci returns it, over promotedType', () => {
      const move = { ...promotionMove, promotion: 'queen' };
      expect(toSan({ move, language })).toBe(`e8=${queen}`);
      expect(toSan({ move, language, promotedType: 'knight' })).toBe(`e8=${queen}`);
      expect(toSan({ move: { ...promotionMove, promotion: 'knight' }, language })).toBe(
        `e8=${knight}`
      );
    });

    it.each([
      ['false', false],
      ['the string true', 'true'],
      ['the number 1', 1],
      ['null', null],
      ['a king', 'king'],
      ['a pawn', 'pawn'],
      ['an uppercase type', 'QUEEN'],
      ['an inherited key', 'toString'],
    ])('ignores a new piece when the promotion of the move is %s', (_label, promotion) => {
      const move = { from: 'e2', to: 'e4', piece: WHITE_PAWN, captured: null, promotion };
      expect(toSan({ move, language, promotedType: 'queen' })).toBe('e4');
    });

    it.each([
      ['a missing move', {}],
      ['a null move', { move: null }],
      ['a move that is not an object', { move: 'e4' }],
      ['an empty move', { move: {} }],
      ['an array', { move: ['e2', 'e4'] }],
      ['a move without a piece', { move: { from: 'e2', to: 'e4' } }],
      ['a null piece', { move: { from: 'e2', to: 'e4', piece: null } }],
      ['a piece that is a string', { move: { from: 'e2', to: 'e4', piece: 'pawn' } }],
      ['an unknown piece type', { move: { from: 'e2', to: 'e4', piece: { type: 'dragon' } } }],
      ['an inherited piece type', { move: { from: 'e2', to: 'e4', piece: { type: 'toString' } } }],
      ['a missing target square', { move: { from: 'e2', piece: WHITE_PAWN } }],
      ['a target off the board', { move: { from: 'e2', to: 'e9', piece: WHITE_PAWN } }],
      ['an origin off the board', { move: { from: 'i2', to: 'e4', piece: WHITE_PAWN } }],
      ['an uppercase square', { move: { from: 'E2', to: 'E4', piece: WHITE_PAWN } }],
    ])('returns null for %s', (_label, params) => {
      expect(toSan({ ...params, language })).toBeNull();
    });
  });

  it.each([
    ['missing params', undefined],
    ['null params', null],
    ['empty params', {}],
  ])('returns null for %s', (_label, params) => {
    expect(toSan(params)).toBeNull();
  });
});

describe('getRivalSquares', () => {
  const twoKnightsGame = () => loadFen('4k3/7p/8/8/8/5N2/8/1N2K3 w - - 0 1');

  it('lists the other pieces of the same kind that can reach the target square', () => {
    expect(getRivalSquares({ game: twoKnightsGame(), from: 'b1', to: 'd2' })).toEqual(['f3']);
    expect(getRivalSquares({ game: twoKnightsGame(), from: 'f3', to: 'd2' })).toEqual(['b1']);
  });

  it('lists every rival, each of which the SAN must tell apart', () => {
    const game = loadFen('k7/8/8/8/8/3Q4/8/3Q1Q1K w - - 0 1');
    expect(getRivalSquares({ game, from: 'd1', to: 'e2' }).sort()).toEqual(['d3', 'f1']);
  });

  it('lists no piece when no other piece of the same kind can reach the square', () => {
    const game = loadFen(STARTING_FEN);
    expect(getRivalSquares({ game, from: 'g1', to: 'f3' })).toEqual([]);
    expect(getRivalSquares({ game, from: 'e2', to: 'e4' })).toEqual([]);
  });

  it('ignores a pinned piece, which cannot move to the square', () => {
    const game = loadFen('4k3/4r3/8/8/8/8/4N3/1N2K3 w - - 0 1');
    expect(getRivalSquares({ game, from: 'b1', to: 'c3' })).toEqual([]);
  });

  it('ignores the pieces of the other color', () => {
    const game = loadFen('4k3/8/8/8/7r/8/8/R3K3 w - - 0 1');
    expect(getRivalSquares({ game, from: 'a1', to: 'a4' })).toEqual([]);
  });

  it('keeps every square of the board, the Map being read through a snapshot', () => {
    const game = loadFen(STARTING_FEN);
    const squares = [...game.board.keys()].sort();
    getRivalSquares({ game, from: 'b1', to: 'c3' });
    expect([...game.board.keys()].sort()).toEqual(squares);
  });

  it.each([
    ['missing params', undefined],
    ['null params', null],
    ['a missing game', { from: 'b1', to: 'c3' }],
    ['a null game', { game: null, from: 'b1', to: 'c3' }],
    ['an object without a board', { game: {}, from: 'b1', to: 'c3' }],
    [
      'an object with a board but no rules',
      { game: { board: new Map([['b1', WHITE_KNIGHT]]) }, from: 'b1', to: 'c3' },
    ],
  ])('returns no square for %s', (_label, params) => {
    expect(getRivalSquares(params)).toEqual([]);
  });

  it.each([
    ['an empty origin', 'e4', 'e5'],
    ['an origin off the board', 'z9', 'c3'],
    ['a missing origin', undefined, 'c3'],
    ['a target off the board', 'b1', 'c9'],
    ['a missing target', 'b1', undefined],
  ])('returns no square for %s on a real game', (_label, from, to) => {
    expect(getRivalSquares({ game: loadFen(STARTING_FEN), from, to })).toEqual([]);
  });
});
