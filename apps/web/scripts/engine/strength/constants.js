import { join } from 'node:path';
import { ENGINE_FILES } from '../../../src/engine/constants.js';
import { ENGINE_FILE_COPIES, ENGINE_PACKAGE_DIR } from '../constants.js';

/**
 * The script of the engine that the site serves, in the `stockfish` package: the single-threaded
 * lite build, which Node.js runs as it is and which speaks UCI over its standard input and output.
 */
export const ENGINE_PROCESS_PATH = join(
  ENGINE_PACKAGE_DIR,
  ENGINE_FILE_COPIES.find(({ to }) => to === ENGINE_FILES.script).from
);

/** The UCI command that stops the engine. */
export const QUIT_COMMAND = 'quit';

/** The levels whose rating the script measures, by default: those that use `Skill Level`. */
export const MEASURED_LEVELS = Object.freeze([1, 2, 3, 4]);

/**
 * The levels that anchor the ratings, by default: they play at the `UCI_Elo` of their rating, which
 * the estimate keeps as it is. Levels 7 and 8 are left out, since the measured levels score next
 * to nothing against them.
 */
export const ANCHOR_LEVELS = Object.freeze([5, 6]);

/**
 * The most half-moves of a game, its opening included, after which it counts as a draw: a game of
 * the levels ends long before, by a mate or a draw rule.
 */
export const MAX_GAME_PLIES = 400;

/** The score of white in a game it wins, draws or loses. */
export const WHITE_SCORES = Object.freeze({ win: 1, draw: 0.5, loss: 0 });

/** Why a game ended, as the results of the script say it. */
export const TERMINATIONS = Object.freeze({
  checkmate: 'checkmate',
  stalemate: 'stalemate',
  moveLimit: 'move-limit',
});

/**
 * The openings that the games start from, in UCI, so that two levels play varied positions rather
 * than the same game again: the main lines of the common openings, a few moves deep, balanced
 * enough for either side. Each one is played twice by each pairing, each level taking white once.
 */
export const OPENINGS = Object.freeze(
  [
    { name: 'Ruy Lopez', moves: 'e2e4 e7e5 g1f3 b8c6 f1b5 a7a6' },
    { name: 'Italian Game', moves: 'e2e4 e7e5 g1f3 b8c6 f1c4 f8c5' },
    { name: 'Two Knights Defense', moves: 'e2e4 e7e5 g1f3 b8c6 f1c4 g8f6' },
    { name: 'Scotch Game', moves: 'e2e4 e7e5 g1f3 b8c6 d2d4 e5d4' },
    { name: 'Petrov Defense', moves: 'e2e4 e7e5 g1f3 g8f6 f3e5 d7d6' },
    { name: 'Vienna Game', moves: 'e2e4 e7e5 b1c3 g8f6 f2f4 d7d5' },
    { name: 'Sicilian Najdorf', moves: 'e2e4 c7c5 g1f3 d7d6 d2d4 c5d4 f3d4 g8f6 b1c3 a7a6' },
    { name: 'Sicilian Classical', moves: 'e2e4 c7c5 g1f3 b8c6 d2d4 c5d4 f3d4 g8f6 b1c3 d7d6' },
    { name: 'Sicilian Alapin', moves: 'e2e4 c7c5 c2c3 g8f6 e4e5 f6d5' },
    { name: 'French Winawer', moves: 'e2e4 e7e6 d2d4 d7d5 b1c3 f8b4' },
    { name: 'French Advance', moves: 'e2e4 e7e6 d2d4 d7d5 e4e5 c7c5' },
    { name: 'Caro-Kann Classical', moves: 'e2e4 c7c6 d2d4 d7d5 b1c3 d5e4 c3e4 c8f5' },
    { name: 'Scandinavian Defense', moves: 'e2e4 d7d5 e4d5 d8d5 b1c3 d5a5' },
    { name: 'Pirc Defense', moves: 'e2e4 d7d6 d2d4 g8f6 b1c3 g7g6' },
    { name: 'Alekhine Defense', moves: 'e2e4 g8f6 e4e5 f6d5 d2d4 d7d6' },
    { name: "Queen's Gambit Declined", moves: 'd2d4 d7d5 c2c4 e7e6 b1c3 g8f6' },
    { name: "Queen's Gambit Accepted", moves: 'd2d4 d7d5 c2c4 d5c4 g1f3 g8f6' },
    { name: 'Slav Defense', moves: 'd2d4 d7d5 c2c4 c7c6 g1f3 g8f6' },
    { name: "King's Indian Defense", moves: 'd2d4 g8f6 c2c4 g7g6 b1c3 f8g7 e2e4 d7d6' },
    { name: 'Nimzo-Indian Defense', moves: 'd2d4 g8f6 c2c4 e7e6 b1c3 f8b4' },
    { name: 'Grünfeld Defense', moves: 'd2d4 g8f6 c2c4 g7g6 b1c3 d7d5' },
    { name: 'Dutch Defense', moves: 'd2d4 f7f5 g2g3 g8f6 f1g2 e7e6' },
    { name: 'London System', moves: 'd2d4 d7d5 c1f4 g8f6 e2e3 e7e6' },
    { name: 'English Opening', moves: 'c2c4 e7e5 b1c3 g8f6 g1f3 b8c6' },
  ].map(({ name, moves }) => Object.freeze({ name, moves: Object.freeze(moves.split(' ')) }))
);

/** The Elo difference at which the stronger side is expected to score ten times more. */
export const ELO_SCALE = 400;

/** The precision that the ratings of the levels are rounded to: the hundred. */
export const ELO_ROUNDING_STEP = 100;

/**
 * How far below the lowest anchor and above the highest one an estimate may go: a level that wins
 * or loses all its games has no finite estimate, and stops there.
 */
export const ELO_SEARCH_MARGIN = 1500;

/** The most rounds of the estimate, which settles in a few dozen. */
export const MAX_ESTIMATE_ROUNDS = 1000;

/** The change of every rating, in Elo, under which the estimate has settled. */
export const ESTIMATE_TOLERANCE_ELO = 0.001;

/** The largest change of a rating in one round, in Elo, so that the estimate never overshoots. */
export const MAX_ESTIMATE_STEP_ELO = 400;
