import { describe, it, expect } from 'vitest';
import Chessboard from '../src/Chessboard.js';
import { DRAW_REASONS } from '../src/draws/constants.js';
import { STARTING_FEN } from '../src/fen/constants.js';
import { loadFen } from '../src/fen/utils.js';
import { PGN_RESULTS, PGN_TERMINATIONS } from '../src/pgn/constants.js';
import { toPgn } from '../src/pgn/utils.js';
import { playUci } from '../src/uci/utils.js';

/** The most characters of a line of movetext in the export format: less than 80. */
const MAX_LINE_LENGTH = 79;

/** The tags of the Seven Tag Roster of a game whose tags are all unknown and unfinished. */
const UNKNOWN_ROSTER = [
  '[Event "?"]',
  '[Site "?"]',
  '[Date "????.??.??"]',
  '[Round "?"]',
  '[White "?"]',
  '[Black "?"]',
  '[Result "*"]',
];

/**
 * The Opera Game, Morphy against the Duke of Brunswick and Count Isouard, Paris 1858: its moves
 * in UCI, then its tags and its movetext as they are published.
 */
const OPERA_GAME = Object.freeze({
  // prettier-ignore
  moves: [
    'e2e4', 'e7e5', 'g1f3', 'd7d6', 'd2d4', 'c8g4', 'd4e5', 'g4f3', 'd1f3', 'd6e5', 'f1c4',
    'g8f6', 'f3b3', 'd8e7', 'b1c3', 'c7c6', 'c1g5', 'b7b5', 'c3b5', 'c6b5', 'c4b5', 'b8d7',
    'e1c1', 'a8d8', 'd1d7', 'd8d7', 'h1d1', 'e7e6', 'b5d7', 'f6d7', 'b3b8', 'd7b8', 'd1d8',
  ],
  tags: {
    event: 'Paris',
    site: 'Paris FRA',
    date: '1858.??.??',
    round: '?',
    white: 'Paul Morphy',
    black: 'Duke Karl / Count Isouard',
  },
  publishedTags: [
    '[Event "Paris"]',
    '[Site "Paris FRA"]',
    '[Date "1858.??.??"]',
    '[Round "?"]',
    '[White "Paul Morphy"]',
    '[Black "Duke Karl / Count Isouard"]',
    '[Result "1-0"]',
  ],
  publishedMovetext:
    '1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8. Nc3 c6 ' +
    '9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14. Rd1 Qe6 ' +
    '15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0',
});

/**
 * The Immortal Game, Anderssen against Kieseritzky, London 1851: its moves in UCI, then its
 * published movetext, long enough for four lines.
 */
const IMMORTAL_GAME = Object.freeze({
  // prettier-ignore
  moves: [
    'e2e4', 'e7e5', 'f2f4', 'e5f4', 'f1c4', 'd8h4', 'e1f1', 'b7b5', 'c4b5', 'g8f6', 'g1f3',
    'h4h6', 'd2d3', 'f6h5', 'f3h4', 'h6g5', 'h4f5', 'c7c6', 'g2g4', 'h5f6', 'h1g1', 'c6b5',
    'h2h4', 'g5g6', 'h4h5', 'g6g5', 'd1f3', 'f6g8', 'c1f4', 'g5f6', 'b1c3', 'f8c5', 'c3d5',
    'f6b2', 'f4d6', 'c5g1', 'e4e5', 'b2a1', 'f1e2', 'b8a6', 'f5g7', 'e8d8', 'f3f6', 'g8f6',
    'd6e7',
  ],
  publishedMovetext:
    '1. e4 e5 2. f4 exf4 3. Bc4 Qh4+ 4. Kf1 b5 5. Bxb5 Nf6 6. Nf3 Qh6 7. d3 Nh5 8. Nh4 Qg5 ' +
    '9. Nf5 c6 10. g4 Nf6 11. Rg1 cxb5 12. h4 Qg6 13. h5 Qg5 14. Qf3 Ng8 15. Bxf4 Qf6 ' +
    '16. Nc3 Bc5 17. Nd5 Qxb2 18. Bd6 Bxg1 19. e5 Qxa1+ 20. Ke2 Na6 21. Nxg7+ Kd8 ' +
    '22. Qf6+ Nxf6 23. Be7# 1-0',
});

