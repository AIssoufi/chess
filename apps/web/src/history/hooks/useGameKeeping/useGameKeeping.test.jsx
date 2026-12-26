import { act, renderHook, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createAccountWrapper,
  markSignedIn,
  resetAccountState,
  stubAccountApi,
} from '../../../account/test-utils.js';
import { FOOLS_MATE, playGame } from '../../../game/test-utils.js';
import { ACCOUNT_WAIT_MS } from '../../constants.js';
import { useGameKeeping } from './useGameKeeping.js';

/** The ids of two games. */
const FIRST_ID = '0b9f1f3e-6c1f-4b8e-9d0a-3f5b2c7d8e9f';
const SECOND_ID = '1c8e2a4d-7b2f-4c9e-8a1b-4a6c3d8e9f0a';

/** An account as `GET /api/me` gives it. */
const ACCOUNT = Object.freeze({ id: 'user-1', email: 'adam@exemple.fr', pseudo: 'Issoufi' });

/** The views of a game before its first move, going on and ended by a checkmate. */
const NEW_VIEW = playGame().view;
const ONGOING_VIEW = playGame(FOOLS_MATE.slice(0, 3)).view;
const OVER_VIEW = playGame(FOOLS_MATE).view;

/** A game given up before its first move. */
const GIVEN_UP_VIEW = Object.freeze({
  ...NEW_VIEW,
  isOver: true,
  outcome: { ...NEW_VIEW.outcome, outcome: 'resignation', winner: 'black' },
});

/**
 * Follows a game on one screen, from a view.
 *
 * @param {import('../../../game/types.js').GameView} view The view that the screen opens on.
 */
function followGame(view) {
  const rendered = renderHook((props) => useGameKeeping({ mode: 'local', ...props }), {
    initialProps: { id: FIRST_ID, view },
    wrapper: createAccountWrapper(),
  });
  return { ...rendered, show: (id, nextView) => rendered.rerender({ id, view: nextView }) };
}

/** Reads the bodies of the games that the API received, in order. */
function readSentGames(fetchStub) {
  return fetchStub.mock.calls
    .filter(([path]) => path === '/api/games')
    .map(([, init]) => JSON.parse(init.body));
}

/** How long the answers of the stub take at most, in milliseconds. */
const ANSWERS_DELAY_MS = 30;

/** Lets the requests that are on their way come back. */
const settle = () =>
  act(async () => {
    await new Promise((resolve) => {
      setTimeout(resolve, ANSWERS_DELAY_MS);
    });
  });

/**
 * Makes the API give the account only when the test says so.
 *
 * @param {import('../../../account/test-utils.js').TestResponse} answer The answer of `/api/me`.
 */
function stubSlowAccount(answer) {
  const { promise, resolve } = Promise.withResolvers();
  const fetchStub = stubAccountApi({
    '/api/me': () => promise.then(() => answer),
    '/api/games': { body: {} },
  });
  return { fetchStub, answerAccount: () => act(async () => resolve()) };
}

afterEach(() => {
  resetAccountState();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('useGameKeeping', () => {
  it('sends a game once, when it ends, to the account of the player', async () => {
    const fetchStub = stubAccountApi({ '/api/me': { body: ACCOUNT }, '/api/games': { body: {} } });
    markSignedIn();
    const { show } = followGame(NEW_VIEW);
    await settle();
    show(FIRST_ID, ONGOING_VIEW);
    expect(readSentGames(fetchStub)).toEqual([]);

    show(FIRST_ID, OVER_VIEW);
    show(FIRST_ID, { ...OVER_VIEW });
    await settle();

    expect(readSentGames(fetchStub)).toEqual([
      {
        accountId: 'user-1',
        id: FIRST_ID,
        mode: 'local',
        moves: [...FOOLS_MATE],
        ending: null,
        level: null,
        playerColor: null,
      },
    ]);
  });

  it('sends the next game too, with its own id', async () => {
    const fetchStub = stubAccountApi({ '/api/me': { body: ACCOUNT }, '/api/games': { body: {} } });
    markSignedIn();
    const { show } = followGame(ONGOING_VIEW);
    await settle();

    show(FIRST_ID, OVER_VIEW);
    show(SECOND_ID, NEW_VIEW);
    show(SECOND_ID, OVER_VIEW);
    await settle();

    expect(readSentGames(fetchStub).map(({ id }) => id)).toEqual([FIRST_ID, SECOND_ID]);
  });

  it('sends nothing for a game that was over when the screen opened', async () => {
    const fetchStub = stubAccountApi({ '/api/me': { body: ACCOUNT }, '/api/games': { body: {} } });
    markSignedIn();
    followGame(OVER_VIEW);
    await settle();

    expect(readSentGames(fetchStub)).toEqual([]);
  });

  it('sends nothing for a game given up before its first move', async () => {
    const fetchStub = stubAccountApi({ '/api/me': { body: ACCOUNT }, '/api/games': { body: {} } });
    markSignedIn();
    const { show } = followGame(NEW_VIEW);
    await settle();
    show(FIRST_ID, GIVEN_UP_VIEW);
    await settle();

    expect(readSentGames(fetchStub)).toEqual([]);
  });

  it('sends nothing for a visitor, even after a sign-in', async () => {
    const fetchStub = stubAccountApi({ '/api/me': { body: ACCOUNT }, '/api/games': { body: {} } });
    const { show } = followGame(ONGOING_VIEW);
    show(FIRST_ID, OVER_VIEW);
    act(markSignedIn);
    await waitFor(() => expect(fetchStub).toHaveBeenCalledWith('/api/me', expect.anything()));
    await settle();

    expect(readSentGames(fetchStub)).toEqual([]);
  });

  it('waits for the account of a player who is signed in', async () => {
    const { fetchStub, answerAccount } = stubSlowAccount({ body: ACCOUNT });
    markSignedIn();
    const { show } = followGame(ONGOING_VIEW);
    show(FIRST_ID, OVER_VIEW);
    show(SECOND_ID, NEW_VIEW);
    expect(readSentGames(fetchStub)).toEqual([]);

    await answerAccount();
    await settle();

    expect(readSentGames(fetchStub)).toMatchObject([{ id: FIRST_ID, accountId: 'user-1' }]);
  });

  it('drops the game when the session turns out to be over', async () => {
    const { fetchStub, answerAccount } = stubSlowAccount({ status: 401, body: {} });
    markSignedIn();
    const { show } = followGame(ONGOING_VIEW);
    show(FIRST_ID, OVER_VIEW);

    await answerAccount();
    await settle();

    expect(readSentGames(fetchStub)).toEqual([]);
  });

  it('drops the game when the account comes too late for its date', async () => {
    const { fetchStub, answerAccount } = stubSlowAccount({ body: ACCOUNT });
    markSignedIn();
    const { show } = followGame(ONGOING_VIEW);
    const endedAtMs = Date.now();
    vi.spyOn(Date, 'now').mockReturnValue(endedAtMs);
    show(FIRST_ID, OVER_VIEW);
    Date.now.mockReturnValue(endedAtMs + ACCOUNT_WAIT_MS + 1);

    await answerAccount();
    await settle();

    expect(readSentGames(fetchStub)).toEqual([]);
  });
});
