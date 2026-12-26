/** @typedef {import('../../api.js').HistoryPage} HistoryPage */

/**
 * Counts the games of the pages read so far.
 *
 * @param {HistoryPage[]} pages The pages.
 * @returns {number} How many games they hold together.
 */
export function countLoadedGames(pages) {
  return pages.reduce((count, { games }) => count + games.length, 0);
}

/**
 * Gives what asks for the page after the last one read, as `getNextPageParam` of TanStack Query.
 *
 * @param {HistoryPage} lastPage The last page read.
 * @param {HistoryPage[]} pages Every page read, the last one included.
 * @returns {string | undefined} The id of the last game read, `undefined` when the account holds no
 *   other game: all of them are read, or the last page came empty, as when games ended elsewhere
 *   since the first page raised the total.
 * @example
 * getNextCursor({ games: [{ id: 'a' }], total: 2 }, [{ games: [{ id: 'a' }], total: 2 }]); // 'a'
 */
export function getNextCursor(lastPage, pages) {
  const isEveryGameLoaded = countLoadedGames(pages) >= lastPage.total;
  return isEveryGameLoaded ? undefined : lastPage.games.at(-1)?.id;
}
