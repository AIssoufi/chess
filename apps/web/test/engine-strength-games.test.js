// @vitest-environment node
import { Chessboard, DRAW_REASONS, loadFen, playUci } from '@chess/rules';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TERMINATIONS, WHITE_SCORES } from '../scripts/engine/strength/constants.js';
import { startEngineProcess } from '../scripts/engine/strength/utils/engine-process.js';
import { playGame, readOutcome } from '../scripts/engine/strength/utils/game.js';
import { playScheduledGame } from '../scripts/engine/strength/utils/match.js';

/** The longest a test with the real engine may take, in milliseconds. */
const REAL_ENGINE_TIMEOUT_MS = 20_000;

/** The moves of the fool's mate, the shortest game black wins. */
const FOOLS_MATE = Object.freeze(['f2f3', 'e7e5', 'g2g4', 'd8h4']);

/** A short opening for the scheduled games of the tests. */
const KING_PAWN_OPENING = Object.freeze({
  name: 'King pawn',
  moves: Object.freeze(['e2e4', 'e7e5']),
});

/** Gives an engine that plays the given moves, one per search, then answers `null`. */
function createScriptedEngine(replies) {
  const queue = [...replies];
  return { findMove: vi.fn(async () => queue.shift() ?? null), quit: vi.fn() };
}

/** Tells whether a move in UCI is legal after moves from the starting position. */
function isLegalAfter({ moves, uci }) {
  const game = new Chessboard();
  game.initialize();
  for (const move of moves) playUci({ game, uci: move });
  return playUci({ game, uci }) !== null;
}

describe('readOutcome', () => {
  it('gives the win to the side that mates', () => {
    const game = new Chessboard();
    game.initialize();
    for (const uci of FOOLS_MATE) playUci({ game, uci });

    expect(readOutcome(game)).toEqual({
      whiteScore: WHITE_SCORES.loss,
      termination: TERMINATIONS.checkmate,
    });
  });

  it('draws a stalemate', () => {
    const game = loadFen('7k/5Q2/6K1/8/8/8/8/8 b - - 0 1');

    expect(readOutcome(game)).toEqual({
      whiteScore: WHITE_SCORES.draw,
      termination: TERMINATIONS.stalemate,
    });
  });

  it('draws by the rule that ends the game', () => {
    const game = loadFen('8/8/8/4k3/8/8/8/4K3 w - - 0 1');

    expect(readOutcome(game)).toEqual({
      whiteScore: WHITE_SCORES.draw,
      termination: DRAW_REASONS.insufficientMaterial,
    });
  });

  it('draws a game that is still going, stopped at the most half-moves', () => {
    const game = new Chessboard();
    game.initialize();

    expect(readOutcome(game)).toEqual({
      whiteScore: WHITE_SCORES.draw,
      termination: TERMINATIONS.moveLimit,
    });
  });
});

