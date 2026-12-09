// @vitest-environment node
import { Chessboard, playUci } from '@chess/rules';
import { describe, expect, it } from 'vitest';
import {
  ANCHOR_LEVELS,
  ELO_SEARCH_MARGIN,
  MEASURED_LEVELS,
  OPENINGS,
} from '../scripts/engine/strength/constants.js';
import { estimateRatings, expectedScore, roundElo } from '../scripts/engine/strength/utils/elo.js';
import {
  COMMAND_OPTIONS,
  readAnchorRatings,
  readMeasureOptions,
} from '../scripts/engine/strength/utils/options.js';
import { runWithConcurrency } from '../scripts/engine/strength/utils/pool.js';
import { formatReport, tallyPairings } from '../scripts/engine/strength/utils/report.js';
import { buildPairings, buildSchedule } from '../scripts/engine/strength/utils/schedule.js';
import { COMPUTER_LEVELS } from '../src/game/levels/constants.js';

/** The digits after the point to which the estimate must find a rating: a thousandth of an Elo. */
const ELO_PRECISION_DIGITS = 3;

/** Two openings, short and legal, for the schedules of the tests. */
const TEST_OPENINGS = Object.freeze([
  Object.freeze({ name: 'King pawn', moves: Object.freeze(['e2e4', 'e7e5']) }),
  Object.freeze({ name: 'Queen pawn', moves: Object.freeze(['d2d4', 'd7d5']) }),
]);

/**
 * Writes the games of two levels: `wins` won, `draws` drawn and `losses` lost by the first one,
 * which plays white in each.
 */
function makeGames({ level, opponent, wins = 0, draws = 0, losses = 0 }) {
  return [
    ...Array.from({ length: wins }, () => ({ white: level, black: opponent, whiteScore: 1 })),
    ...Array.from({ length: draws }, () => ({ white: level, black: opponent, whiteScore: 0.5 })),
    ...Array.from({ length: losses }, () => ({ white: level, black: opponent, whiteScore: 0 })),
  ];
}

