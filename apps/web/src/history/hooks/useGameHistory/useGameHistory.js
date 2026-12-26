import { useInfiniteQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect } from 'react';
import { ACCOUNT_QUERY_KEY } from '../../../account/constants.js';
import { isOfAnotherSession } from '../../../account/utils.js';
import { fetchGames } from '../../api.js';
import { GAMES_QUERY_KEY } from '../../constants.js';
import { getNextCursor } from './utils.js';

/** The pages before the API answered: one array, so that a render without data changes nothing. */
const NO_PAGE = Object.freeze([]);

/**
 * @typedef {object} UseGameHistoryParams
 * @property {string | null} accountId The id of the account, `null` until the app knows it: the
 *   history waits for it.
 */

/**
 * @typedef {object} GameHistory
 * @property {import('../../api.js').HistoryGame[][]} pages The games read so far, the last to end
 *   first, page by page, without an empty page.
 * @property {number | null} total How many games the account holds, `null` until the API answered.
 * @property {number} readAt When the API last answered, in milliseconds since 1970; 0 before.
 * @property {Error | null} error Why there is nothing to show; `null` while it reads, and once a page
 *   is there, which stays on the screen when a later reading fails.
 * @property {() => Promise<unknown>} retry Reads the history again.
 * @property {boolean} hasMore Whether the account holds games that are not read yet.
 * @property {boolean} isLoadingMore Whether the next page is on its way.
 * @property {Error | null} moreError Why the next page did not come; `null` while it is asked again.
 * @property {() => Promise<void>} loadMore Reads the next page, once whatever is on its way came.
 */

/**
 * Reads the finished games of an account, a page at a time, and keeps them in the cache of TanStack
 * Query under the id of the account, so that no player sees the games of another one. A session that
 * ended, or that is the one of another player, has the account read again, which leads to the
 * sign-in or to the games of the right account. It needs a `QueryClientProvider` around it.
 *
 * @param {UseGameHistoryParams} params
 * @returns {GameHistory} The games and what reads the next ones.
 * @example
 * const { pages, total, hasMore, loadMore } = useGameHistory({ accountId: account.id });
 */
export function useGameHistory({ accountId }) {
  const queryClient = useQueryClient();
  const query = useInfiniteQuery({
    queryKey: [...GAMES_QUERY_KEY, accountId],
    queryFn: ({ pageParam }) => fetchGames(pageParam),
    initialPageParam: null,
    getNextPageParam: getNextCursor,
    enabled: accountId !== null,
  });
  // Read here rather than in `loadMore`: TanStack Query renders again only for what a render reads.
  const { data, error, isRefetching } = query;

  useEffect(() => {
    if (isOfAnotherSession(error)) queryClient.invalidateQueries({ queryKey: ACCOUNT_QUERY_KEY });
  }, [error, queryClient]);

  const loadMore = async () => {
    // A reading under way goes on rather than stops: it brings the games that ended since the last.
    if (isRefetching) await query.refetch({ cancelRefetch: false });
    await query.fetchNextPage({ cancelRefetch: false });
  };

  const isEmptyHanded = data === undefined;
  return {
    pages: data?.pages.map(({ games }) => games).filter((games) => games.length > 0) ?? NO_PAGE,
    total: data?.pages.at(-1)?.total ?? null,
    readAt: query.dataUpdatedAt,
    error: isEmptyHanded ? error : null,
    retry: query.refetch,
    hasMore: query.hasNextPage,
    isLoadingMore: query.isFetchingNextPage,
    moreError: query.isFetchNextPageError ? error : null,
    loadMore,
  };
}