describe('playGame', () => {
  it('lets each engine play its side, from the moves so far, until a mate', async () => {
    const white = createScriptedEngine(['f1c4', 'd1h5', 'h5f7']);
    const black = createScriptedEngine(['b8c6', 'g8f6']);

    const outcome = await playGame({ white, black, opening: KING_PAWN_OPENING.moves });

    expect(outcome).toEqual({
      whiteScore: WHITE_SCORES.win,
      termination: TERMINATIONS.checkmate,
      moves: ['e2e4', 'e7e5', 'f1c4', 'b8c6', 'd1h5', 'g8f6', 'h5f7'],
    });
    expect(white.findMove).toHaveBeenNthCalledWith(1, ['e2e4', 'e7e5']);
    expect(black.findMove).toHaveBeenNthCalledWith(1, ['e2e4', 'e7e5', 'f1c4']);
    expect(white.findMove).toHaveBeenCalledTimes(3);
    expect(black.findMove).toHaveBeenCalledTimes(2);
  });

  it('starts from the starting position without an opening', async () => {
    const white = createScriptedEngine(['f2f3', 'g2g4']);
    const black = createScriptedEngine(['e7e5', 'd8h4']);

    const outcome = await playGame({ white, black });

    expect(outcome).toEqual({
      whiteScore: WHITE_SCORES.loss,
      termination: TERMINATIONS.checkmate,
      moves: [...FOOLS_MATE],
    });
  });

  it('ends a game on a draw rule', async () => {
    const white = createScriptedEngine(['g1f3', 'f3g1', 'g1f3', 'f3g1']);
    const black = createScriptedEngine(['g8f6', 'f6g8', 'g8f6', 'f6g8']);

    const outcome = await playGame({ white, black });

    expect(outcome).toMatchObject({
      whiteScore: WHITE_SCORES.draw,
      termination: DRAW_REASONS.threefoldRepetition,
    });
    expect(outcome.moves).toHaveLength(8);
  });

  it('draws a game at the most half-moves, its opening included, and asks no further move', async () => {
    const white = createScriptedEngine(['g1f3', 'f3g1']);
    const black = createScriptedEngine(['g8f6']);

    const outcome = await playGame({
      white,
      black,
      opening: KING_PAWN_OPENING.moves,
      maxPlies: 3,
    });

    expect(outcome).toEqual({
      whiteScore: WHITE_SCORES.draw,
      termination: TERMINATIONS.moveLimit,
      moves: ['e2e4', 'e7e5', 'g1f3'],
    });
    expect(black.findMove).not.toHaveBeenCalled();
  });

  it('asks no move when the opening reaches the most half-moves', async () => {
    const white = createScriptedEngine([]);
    const black = createScriptedEngine([]);

    const outcome = await playGame({ white, black, opening: KING_PAWN_OPENING.moves, maxPlies: 0 });

    expect(outcome.termination).toBe(TERMINATIONS.moveLimit);
    expect(white.findMove).not.toHaveBeenCalled();
  });

  it('refuses an opening with an illegal move', async () => {
    const engine = createScriptedEngine([]);

    await expect(playGame({ white: engine, black: engine, opening: ['e2e5'] })).rejects.toThrow(
      'Not a legal opening move: e2e5'
    );
  });

  it.each([
    ['an illegal move', 'e2e5'],
    ['no move', null],
    ['a malformed move', 'e2'],
  ])('fails when an engine gives %s', async (_, reply) => {
    const white = createScriptedEngine([reply]);

    await expect(playGame({ white, black: createScriptedEngine([]) })).rejects.toThrow(
      `The engine of white played an illegal move: ${reply}`
    );
  });

  it('fails when an engine fails', async () => {
    const white = { findMove: vi.fn().mockRejectedValue(new Error('The engine stopped')) };

    await expect(playGame({ white, black: createScriptedEngine([]) })).rejects.toThrow(
      'The engine stopped'
    );
  });
});

describe('startEngineProcess', () => {
  /** @type {import('../scripts/engine/strength/utils/engine-process.js').EngineProcess[]} */
  let engines = [];

  /** Starts an engine that the test stops afterwards. */
  const start = (params) => {
    const engine = startEngineProcess(params);
    engines.push(engine);
    return engine;
  };

  afterEach(() => {
    for (const engine of engines) engine.quit();
    engines = [];
  });

  it(
    'answers a legal move for the side to play, search after search',
    async () => {
      const engine = start({ level: 1 });

      const first = await engine.findMove([]);
      const reply = await engine.findMove(['e2e4']);

      expect(isLegalAfter({ moves: [], uci: first })).toBe(true);
      expect(isLegalAfter({ moves: ['e2e4'], uci: reply })).toBe(true);
    },
    REAL_ENGINE_TIMEOUT_MS
  );

  it(
    'answers at a level that aims at an Elo',
    async () => {
      const engine = start({ level: 5 });

      const reply = await engine.findMove(['d2d4']);

      expect(isLegalAfter({ moves: ['d2d4'], uci: reply })).toBe(true);
    },
    REAL_ENGINE_TIMEOUT_MS
  );

  it(
    'answers null in a position without a move',
    async () => {
      const engine = start({ level: 1 });

      await expect(engine.findMove([...FOOLS_MATE])).resolves.toBeNull();
    },
    REAL_ENGINE_TIMEOUT_MS
  );

  it(
    'refuses a second search while the first is under way',
    async () => {
      const engine = start({ level: 1 });

      const first = engine.findMove([]);
      await expect(engine.findMove([])).rejects.toThrow('The engine is already searching');
      await expect(first).resolves.toEqual(expect.any(String));
    },
    REAL_ENGINE_TIMEOUT_MS
  );

  it(
    'fails the searches once stopped',
    async () => {
      const engine = start({ level: 1 });
      engine.quit();

      await expect(engine.findMove([])).rejects.toThrow('The engine stopped');
      await expect(engine.findMove([])).rejects.toThrow('The engine stopped');
    },
    REAL_ENGINE_TIMEOUT_MS
  );

  it(
    'fails the searches of an engine that cannot start',
    async () => {
      const engine = start({ level: 1, enginePath: '/no/such/engine.js' });

      await expect(engine.findMove([])).rejects.toThrow('The engine stopped');
    },
    REAL_ENGINE_TIMEOUT_MS
  );

  it.each([0, 9, 1.5, '1', null])('refuses the level %s', (level) => {
    expect(() => startEngineProcess({ level })).toThrow(RangeError);
  });
});