/** Resolves after a number of milliseconds. */
function wait(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

describe('OPENINGS', () => {
  it.each(OPENINGS)('plays $name legally from the start, leaving the game going', ({ moves }) => {
    const game = new Chessboard();
    game.initialize();

    for (const uci of moves) expect(playUci({ game, uci })).not.toBeNull();
    expect(game.isOver).toBe(false);
  });

  it('holds openings that differ by their name and by their moves', () => {
    expect(new Set(OPENINGS.map(({ name }) => name)).size).toBe(OPENINGS.length);
    expect(new Set(OPENINGS.map(({ moves }) => moves.join(' '))).size).toBe(OPENINGS.length);
  });

  it('cannot be changed', () => {
    expect(Object.isFrozen(OPENINGS)).toBe(true);
    for (const opening of OPENINGS) {
      expect(Object.isFrozen(opening)).toBe(true);
      expect(Object.isFrozen(opening.moves)).toBe(true);
    }
  });
});

describe('buildPairings', () => {
  it('pairs the measured levels between them, then each one with each anchor', () => {
    expect(buildPairings({ measured: MEASURED_LEVELS, anchors: ANCHOR_LEVELS })).toEqual([
      [1, 2],
      [1, 3],
      [1, 4],
      [2, 3],
      [2, 4],
      [3, 4],
      [1, 5],
      [1, 6],
      [2, 5],
      [2, 6],
      [3, 5],
      [3, 6],
      [4, 5],
      [4, 6],
    ]);
  });

  it('sorts the levels and plays a level found twice once', () => {
    expect(buildPairings({ measured: [3, 1, 3], anchors: [6, 5, 6] })).toEqual([
      [1, 3],
      [1, 5],
      [1, 6],
      [3, 5],
      [3, 6],
    ]);
  });

  it('never pairs an anchor that is measured too with itself', () => {
    expect(buildPairings({ measured: [4, 5], anchors: [5] })).toEqual([[4, 5]]);
  });

  it('pairs nothing without a measured level, and a lone level with the anchors only', () => {
    expect(buildPairings({ measured: [], anchors: [5] })).toEqual([]);
    expect(buildPairings({ measured: [2], anchors: [] })).toEqual([]);
    expect(buildPairings({ measured: [2], anchors: [5] })).toEqual([[2, 5]]);
  });
});

describe('buildSchedule', () => {
  it('plays each opening twice per pairing, each level taking white once', () => {
    const [kingPawn, queenPawn] = TEST_OPENINGS;

    expect(buildSchedule({ pairings: [[1, 5]], openings: TEST_OPENINGS })).toEqual([
      { white: 1, black: 5, opening: kingPawn },
      { white: 5, black: 1, opening: kingPawn },
      { white: 1, black: 5, opening: queenPawn },
      { white: 5, black: 1, opening: queenPawn },
    ]);
  });

  it('gives as many games to each pairing and each side', () => {
    const pairings = buildPairings({ measured: MEASURED_LEVELS, anchors: ANCHOR_LEVELS });
    const schedule = buildSchedule({ pairings, openings: OPENINGS });

    expect(schedule).toHaveLength(pairings.length * OPENINGS.length * 2);
    for (const [first, second] of pairings) {
      const asWhite = schedule.filter(({ white, black }) => white === first && black === second);
      const asBlack = schedule.filter(({ white, black }) => white === second && black === first);
      expect(asWhite).toHaveLength(OPENINGS.length);
      expect(asBlack).toHaveLength(OPENINGS.length);
    }
  });

  it('schedules no game without a pairing or an opening', () => {
    expect(buildSchedule({ pairings: [], openings: TEST_OPENINGS })).toEqual([]);
    expect(buildSchedule({ pairings: [[1, 2]], openings: [] })).toEqual([]);
  });
});

describe('expectedScore', () => {
  it('expects half the points between equal ratings', () => {
    expect(expectedScore({ rating: 1600, opponentRating: 1600 })).toBe(0.5);
  });

  it('expects ten times more points from a player 400 Elo stronger', () => {
    expect(expectedScore({ rating: 1600, opponentRating: 1200 })).toBeCloseTo(10 / 11);
    expect(expectedScore({ rating: 1200, opponentRating: 1600 })).toBeCloseTo(1 / 11);
  });

  it('shares the points of a game between the two players', () => {
    const score = expectedScore({ rating: 1337, opponentRating: 1900 });
    expect(score + expectedScore({ rating: 1900, opponentRating: 1337 })).toBeCloseTo(1);
  });
});

describe('estimateRatings', () => {
  const anchors = new Map([[5, 1600]]);

  it('places a level that scores 1 game in 11 against an anchor 400 Elo below it', () => {
    const games = makeGames({ level: 1, opponent: 5, wins: 1, losses: 10 });

    const estimates = estimateRatings({ games, anchors });

    expect(estimates.get(1).elo).toBeCloseTo(1200, ELO_PRECISION_DIGITS);
    expect(estimates.get(1).games).toBe(11);
  });

  it('counts a draw as half a win, from either side', () => {
    const games = [
      ...makeGames({ level: 4, opponent: 5, draws: 2 }),
      ...makeGames({ level: 5, opponent: 4, wins: 1, losses: 1 }),
    ];

    expect(estimateRatings({ games, anchors }).get(4).elo).toBeCloseTo(1600, ELO_PRECISION_DIGITS);
  });

  it('places a level that never meets an anchor through the levels it meets', () => {
    const games = [
      ...makeGames({ level: 3, opponent: 5, wins: 5, losses: 5 }),
      ...makeGames({ level: 1, opponent: 3, wins: 1, losses: 10 }),
    ];

    const estimates = estimateRatings({ games, anchors });

    expect([...estimates.keys()]).toEqual([1, 3]);
    expect(estimates.get(3).elo).toBeCloseTo(1600, ELO_PRECISION_DIGITS);
    expect(estimates.get(1).elo).toBeCloseTo(1200, ELO_PRECISION_DIGITS);
  });

  it('weighs several anchors at their own rating', () => {
    const games = [
      ...makeGames({ level: 4, opponent: 5, wins: 5, losses: 5 }),
      ...makeGames({ level: 4, opponent: 6, wins: 5, losses: 5 }),
    ];

    const estimate = estimateRatings({ games, anchors: new Map([...anchors, [6, 1900]]) }).get(4);

    expect(estimate.elo).toBeGreaterThan(1600);
    expect(estimate.elo).toBeLessThan(1900);
  });

  it('halves the error with four times as many games', () => {
    const few = makeGames({ level: 4, opponent: 5, wins: 3, losses: 7 });
    const many = makeGames({ level: 4, opponent: 5, wins: 12, losses: 28 });

    const fewError = estimateRatings({ games: few, anchors }).get(4).error;
    const manyError = estimateRatings({ games: many, anchors }).get(4).error;

    expect(manyError).toBeCloseTo(fewError / 2, ELO_PRECISION_DIGITS);
  });

  it('stops a level that loses or wins every game at the margin of the anchors', () => {
    const games = [
      ...makeGames({ level: 1, opponent: 5, losses: 6 }),
      ...makeGames({ level: 2, opponent: 5, wins: 6 }),
    ];

    const estimates = estimateRatings({ games, anchors });

    expect(estimates.get(1).elo).toBe(1600 - ELO_SEARCH_MARGIN);
    expect(estimates.get(2).elo).toBe(1600 + ELO_SEARCH_MARGIN);
    expect(estimates.get(1).error).toBeGreaterThan(ELO_SEARCH_MARGIN);
  });

  it('estimates nothing from no game, or from games between anchors', () => {
    expect(estimateRatings({ games: [], anchors }).size).toBe(0);
    const anchorGames = makeGames({ level: 5, opponent: 6, wins: 1 });
    const bothAnchors = new Map([...anchors, [6, 1900]]);
    expect(estimateRatings({ games: anchorGames, anchors: bothAnchors }).size).toBe(0);
  });

  it('refuses to estimate without an anchor', () => {
    const games = makeGames({ level: 1, opponent: 2, wins: 1 });

    expect(() => estimateRatings({ games, anchors: new Map() })).toThrow(RangeError);
  });
});

describe('roundElo', () => {
  it.each([
    [1449, 1400],
    [1450, 1500],
    [1300, 1300],
    [349.9, 300],
    [49, 0],
  ])('rounds %d to %d', (elo, rounded) => {
    expect(roundElo(elo)).toBe(rounded);
  });
});

describe('tallyPairings', () => {
  it('counts each pair from the side of its lower level, whatever side it played', () => {
    const games = [
      { white: 2, black: 1, whiteScore: 1 },
      { white: 1, black: 2, whiteScore: 0.5 },
      { white: 1, black: 2, whiteScore: 1 },
      { white: 5, black: 1, whiteScore: 0 },
    ];

    expect(tallyPairings(games)).toEqual([
      { levels: [1, 2], games: 3, wins: 1, draws: 1, losses: 1, score: 0.5 },
      { levels: [1, 5], games: 1, wins: 1, draws: 0, losses: 0, score: 1 },
    ]);
  });

  it('counts nothing without games', () => {
    expect(tallyPairings([])).toEqual([]);
  });
});

describe('formatReport', () => {
  it('writes the pairings, the anchors and the rounded estimates', () => {
    const games = makeGames({ level: 4, opponent: 5, wins: 1, draws: 2, losses: 1 });
    const estimates = new Map([[4, { elo: 1551.4, error: 120.6, games: 4 }]]);

    const report = formatReport({ games, estimates, anchors: new Map([[5, 1600]]) });

    expect(report.split('\n')).toEqual([
      'Games: 4',
      'Pairings, from the side of the lower level:',
      '  4 vs 5: 4 games, +1 =2 -1, 50.0% for level 4',
      'Ratings:',
      '  level 5: 1600 Elo (anchor)',
      '  level 4: 1551 ± 121 Elo over 4 games, rounded to 1600',
    ]);
  });
});

describe('runWithConcurrency', () => {
  it('gives the results in the order of the items, whatever order they end in', async () => {
    const results = await runWithConcurrency({
      items: [30, 10, 20],
      concurrency: 3,
      run: async (delay, index) => {
        await wait(delay);
        return `${index}:${delay}`;
      },
    });

    expect(results).toEqual(['0:30', '1:10', '2:20']);
  });

  it('never works on more items at once than the concurrency', async () => {
    let running = 0;
    let mostRunning = 0;

    await runWithConcurrency({
      items: Array.from({ length: 7 }, (_, index) => index),
      concurrency: 2,
      run: async () => {
        running += 1;
        mostRunning = Math.max(mostRunning, running);
        await wait(1);
        running -= 1;
      },
    });

    expect(mostRunning).toBe(2);
  });

  it('rejects with the first failure and starts no item after it', async () => {
    const started = [];

    const run = runWithConcurrency({
      items: [1, 2, 3, 4],
      concurrency: 1,
      run: async (item) => {
        started.push(item);
        if (item === 2) throw new Error('game 2 failed');
        return item;
      },
    });

    await expect(run).rejects.toThrow('game 2 failed');
    expect(started).toEqual([1, 2]);
  });

  it('works on no item, and on fewer items than the concurrency', async () => {
    await expect(
      runWithConcurrency({ items: [], concurrency: 4, run: async () => 1 })
    ).resolves.toEqual([]);
    await expect(
      runWithConcurrency({ items: ['a'], concurrency: 4, run: async (item) => item })
    ).resolves.toEqual(['a']);
  });

  it.each([0, -1, 1.5, Number.NaN])('refuses a concurrency of %d', async (concurrency) => {
    await expect(
      runWithConcurrency({ items: [1], concurrency, run: async () => 1 })
    ).rejects.toThrow(RangeError);
  });
});

describe('readMeasureOptions', () => {
  it('lists each option of the command line as a string', () => {
    for (const option of Object.values(COMMAND_OPTIONS)) expect(option).toEqual({ type: 'string' });
  });

  it('measures levels 1 to 4 against levels 5 and 6 from every opening by default', () => {
    const options = readMeasureOptions({});

    expect(options).toEqual({
      levels: [1, 2, 3, 4],
      anchors: [5, 6],
      openings: OPENINGS.length,
      concurrency: expect.any(Number),
      output: null,
    });
    expect(options.concurrency).toBeGreaterThanOrEqual(1);
  });

  it('reads the levels, the anchors, the openings, the concurrency and the output', () => {
    const values = {
      levels: '2, 3',
      anchors: '6',
      openings: '4',
      concurrency: '2',
      output: 'games.jsonl',
    };

    expect(readMeasureOptions(values)).toEqual({
      levels: [2, 3],
      anchors: [6],
      openings: 4,
      concurrency: 2,
      output: 'games.jsonl',
    });
  });

  it.each(['0', '9', '', 'one', '1.5', '1,,2'])('refuses the levels "%s"', (levels) => {
    expect(() => readMeasureOptions({ levels })).toThrow(RangeError);
    expect(() => readMeasureOptions({ anchors: levels })).toThrow(RangeError);
  });

  it.each(['0', '-1', '2.5', 'all', String(OPENINGS.length + 1)])(
    'refuses %s openings',
    (openings) => {
      expect(() => readMeasureOptions({ openings })).toThrow(RangeError);
    }
  );

  it.each(['0', '1.5', 'max'])('refuses a concurrency of "%s"', (concurrency) => {
    expect(() => readMeasureOptions({ concurrency })).toThrow(RangeError);
  });

  it('refuses a level measured and anchor at once', () => {
    expect(() => readMeasureOptions({ levels: '4,5', anchors: '5' })).toThrow(RangeError);
    expect(() => readMeasureOptions({ levels: '5' })).toThrow(RangeError);
  });
});

describe('readAnchorRatings', () => {
  it('gives the rating of each anchor, as the levels of the computer hold it', () => {
    expect(readAnchorRatings({ anchors: ANCHOR_LEVELS })).toEqual(
      new Map(ANCHOR_LEVELS.map((level) => [level, COMPUTER_LEVELS[level - 1].elo]))
    );
    expect(readAnchorRatings({ anchors: [5, 6] })).toEqual(
      new Map([
        [5, 1600],
        [6, 1900],
      ])
    );
  });

  it('refuses no anchor, an anchor without a rating and a level that is not one', () => {
    const levels = [{ level: 1, name: 'Débutant', elo: null, description: '' }];

    expect(() => readAnchorRatings({ anchors: [] })).toThrow(RangeError);
    expect(() => readAnchorRatings({ anchors: [1], levels })).toThrow(RangeError);
    expect(() => readAnchorRatings({ anchors: [9] })).toThrow(RangeError);
  });
});