/** Fool's mate: black mates on the second move. */
const FOOLS_MATE = Object.freeze(['f2f3', 'e7e5', 'g2g4', 'd8h4']);

/** The position after the first move of white, black to move, from which the game starts. */
const AFTER_E4_FEN = 'rnbqkbnr/pppppppp/8/8/4P3/8/PPPP1PPP/RNBQKBNR b KQkq e3 0 1';

/** A position where white promotes on e8, without check. */
const PROMOTION_FEN = '8/4P2k/8/8/8/8/8/4K3 w - - 0 1';

/**
 * Splits a PGN into its sections: the lines of the tag pairs, and the lines of the movetext.
 * Checks on the way that each section ends with an empty line and that the PGN ends with a
 * newline.
 */
function splitPgn(pgn) {
  expect(pgn.endsWith('\n\n')).toBe(true);
  const [tagSection, movetextSection, ...rest] = pgn.slice(0, -'\n\n'.length).split('\n\n');
  expect(rest).toEqual([]);
  return { tagLines: tagSection.split('\n'), movetextLines: movetextSection.split('\n') };
}

/** Returns the movetext lines of a PGN, checked against the line rules of the export format. */
function getMovetextLines(pgn) {
  const { movetextLines } = splitPgn(pgn);
  for (const line of movetextLines) {
    expect(line.length).toBeLessThanOrEqual(MAX_LINE_LENGTH);
    expect(line).toBe(line.trim());
  }
  return movetextLines;
}

/** Returns the movetext of a PGN on one line, its tokens separated by single spaces. */
function getMovetext(pgn) {
  return getMovetextLines(pgn).join(' ');
}

/** Returns the tag pairs of a PGN by name, such as `{ Event: 'Paris' }`, unescaped. */
function getTags(pgn) {
  const { tagLines } = splitPgn(pgn);
  const entries = tagLines.map((line) => {
    const [, name, value] = /^\[(\w+) "(.*)"\]$/.exec(line);
    return [name, value.replace(/\\(.)/g, '$1')];
  });
  return Object.fromEntries(entries);
}

/** Returns the value of one tag of a PGN, or undefined when it has no such tag. */
function getTag({ pgn, name }) {
  return getTags(pgn)[name];
}

/** Plays UCI moves from a FEN, or from the initial position, and returns the game. */
function playMoves({ fen, moves }) {
  const game = fen === undefined ? new Chessboard() : loadFen(fen);
  if (fen === undefined) game.initialize();
  for (const uci of moves) expect(playUci({ game, uci })).not.toBeNull();
  return game;
}

describe('toPgn of a reference game', () => {
  it('writes the Opera Game with its published tags, movetext and result', () => {
    const pgn = toPgn({ moves: OPERA_GAME.moves, tags: OPERA_GAME.tags });

    expect(splitPgn(pgn).tagLines).toEqual([...OPERA_GAME.publishedTags, '[Termination "normal"]']);
    expect(getMovetext(pgn)).toBe(OPERA_GAME.publishedMovetext);
  });

  it('writes the Opera Game in the exact export format', () => {
    const pgn = toPgn({ moves: OPERA_GAME.moves, tags: OPERA_GAME.tags });

    expect(pgn).toBe(
      [
        ...OPERA_GAME.publishedTags,
        '[Termination "normal"]',
        '',
        '1. e4 e5 2. Nf3 d6 3. d4 Bg4 4. dxe5 Bxf3 5. Qxf3 dxe5 6. Bc4 Nf6 7. Qb3 Qe7 8.',
        'Nc3 c6 9. Bg5 b5 10. Nxb5 cxb5 11. Bxb5+ Nbd7 12. O-O-O Rd8 13. Rxd7 Rxd7 14.',
        'Rd1 Qe6 15. Bxd7+ Nxd7 16. Qb8+ Nxb8 17. Rd8# 1-0',
        '',
        '',
      ].join('\n')
    );
  });

  it('wraps the Immortal Game on lines of less than 80 characters, as full as they can be', () => {
    const pgn = toPgn({ moves: IMMORTAL_GAME.moves });
    const lines = getMovetextLines(pgn);

    expect(lines.join(' ')).toBe(IMMORTAL_GAME.publishedMovetext);
    expect(lines).toHaveLength(4);
    lines.slice(0, -1).forEach((line, index) => {
      const nextToken = lines[index + 1].split(' ')[0];
      expect(`${line} ${nextToken}`.length).toBeGreaterThan(MAX_LINE_LENGTH);
    });
  });

  it('puts on the next line a move that would make a line of 80 characters', () => {
    const moves = 'a2a3 h7h5 g1h3 b8c6 b2b4 g8h6 h3g5 h5h4 g5e4 c6b8 e4g3 h4h3 d2d3 f7f5 c1d2 b8a6';
    const lines = getMovetextLines(toPgn({ moves: moves.split(' ') }));

    expect(lines).toEqual([
      '1. a3 h5 2. Nh3 Nc6 3. b4 Nh6 4. Ng5 h4 5. Ne4 Nb8 6. Ng3 h3 7. d3 f5 8. Bd2',
      'Na6 *',
    ]);
    expect(`${lines[0]} Na6`).toHaveLength(MAX_LINE_LENGTH + 1);
  });
});

