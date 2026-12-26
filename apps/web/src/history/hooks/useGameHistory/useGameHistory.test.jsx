import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useAccount } from '../../../account/hooks/useAccount/useAccount.js';
import {
  createAccountWrapper,
  jsonResponse,
  markSignedIn,
  resetAccountState,
  stubAccountApi,
} from '../../../account/test-utils.js';
import { buildGames, buildHistoryRoutes } from '../../test-utils.js';
import { useGameHistory } from './useGameHistory.js';

const SECOND_PAGE_PATH = '/api/games?cursor=game-10';
const SERVER_ERROR = Object.freeze({ status: 503, body: { code: 'ACCOUNTS_UNAVAILABLE' } });

/** Renders the hook for an account, which `rerender` can change. */
function renderHistory(accountId = 'user-1') {
  return renderHook(useGameHistory, {
    wrapper: createAccountWrapper(),
    initialProps: { accountId },
  });
}

/** Reads the ids of the games, page by page. */
function readIds({ current }) {
  return current.pages.map((games) => games.map(({ id }) => id));
}

/** Lets TanStack Query tell the hook what changed, which it does in a timer. */
function settle() {
  return act(() => new Promise((resolve) => setTimeout(resolve, 0)));
}

/** Asks for the next page, until the hook shows how it went. */
async function loadMore(result) {
  await act(() => result.current.loadMore());
  await settle();
}

afterEach(() => {
  resetAccountState();
  vi.unstubAllGlobals();
});

describe('useGameHistory', () => {
  it('waits for the account before it asks for the games', async () => {
    const fetchStub = stubAccountApi(buildHistoryRoutes(buildGames(1)));

    const { result, rerender } = renderHistory(null);

    expect(result.current).toMatchObject({ pages: [], total: null, error: null, hasMore: false });
    expect(fetchStub).not.toHaveBeenCalled();
    rerender({ accountId: 'user-1' });
    await waitFor(() => expect(readIds(result)).toEqual([['game-1']]));
  });

  it('reads the first page, then the next one when asked', async () => {
    stubAccountApi(buildHistoryRoutes(buildGames(11)));
    const { result } = renderHistory();
    await waitFor(() => expect(result.current.total).toBe(11));
    expect(result.current.pages).toHaveLength(1);
    expect(result.current.hasMore).toBe(true);
    expect(result.current.readAt).toBeGreaterThan(0);

    await loadMore(result);

    expect(readIds(result)[1]).toEqual(['game-11']);
    expect(result.current).toMatchObject({ hasMore: false, isLoadingMore: false, moreError: null });
  });

  it('gives no page for an account without any game', async () => {
    stubAccountApi(buildHistoryRoutes([]));

    const { result } = renderHistory();

    await waitFor(() => expect(result.current.total).toBe(0));
    expect(result.current).toMatchObject({ pages: [], hasMore: false });
  });

  it('leaves an empty page out, as when a game of the total is on no page', async () => {
    const games = buildGames(10);
    stubAccountApi({
      '/api/games': { body: { games, total: 11 } },
      [SECOND_PAGE_PATH]: { body: { games: [], total: 11 } },
    });
    const { result } = renderHistory();
    await waitFor(() => expect(result.current.hasMore).toBe(true));

    await loadMore(result);

    expect(result.current.pages).toHaveLength(1);
    expect(result.current.hasMore).toBe(false);
  });

  it('says why nothing came, then reads again', async () => {
    const routes = { '/api/games': SERVER_ERROR };
    stubAccountApi(routes);
    const { result } = renderHistory();
    await waitFor(() =>
      expect(result.current.error).toMatchObject({ code: 'ACCOUNTS_UNAVAILABLE' })
    );

    Object.assign(routes, buildHistoryRoutes(buildGames(1)));
    await act(() => result.current.retry());

    await waitFor(() => expect(result.current).toMatchObject({ total: 1, error: null }));
  });

  it('keeps the games read when the next page does not come, then asks for it again', async () => {
    const routes = buildHistoryRoutes(buildGames(11));
    const nextPage = routes[SECOND_PAGE_PATH];
    routes[SECOND_PAGE_PATH] = SERVER_ERROR;
    stubAccountApi(routes);
    const { result } = renderHistory();
    await waitFor(() => expect(result.current.total).toBe(11));

    await loadMore(result);
    expect(result.current.moreError).toMatchObject({ code: 'ACCOUNTS_UNAVAILABLE' });
    expect(result.current).toMatchObject({ error: null, hasMore: true });
    expect(result.current.pages).toHaveLength(1);

    routes[SECOND_PAGE_PATH] = nextPage;
    await loadMore(result);
    expect(result.current.moreError).toBeNull();
    expect(result.current.pages).toHaveLength(2);
  });

  it('keeps the games on the screen, without an error, when a later reading fails', async () => {
    const routes = buildHistoryRoutes(buildGames(1));
    stubAccountApi(routes);
    const { result } = renderHistory();
    await waitFor(() => expect(result.current.total).toBe(1));

    routes['/api/games'] = SERVER_ERROR;
    await act(() => result.current.retry());
    await settle();

    expect(result.current).toMatchObject({ total: 1, error: null, moreError: null });
  });

  it('reads the next page after a reading under way, which it does not stop', async () => {
    const routes = buildHistoryRoutes(buildGames(11));
    const fetchStub = stubAccountApi(routes);
    const { result } = renderHistory();
    await waitFor(() => expect(result.current.total).toBe(11));
    let answer;
    fetchStub.mockImplementationOnce(() => new Promise((resolve) => (answer = resolve)));
    act(() => void result.current.retry());
    await settle();
    expect(fetchStub).toHaveBeenCalledTimes(2);

    let loading;
    act(() => {
      loading = result.current.loadMore();
    });
    expect(fetchStub).toHaveBeenCalledTimes(2);
    await act(async () => {
      answer(jsonResponse(routes['/api/games']));
      await loading;
    });

    expect(fetchStub).toHaveBeenCalledTimes(3);
    await waitFor(() => expect(result.current.pages).toHaveLength(2));
  });

  it('never shows the games of an account to another one', async () => {
    const routes = buildHistoryRoutes(buildGames(2));
    const fetchStub = stubAccountApi(routes);
    const { result, rerender } = renderHistory('user-1');
    await waitFor(() => expect(result.current.total).toBe(2));

    fetchStub.mockImplementationOnce(() => new Promise(() => {}));
    rerender({ accountId: 'user-2' });

    expect(result.current).toMatchObject({ pages: [], total: null });
  });

  it.each([
    ['ended', { status: 401, body: { code: 'UNAUTHORIZED' } }],
    ['is of another player', { status: 409, body: { code: 'OTHER_ACCOUNT' } }],
  ])('has the account read again when the session %s', async (_case, answer) => {
    const account = { body: { id: 'user-1' } };
    const fetchStub = stubAccountApi({ '/api/me': account, '/api/games': answer });
    const countReadings = () => fetchStub.mock.calls.filter(([path]) => path === '/api/me').length;
    markSignedIn();

    const { result } = renderHook(
      () => {
        const accountId = useAccount().account?.id ?? null;
        return useGameHistory({ accountId });
      },
      { wrapper: createAccountWrapper() }
    );

    await waitFor(() => expect(result.current.error).toMatchObject(answer.body));
    await waitFor(() => expect(countReadings()).toBeGreaterThan(1));
  });
});
