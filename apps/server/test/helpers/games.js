/**
 * Splits the moves of a game.
 *
 * @param {string} text The moves in UCI, with a space between two.
 * @returns {readonly string[]} The moves.
 */
function toMoves(text) {
  return Object.freeze(text.split(' '));
}

/** The fool's mate: black wins with its second move. */
export const BLACK_MATES = toMoves('f2f3 e7e5 g2g4 d8h4');

/** The scholar's mate: white wins with its fourth move. */
export const WHITE_MATES = toMoves('e2e4 e7e5 d1h5 b8c6 f1c4 g8f6 h5f7');

/** The shortest stalemate known: black, to move, has no legal move. */
export const STALEMATE = toMoves(
  'e2e3 a7a5 d1h5 a8a6 h5a5 h7h5 h2h4 a6h6 a5c7 f7f6 c7d7 e8f7 d7b7 d8d3 b7b8 d3h7 b8c8 f7g6 c8e6'
);

/** The starting position, three times. */
export const REPETITION = toMoves('g1f3 g8f6 f3g1 f6g8 g1f3 g8f6 f3g1 f6g8');

/** Fifty moves of each side without a capture or a pawn move. */
export const FIFTY_MOVES = toMoves(
  [
    'b1c3 g8h6 g1h3 h6f5 c3d5 f5g3 a1b1 b8c6 h1g1 c6e5 d5e3 e5g4 e3c4 h8g8 c4a3 g4h6 g1h1 h6g4',
    'h3f4 g4h6 a3b5 h6g4 f4d5 g3e4 d5c3 e4g3 h1g1 a8b8 g1h1 b8a8 c3e4 g4h6 e4c5 h6g4 b5d4 g3f5',
    'c5a4 g4e3 d4c6 a8b8 c6b4 f5d4 b4a6 d4b3 h1g1 b3a5 b1a1 e3f5 a6c5 f5d4 c5d3 g8h8 a1b1 d4e6',
    'd3e5 e6f4 e5d3 f4g6 d3c5 b8a8 c5e4 a8b8 a4c5 g6h4 e4c3 a5b3 c5d3 b8a8 b1a1 b3a5 c3d5 h4g6',
    'd5b4 g6f4 d3c5 f4d5 c5a4 d5e3 a4c5 e3d5 c5d3 a5b3 d3e5 d5c3 a1b1 h8g8 e5g6 g8h8 b4d5 c3e4',
    'd5c3 e4g3 g6e5 b3a5 e5d3 g3h1 c3a4 h1g3 d3f4 a5c6',
  ].join(' ')
);

/** A king and a knight against a king, after the last capture. */
export const INSUFFICIENT_MATERIAL = toMoves(
  [
    'a2a3 b7b6 d2d3 b6b5 c1e3 f7f6 e3a7 a8a7 e1d2 a7a3 a1a3 d7d5 c2c3 c8g4 d2c1 g4e2 g1e2 d8d6',
    'f2f4 d6f4 e2f4 c7c5 f4d5 h7h5 d5e7 f8e7 d1h5 h8h5 b2b4 c5b4 c3b4 h5h2 h1h2 e7b4 c1c2 b4a3',
    'b1a3 g8e7 a3b5 b8a6 c2b2 a6c5 g2g4 c5d3 f1d3 f6f5 g4f5 e7f5 d3f5 e8f8 h2h3 f8e8 h3d3 g7g5',
    'd3g3 e8f7 g3g5 f7f6 b2a3 f6g5 b5c3 g5f5',
  ].join(' ')
);

/** A game that goes on: black is to move. */
export const UNFINISHED = toMoves('e2e4 e7e5 g1f3');

/** The id of a game, as a browser makes it. */
export const GAME_ID = '0b8f3c5e-6d1a-4f27-9c40-5a7e21d4b8f6';

/**
 * Makes the id of a game from a number, in the order of the numbers.
 *
 * @param {number} number The number, below 100.
 * @returns {string} The id.
 */
export function makeGameId(number) {
  return `${GAME_ID.slice(0, -2)}${String(number).padStart(2, '0')}`;
}

/**
 * Writes a finished game as `judgeGame` reads it, by default the fool's mate on one screen.
 *
 * @param {Partial<import('../../src/games/domain/types.js').FinishedGame>} [fields] The fields that
 *   differ.
 * @returns {import('../../src/games/domain/types.js').FinishedGame} The game.
 */
export function makeFinishedGame(fields = {}) {
  return {
    id: GAME_ID,
    mode: 'local',
    moves: [...BLACK_MATES],
    ending: null,
    level: null,
    playerColor: null,
    ...fields,
  };
}

/**
 * Writes a game as an account keeps it, by default the fool's mate on one screen.
 *
 * @param {Partial<import('../../src/games/application/saveFinishedGame.js').SavedGame>} [fields]
 *   The fields that differ.
 * @returns {import('../../src/games/application/saveFinishedGame.js').SavedGame} The game.
 */
export function makeSavedGame(fields = {}) {
  return {
    id: GAME_ID,
    mode: 'local',
    moves: [...BLACK_MATES],
    result: 'black',
    endReason: 'checkmate',
    endedAt: '2026-12-26T18:00:00.000Z',
    level: null,
    playerColor: null,
    ...fields,
  };
}
