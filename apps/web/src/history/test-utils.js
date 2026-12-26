import { GAMES_API_PATH, GAMES_PER_PAGE } from './constants.js';

/** The day the last game of `buildGames` ended, at noon, far from a change of day. */
const LAST_GAME_DATE = Object.freeze({ year: 2026, monthIndex: 11, day: 20, hour: 12 });

/**
 * Builds a game of the history, as the API gives it: a win of the player with White, by checkmate,
 * against the computer at level 4.
 *
 * @param {Partial<import('./api.js').HistoryGame>} [changes] What differs from that game.
 * @returns {import('./api.js').HistoryGame} The game.
 */
export function buildGame(changes = {}) {
  return {
    id: 'game-1',
    mode: 'computer',
    result: 'white',
    endReason: 'checkmate',
    endedAt: '2026-12-20T12:00:00.000Z',
    level: 4,
    playerColor: 'white',
    ...changes,
  };
}

/**
 * Builds several games against the computer, the last to end first, one a day: `game-1` is the most
 * recent one, and the level of each game tells it from its neighbors.
 *
 * @param {number} count How many games.
 * @returns {import('./api.js').HistoryGame[]} The games.
 */
export function buildGames(count) {
  const { year, monthIndex, day, hour } = LAST_GAME_DATE;
  return Array.from({ length: count }, (_, index) =>
    buildGame({
      id: `game-${index + 1}`,
      level: (index % 8) + 1,
      endedAt: new Date(year, monthIndex, day - index, hour).toISOString(),
    })
  );
}

/**
 * Gives what `GET /api/games` answers for an account, as routes of `stubAccountApi`: a page of ten
 * games for no cursor, then one for the last game of each page.
 *
 * @param {import('./api.js').HistoryGame[]} games The games of the account, the last to end first.
 * @returns {Record<string, { body: import('./api.js').HistoryPage }>} The answer of each address.
 */
export function buildHistoryRoutes(games) {
  const total = games.length;
  const pageCount = Math.max(Math.ceil(total / GAMES_PER_PAGE), 1);
  const pages = Array.from({ length: pageCount }, (_, index) => {
    const start = index * GAMES_PER_PAGE;
    const cursor = games[start - 1]?.id;
    const path = cursor === undefined ? GAMES_API_PATH : `${GAMES_API_PATH}?cursor=${cursor}`;
    return [path, { body: { games: games.slice(start, start + GAMES_PER_PAGE), total } }];
  });
  return Object.fromEntries(pages);
}
