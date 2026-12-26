import { GAMES_PER_PAGE } from '../../../history/constants.js';

/**
 * @typedef {object} PagesParams
 * @property {number} wantedIndex The page that the player asked for, 0 for the first one.
 * @property {number} loadedCount How many pages are read.
 * @property {number} total How many games the account holds.
 * @property {boolean} hasMore Whether the account holds games that are not read yet.
 */

/**
 * @typedef {object} PagesView
 * @property {number} shownIndex The page to show: the one wanted once it is read, the last one read
 *   until then, as when the next page is on its way or did not come.
 * @property {number} pageCount How many pages there are.
 * @property {boolean} hasPrevious Whether a page comes before the one shown.
 * @property {boolean} hasNext Whether a page comes after it, read or not.
 * @property {boolean} isNextLoaded Whether the page after it is read already.
 */

/**
 * Tells which page of the table to show, and what its buttons can do.
 *
 * @param {PagesParams} params
 * @returns {PagesView} The page shown and its neighbors.
 * @example
 * getPagesView({ wantedIndex: 0, loadedCount: 1, total: 11, hasMore: true });
 * // { shownIndex: 0, pageCount: 2, hasPrevious: false, hasNext: true, isNextLoaded: false }
 */
export function getPagesView({ wantedIndex, loadedCount, total, hasMore }) {
  const lastLoadedIndex = Math.max(loadedCount - 1, 0);
  const shownIndex = Math.min(wantedIndex, lastLoadedIndex);
  const isNextLoaded = shownIndex < lastLoadedIndex;
  // The total counts a game that ended elsewhere since the first page, which no page holds: once
  // everything is read, the pages read are all there is.
  const pageCount = hasMore ? Math.ceil(total / GAMES_PER_PAGE) : loadedCount;
  return {
    shownIndex,
    pageCount: Math.max(pageCount, 1),
    hasPrevious: shownIndex > 0,
    hasNext: isNextLoaded || hasMore,
    isNextLoaded,
  };
}
