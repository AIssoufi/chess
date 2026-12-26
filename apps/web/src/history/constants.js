import { ACCOUNT_DATA_QUERY_KEY } from '../account/constants.js';

/** The path of the finished games of the account in the API of the Worker. */
export const GAMES_API_PATH = '/api/games';

/** The parameter of `GAMES_API_PATH` that asks for the games after one of them, by its id. */
export const CURSOR_PARAM = 'cursor';

/** How many games the API gives at once, the last ones first: a page of the history. */
export const GAMES_PER_PAGE = 10;

/** The modes of the games that an account keeps, as the API names them. */
export const GAME_MODES = Object.freeze({ local: 'local', computer: 'computer' });

/**
 * The endings that the players choose, which the moves alone do not tell the API: any other game
 * ends on its last position.
 */
export const CHOSEN_ENDINGS = Object.freeze({
  resignation: 'resignation',
  agreement: 'agreement',
});

/** The start of the key of the finished games in the cache of TanStack Query, before the account. */
export const GAMES_QUERY_KEY = Object.freeze([...ACCOUNT_DATA_QUERY_KEY, 'games']);

/**
 * How long a game that ended waits for the app to know the account of the player, in milliseconds.
 * The API dates a game when it receives it, so that a later sending would write a wrong date.
 */
export const ACCOUNT_WAIT_MS = 60_000;
