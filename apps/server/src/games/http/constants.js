/** The path of the finished games of the signed-in player. */
export const GAMES_PATH = '/api/games';

/** What each method does on `GAMES_PATH`. */
export const GAMES_METHODS = Object.freeze({ read: 'GET', add: 'POST' });

/** The value of the `Allow` header of a 405 on `GAMES_PATH`. */
export const GAMES_ALLOW_HEADER = Object.values(GAMES_METHODS).join(', ');

/** The codes of the errors of `GAMES_PATH`, besides those of `API_ERROR_CODES`. */
export const GAMES_ERROR_CODES = Object.freeze({
  invalidGame: 'INVALID_GAME',
  otherAccount: 'OTHER_ACCOUNT',
});

/** The parameter of the address that asks for the games after one of them, by its id. */
export const CURSOR_PARAM = 'cursor';

/** The games of a page of the history. */
export const GAMES_PER_PAGE = 10;

/** A UUID as `crypto.randomUUID` writes it, in lowercase: the Worker lowercases the paths. */
export const GAME_ID_PATTERN = /^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

/** The most characters of a move in UCI: two squares and a promotion. */
export const MAX_UCI_LENGTH = 5;