describe('toPgn of a game that the model ends', () => {
  it.each([
    ['white mates', undefined, ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6', 'h5f7'], '1-0'],
    ['black mates', undefined, FOOLS_MATE, '0-1'],
    ['a stalemate', 'k7/8/8/1Q6/8/8/8/7K w - - 0 1', ['b5b6'], '1/2-1/2'],
  ])('writes the result of %s and a normal termination', (_label, fen, moves, result) => {
    const pgn = toPgn({ fen, moves });

    expect(getTag({ pgn, name: 'Result' })).toBe(result);
    expect(getTag({ pgn, name: 'Termination' })).toBe('normal');
    expect(getMovetext(pgn).endsWith(` ${result}`)).toBe(true);
  });

  it('marks the mate and the check in the movetext', () => {
    expect(getMovetext(toPgn({ moves: FOOLS_MATE }))).toBe('1. f3 e5 2. g4 Qh4# 0-1');
  });

  it.each([
    [DRAW_REASONS.insufficientMaterial, '4k3/8/8/8/8/8/3q4/4K3 w - - 0 1', ['e1d2']],
    [DRAW_REASONS.fiftyMoveRule, '4k3/8/8/8/8/8/8/R3K3 w - - 99 60', ['a1a2']],
    [
      DRAW_REASONS.threefoldRepetition,
      undefined,
      ['g1f3', 'g8f6', 'f3g1', 'f6g8', 'g1f3', 'g8f6', 'f3g1', 'f6g8'],
    ],
  ])('writes a draw by the %s rule with a normal termination', (reason, fen, moves) => {
    const game = playMoves({ fen, moves });
    expect(game.getDrawReason()).toBe(reason);

    const pgn = toPgn({ fen, moves });

    expect(getTag({ pgn, name: 'Result' })).toBe('1/2-1/2');
    expect(getTag({ pgn, name: 'Termination' })).toBe('normal');
    expect(getMovetext(pgn).endsWith(' 1/2-1/2')).toBe(true);
  });

  it('writes the end of a game loaded in a finished position, without a move', () => {
    const matedFen = 'rnb1kbnr/pppp1ppp/8/4p3/6Pq/5P2/PPPPP2P/RNBQKBNR w KQkq - 1 3';
    const stalemateFen = 'k7/8/1Q6/8/8/8/8/7K b - - 0 1';

    expect(getMovetext(toPgn({ fen: matedFen }))).toBe('0-1');
    expect(getMovetext(toPgn({ fen: stalemateFen }))).toBe('1/2-1/2');
  });

  it('writes the end that the model gives, whatever the parameters say', () => {
    const pgn = toPgn({
      moves: FOOLS_MATE,
      result: PGN_RESULTS.whiteWins,
      termination: PGN_TERMINATIONS.timeForfeit,
    });

    expect(getTag({ pgn, name: 'Result' })).toBe('0-1');
    expect(getTag({ pgn, name: 'Termination' })).toBe('normal');
  });
});

describe('toPgn of a game that the model does not end', () => {
  it('writes an unfinished game without parameters: * and unterminated', () => {
    const pgn = toPgn({ moves: ['e2e4'] });

    expect(getTag({ pgn, name: 'Result' })).toBe('*');
    expect(getTag({ pgn, name: 'Termination' })).toBe('unterminated');
    expect(getMovetext(pgn)).toBe('1. e4 *');
  });

  it.each([
    ['a resignation of white', PGN_RESULTS.blackWins, undefined, '0-1', 'normal'],
    ['a resignation of black', PGN_RESULTS.whiteWins, undefined, '1-0', 'normal'],
    ['an agreed draw', PGN_RESULTS.draw, undefined, '1/2-1/2', 'normal'],
    ['a flag fall', PGN_RESULTS.whiteWins, PGN_TERMINATIONS.timeForfeit, '1-0', 'time forfeit'],
    ['an abandoned game', PGN_RESULTS.unfinished, PGN_TERMINATIONS.abandoned, '*', 'abandoned'],
    ['a termination without a result', undefined, PGN_TERMINATIONS.emergency, '*', 'emergency'],
  ])('writes %s from the parameters', (_label, result, termination, resultTag, terminationTag) => {
    const pgn = toPgn({ moves: ['e2e4', 'e7e5'], result, termination });

    expect(getTag({ pgn, name: 'Result' })).toBe(resultTag);
    expect(getTag({ pgn, name: 'Termination' })).toBe(terminationTag);
    expect(getMovetext(pgn)).toBe(`1. e4 e5 ${resultTag}`);
  });

  it.each([['2-0'], ['1-0 '], [1], [null], [{}], ['toString']])(
    'writes an unfinished game for the result %j',
    (result) => {
      const pgn = toPgn({ moves: ['e2e4'], result });

      expect(getTag({ pgn, name: 'Result' })).toBe('*');
      expect(getTag({ pgn, name: 'Termination' })).toBe('unterminated');
    }
  );

  it.each([['resignation'], ['Normal'], ['time-forfeit'], [0], [null], [[]]])(
    'derives the termination from the result for the termination %j',
    (termination) => {
      const pgn = toPgn({ moves: ['e2e4'], result: PGN_RESULTS.draw, termination });

      expect(getTag({ pgn, name: 'Result' })).toBe('1/2-1/2');
      expect(getTag({ pgn, name: 'Termination' })).toBe('normal');
    }
  );
});

describe('toPgn of a game that starts from a FEN', () => {
  it('writes SetUp and FEN, and the move number of a first move of black', () => {
    const pgn = toPgn({ fen: AFTER_E4_FEN, moves: ['e7e5', 'g1f3'] });

    expect(getTag({ pgn, name: 'SetUp' })).toBe('1');
    expect(getTag({ pgn, name: 'FEN' })).toBe(AFTER_E4_FEN);
    expect(getMovetext(pgn)).toBe('1... e5 2. Nf3 *');
  });

  it('numbers the moves from the fullmove number of the FEN', () => {
    const fen = 'r1bqkbnr/pppp1ppp/2n5/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R w KQkq - 2 3';

    expect(getMovetext(toPgn({ fen, moves: ['f1b5', 'a7a6'] }))).toBe('3. Bb5 a6 *');
    const blackFen = fen.replace(' w ', ' b ').replace(/ 3$/, ' 12');
    expect(getMovetext(toPgn({ fen: blackFen, moves: ['a7a6'] }))).toBe('12... a6 *');
  });

  it('writes the FEN with its six fields, as toFen writes it', () => {
    const pgn = toPgn({ fen: PROMOTION_FEN.replace(' 0 1', ''), moves: ['e7e8q'] });

    expect(getTag({ pgn, name: 'FEN' })).toBe(PROMOTION_FEN);
    expect(getMovetext(pgn)).toBe('1. e8=Q *');
  });

  it.each([
    ['the starting FEN', STARTING_FEN],
    [
      'the starting FEN without its counters',
      'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq -',
    ],
    ['no FEN', undefined],
    ['a null FEN', null],
  ])('writes neither SetUp nor FEN for %s', (_label, fen) => {
    const tags = getTags(toPgn({ fen, moves: ['e2e4'] }));

    expect(tags).not.toHaveProperty('SetUp');
    expect(tags).not.toHaveProperty('FEN');
  });

  it('writes SetUp and FEN for the initial position with other move counters', () => {
    const fen = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 7';
    const pgn = toPgn({ fen, moves: ['e2e4'] });

    expect(getTag({ pgn, name: 'FEN' })).toBe(fen);
    expect(getMovetext(pgn)).toBe('7. e4 *');
  });
});

describe('toPgn tags', () => {
  it('writes the Seven Tag Roster first, then the other tags in the ASCII order of their names', () => {
    const pgn = toPgn({
      fen: AFTER_E4_FEN,
      tags: {
        whiteElo: 1500,
        blackElo: 1450,
        timeControl: '180+2',
        black: 'Bob',
        white: 'Alice',
        round: '-',
        date: '2026.12.08',
        site: 'https://example.com',
        event: 'Partie en ligne',
      },
    });

    expect(splitPgn(pgn).tagLines).toEqual([
      '[Event "Partie en ligne"]',
      '[Site "https://example.com"]',
      '[Date "2026.12.08"]',
      '[Round "-"]',
      '[White "Alice"]',
      '[Black "Bob"]',
      '[Result "*"]',
      '[BlackElo "1450"]',
      `[FEN "${AFTER_E4_FEN}"]`,
      '[SetUp "1"]',
      '[Termination "unterminated"]',
      '[TimeControl "180+2"]',
      '[WhiteElo "1500"]',
    ]);
  });

  it.each([['event'], ['site'], ['round'], ['white'], ['black']])(
    'escapes the quotes and the backslashes of the %s tag',
    (key) => {
      const pgn = toPgn({ tags: { [key]: 'Le "Fou" de C:\\echecs\\' } });

      expect(pgn).toContain('"Le \\"Fou\\" de C:\\\\echecs\\\\"]');
    }
  );

  it('puts a space in place of the characters a string may not hold, and trims the value', () => {
    const pgn = toPgn({
      tags: { event: '\nOpen\tde\r\nParis' + String.fromCharCode(0) + ' ', white: ' Alice ' },
    });

    expect(getTag({ pgn, name: 'Event' })).toBe('Open de  Paris');
    expect(getTag({ pgn, name: 'White' })).toBe('Alice');
  });

  it('cuts a value to the 255 characters of a string, without splitting a character', () => {
    const clef = String.fromCodePoint(0x1d11e);
    const pgn = toPgn({
      tags: { event: 'a'.repeat(300), site: clef.repeat(300), white: `${'a'.repeat(254)} b` },
    });

    expect(getTag({ pgn, name: 'Event' })).toBe('a'.repeat(255));
    expect(getTag({ pgn, name: 'Site' })).toBe(clef.repeat(255));
    expect(getTag({ pgn, name: 'White' })).toBe('a'.repeat(254));
  });

  it('writes a number given as the value of a text tag', () => {
    expect(getTag({ pgn: toPgn({ tags: { round: 3 } }), name: 'Round' })).toBe('3');
  });

  it.each([[undefined], [null], [''], ['   '], ['\n\t'], [NaN], [Infinity], [{}], [[]], [true]])(
    'writes the unknown value of each tag of the roster for %j',
    (value) => {
      const tags = { event: value, site: value, date: value, round: value, white: value };
      const pgn = toPgn({ tags: { ...tags, black: value } });

      expect(splitPgn(pgn).tagLines).toEqual([...UNKNOWN_ROSTER, '[Termination "unterminated"]']);
    }
  );

  it.each([[undefined], [null], ['Paris'], [42], [[]]])(
    'writes the unknown roster for the tags %j',
    (tags) => {
      expect(splitPgn(toPgn({ tags })).tagLines).toEqual([
        ...UNKNOWN_ROSTER,
        '[Termination "unterminated"]',
      ]);
    }
  );
});

describe('toPgn Date tag', () => {
  it.each([
    ['a full date', '2026.12.08', '2026.12.08'],
    ['a date of unknown month and day', '1858.??.??', '1858.??.??'],
    ['an unknown date', '????.??.??', '????.??.??'],
    ['a Date, as its day in UTC', new Date('2026-12-08T23:30:00-05:00'), '2026.12.09'],
    ['a Date of a year of one digit', new Date('0005-03-01T00:00:00Z'), '0005.03.01'],
    ['an ISO date', '2026-12-08', '????.??.??'],
    ['a date of two-digit year', '26.12.08', '????.??.??'],
    ['an invalid Date', new Date('not a date'), '????.??.??'],
    ['a Date after the year 9999', new Date('+010000-01-01T00:00:00Z'), '????.??.??'],
    ['a Date before the year 0', new Date('-000001-01-01T00:00:00Z'), '????.??.??'],
    ['a timestamp', Date.UTC(2026, 11, 8), '????.??.??'],
  ])('writes %s', (_label, date, expected) => {
    expect(getTag({ pgn: toPgn({ tags: { date } }), name: 'Date' })).toBe(expected);
  });
});

describe('toPgn rating and time control tags', () => {
  it.each([
    [1500, '1500'],
    ['1500', '1500'],
    [0, '0'],
    ['-', '-'],
    [' 1500 ', '1500'],
  ])('writes the rating %j as %j', (elo, expected) => {
    const tags = getTags(toPgn({ tags: { whiteElo: elo, blackElo: elo } }));

    expect(tags.WhiteElo).toBe(expected);
    expect(tags.BlackElo).toBe(expected);
  });

  it.each([[-5], [1.5], ['015'], ['abc'], ['15OO'], [''], [null], [NaN], [{}]])(
    'leaves out the rating %j',
    (elo) => {
      const tags = getTags(toPgn({ tags: { whiteElo: elo, blackElo: elo } }));

      expect(tags).not.toHaveProperty('WhiteElo');
      expect(tags).not.toHaveProperty('BlackElo');
    }
  );

  it.each([
    ['?'],
    ['-'],
    ['600'],
    ['180+2'],
    ['40/9000'],
    ['*180'],
    ['40/9000:3600'],
    ['40/7200:20/3600:900+30'],
  ])('writes the time control %j', (timeControl) => {
    expect(getTag({ pgn: toPgn({ tags: { timeControl } }), name: 'TimeControl' })).toBe(
      timeControl
    );
  });

  it('writes a number of seconds as a sudden death time control', () => {
    expect(getTag({ pgn: toPgn({ tags: { timeControl: 600 } }), name: 'TimeControl' })).toBe('600');
  });

  it.each([
    ['3+2 min'],
    ['0'],
    ['180+0'],
    ['060'],
    ['60+'],
    [':600'],
    ['600:'],
    ['*'],
    ['?-'],
    [null],
    [{}],
  ])('leaves out the time control %j', (timeControl) => {
    expect(getTags(toPgn({ tags: { timeControl } }))).not.toHaveProperty('TimeControl');
  });
});

describe('toPgn bad parameters', () => {
  it.each([[undefined], [null], [{}], ['e2e4'], [42]])(
    'writes an empty unfinished game for the parameters %j',
    (params) => {
      expect(toPgn(params)).toBe(
        [...UNKNOWN_ROSTER, '[Termination "unterminated"]', '', '*', '', ''].join('\n')
      );
    }
  );

  it('reads null moves as no move', () => {
    expect(getMovetext(toPgn({ moves: null }))).toBe('*');
  });

  it.each([
    ['moves that are a string', { moves: 'e2e4 e7e5' }],
    ['moves that are an object', { moves: { 0: 'e2e4', length: 1 } }],
    ['an illegal move', { moves: ['e2e4', 'e7e4'] }],
    ['a move that is not UCI', { moves: ['e2e4', 'Nf6'] }],
    ['a move that is not a string', { moves: [42] }],
    ['a move after the end of the game', { moves: [...FOOLS_MATE, 'e2e4'] }],
    ['a promotion without its piece', { fen: PROMOTION_FEN, moves: ['e7e8'] }],
    ['a FEN that does not load', { fen: 'not a fen' }],
    ['an empty FEN', { fen: '' }],
    ['a FEN that is not a string', { fen: 42 }],
  ])('returns null for %s', (_label, params) => {
    expect(toPgn(params)).toBeNull();
  });
});
