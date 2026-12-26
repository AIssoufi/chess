import { DRAW_REASONS } from '@chess/rules';

/** How a game of the history was played. */
export const GAME_MODES = Object.freeze({ local: 'local', computer: 'computer' });

/** The ends that the moves do not show, which the players declare. */
export const DECLARED_ENDINGS = Object.freeze({
  resignation: 'resignation',
  agreement: 'agreement',
});

/** How a game ended: by its position, or by what the players declared. */
export const END_REASONS = Object.freeze({
  checkmate: 'checkmate',
  stalemate: 'stalemate',
  ...DRAW_REASONS,
  ...DECLARED_ENDINGS,
});

/** The result of a game without a winner; the others are the color that won. */
export const DRAW_RESULT = 'draw';

/** The most half-moves of a game that an account keeps. */
export const MAX_HALF_MOVES = 1000;

/** The levels of the computer, from the weakest to the strongest. */
export const COMPUTER_LEVEL_RANGE = Object.freeze({ min: 1, max: 8 });