describe('playScheduledGame', () => {
  it('plays the game between engines of the levels, records it and stops them', async () => {
    const white = createScriptedEngine(['f1c4', 'd1h5', 'h5f7']);
    const black = createScriptedEngine(['b8c6', 'g8f6']);
    const startEngine = vi.fn(({ level }) => (level === 4 ? white : black));

    const record = await playScheduledGame({
      game: { white: 4, black: 1, opening: KING_PAWN_OPENING },
      startEngine,
    });

    expect(record).toEqual({
      white: 4,
      black: 1,
      opening: 'King pawn',
      whiteScore: WHITE_SCORES.win,
      termination: TERMINATIONS.checkmate,
      plies: 7,
      moves: 'e2e4 e7e5 f1c4 b8c6 d1h5 g8f6 h5f7',
    });
    expect(startEngine.mock.calls).toEqual([[{ level: 4 }], [{ level: 1 }]]);
    expect(white.quit).toHaveBeenCalledOnce();
    expect(black.quit).toHaveBeenCalledOnce();
  });

  it('stops both engines when the game fails', async () => {
    const white = createScriptedEngine(['e2e5']);
    const black = createScriptedEngine([]);
    const startEngine = vi.fn(({ level }) => (level === 2 ? white : black));

    const game = { white: 2, black: 3, opening: KING_PAWN_OPENING };
    await expect(playScheduledGame({ game, startEngine })).rejects.toThrow('illegal move');
    expect(white.quit).toHaveBeenCalledOnce();
    expect(black.quit).toHaveBeenCalledOnce();
  });

  it('stops the engine of white when the one of black cannot start', async () => {
    const white = createScriptedEngine([]);
    const startEngine = vi.fn(({ level }) => {
      if (level === 9) throw new RangeError('Not a level of the computer: 9');
      return white;
    });

    const game = { white: 1, black: 9, opening: KING_PAWN_OPENING };
    await expect(playScheduledGame({ game, startEngine })).rejects.toThrow(RangeError);
    expect(white.quit).toHaveBeenCalledOnce();
  });

  it(
    'plays with the engine of the site by default',
    async () => {
      const maxPlies = KING_PAWN_OPENING.moves.length + 2;

      const record = await playScheduledGame({
        game: { white: 1, black: 2, opening: KING_PAWN_OPENING },
        maxPlies,
      });

      expect(record).toMatchObject({
        white: 1,
        black: 2,
        whiteScore: WHITE_SCORES.draw,
        termination: TERMINATIONS.moveLimit,
        plies: maxPlies,
      });
      const moves = record.moves.split(' ');
      expect(isLegalAfter({ moves: moves.slice(0, -1), uci: moves.at(-1) })).toBe(true);
    },
    REAL_ENGINE_TIMEOUT_MS
  );
});
