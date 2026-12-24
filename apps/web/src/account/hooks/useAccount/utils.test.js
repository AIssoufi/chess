import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { askPatiently, getAccountState } from './utils.js';

/** An account as `GET /api/me` gives it. */
const ACCOUNT = Object.freeze({ id: 'user-1', email: 'adam@exemple.fr', pseudo: 'Issoufi' });

describe('getAccountState', () => {
  it('names a player signed in, with the account', () => {
    expect(getAccountState({ isSignedIn: true, data: ACCOUNT })).toEqual({
      status: 'signedIn',
      account: ACCOUNT,
    });
  });

  it('waits for the API while it has not answered', () => {
    expect(getAccountState({ isSignedIn: true, data: undefined })).toEqual({
      status: 'pending',
      account: null,
    });
  });

  it.each([
    ['a session that the API does not know', { isSignedIn: true, data: null }],
    ['a browser without a session', { isSignedIn: false, data: ACCOUNT }],
    ['a value of the session that is not true', { isSignedIn: 'true', data: ACCOUNT }],
  ])('names a visitor for %s', (_case, params) => {
    expect(getAccountState(params)).toEqual({ status: 'visitor', account: null });
  });

  it.each([['text'], [42], [true]])('keeps waiting for an answer %j that is no account', (data) => {
    expect(getAccountState({ isSignedIn: true, data }).status).toBe('pending');
  });
});

describe('askPatiently', () => {
  /** How long the function waits after the first failure, then after the second one. */
  const DELAYS_MS = Object.freeze([100, 300]);

  /** Longer than every delay. */
  const LONG_WAIT_MS = 10_000;

  /** What the request fails with. */
  const FAILURE = new Error('no answer');

  /**
   * Starts to ask.
   *
   * @param {object} params
   * @param {import('vitest').Mock} params.ask The request.
   * @param {readonly number[]} [params.delaysMs] The delays; `DELAYS_MS` by default.
   * @param {boolean} [params.isAllowed] Whether a request may leave at first; `true` by default.
   */
  const start = ({ ask, delaysMs = DELAYS_MS, isAllowed = true }) => {
    const controller = new AbortController();
    const listeners = new Set();
    const state = { isAllowed };
    const getSignal = vi.fn(() => controller.signal);
    const onAnswer = vi.fn();
    const onFailure = vi.fn();
    askPatiently({
      ask,
      delaysMs,
      canAsk: () => state.isAllowed,
      subscribeToRestart: (listener) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
      getSignal,
    }).then(onAnswer, onFailure);
    const restart = () => {
      for (const listener of [...listeners]) listener();
    };
    return { state, listeners, controller, getSignal, onAnswer, onFailure, restart };
  };

  /** @param {number} durationMs How long the clock runs, in milliseconds. */
  const wait = (durationMs) => vi.advanceTimersByTimeAsync(durationMs);

  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('sends the first request before the caller goes on', () => {
    const ask = vi.fn().mockResolvedValue('answer');

    start({ ask });

    expect(ask).toHaveBeenCalledTimes(1);
  });

  it('gives the first answer, without reading the signal nor leaving anything', async () => {
    const ask = vi.fn().mockResolvedValue('answer');
    const { listeners, getSignal, onAnswer } = start({ ask });

    await wait(0);

    expect(onAnswer).toHaveBeenCalledWith('answer');
    expect(ask).toHaveBeenCalledTimes(1);
    expect(getSignal).not.toHaveBeenCalled();
    expect(listeners.size).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('asks again exactly after each delay, then gives the last failure', async () => {
    const lastFailure = new Error('the last one');
    const ask = vi
      .fn()
      .mockRejectedValueOnce(FAILURE)
      .mockRejectedValueOnce(FAILURE)
      .mockRejectedValueOnce(lastFailure);
    const { listeners, onFailure } = start({ ask });

    await wait(DELAYS_MS[0] - 1);
    expect(ask).toHaveBeenCalledTimes(1);
    await wait(1);
    expect(ask).toHaveBeenCalledTimes(2);
    await wait(DELAYS_MS[1] - 1);
    expect(ask).toHaveBeenCalledTimes(2);
    expect(onFailure).not.toHaveBeenCalled();
    await wait(1);

    expect(ask).toHaveBeenCalledTimes(3);
    expect(onFailure).toHaveBeenCalledWith(lastFailure);
    expect(listeners.size).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('gives an answer that comes after a failure, and asks no more', async () => {
    const ask = vi.fn().mockRejectedValueOnce(FAILURE).mockResolvedValue(null);
    const { onAnswer } = start({ ask });

    await wait(LONG_WAIT_MS);

    expect(onAnswer).toHaveBeenCalledWith(null);
    expect(ask).toHaveBeenCalledTimes(2);
  });

  it('asks only once without any delay', async () => {
    const ask = vi.fn().mockRejectedValue(FAILURE);
    const { onFailure } = start({ ask, delaysMs: [] });

    await wait(LONG_WAIT_MS);

    expect(onFailure).toHaveBeenCalledWith(FAILURE);
    expect(ask).toHaveBeenCalledTimes(1);
  });

  it('asks nothing until it may, however long it takes', async () => {
    const ask = vi.fn().mockResolvedValue('answer');
    const { state, onAnswer, restart } = start({ ask, isAllowed: false });
    await wait(LONG_WAIT_MS);
    restart();
    await wait(LONG_WAIT_MS);
    expect(ask).not.toHaveBeenCalled();

    state.isAllowed = true;
    restart();
    await wait(0);

    expect(onAnswer).toHaveBeenCalledWith('answer');
    expect(ask).toHaveBeenCalledTimes(1);
  });

  it('holds the next request when it may no longer ask, then has all its delays again', async () => {
    const ask = vi.fn().mockRejectedValue(FAILURE);
    const { state, onFailure, restart } = start({ ask });
    await wait(DELAYS_MS[0]);
    expect(ask).toHaveBeenCalledTimes(2);

    state.isAllowed = false;
    await wait(LONG_WAIT_MS);
    expect(ask).toHaveBeenCalledTimes(2);

    state.isAllowed = true;
    restart();
    await wait(0);
    expect(ask).toHaveBeenCalledTimes(3);
    await wait(LONG_WAIT_MS);
    expect(ask).toHaveBeenCalledTimes(3 + DELAYS_MS.length);
    expect(onFailure).toHaveBeenCalledTimes(1);
  });

  it('starts its delays again at a new chance, never sooner than the first one', async () => {
    const ask = vi.fn().mockRejectedValue(FAILURE);
    const { restart } = start({ ask });
    await wait(DELAYS_MS[0]);
    expect(ask).toHaveBeenCalledTimes(2);

    restart();
    restart();
    await wait(DELAYS_MS[0] - 1);
    restart();
    expect(ask).toHaveBeenCalledTimes(2);
    await wait(1);
    expect(ask).toHaveBeenCalledTimes(3);

    await wait(LONG_WAIT_MS);
    expect(ask).toHaveBeenCalledTimes(3 + DELAYS_MS.length);
  });

  it('asks at once at a new chance that comes after the first delay', async () => {
    const ask = vi.fn().mockRejectedValue(FAILURE);
    const { restart } = start({ ask });
    await wait(DELAYS_MS[0]);
    await wait(DELAYS_MS[0]);
    expect(ask).toHaveBeenCalledTimes(2);

    restart();
    await wait(0);

    expect(ask).toHaveBeenCalledTimes(3);
  });

  it('waits for the request at work at a new chance during the last one', async () => {
    const ask = vi.fn().mockRejectedValue(FAILURE);
    const { onAnswer, onFailure, restart } = start({ ask });
    await wait(DELAYS_MS[0]);
    let failLastRequest;
    ask.mockImplementationOnce(() => new Promise((_, reject) => (failLastRequest = reject)));
    await wait(DELAYS_MS[1]);
    expect(ask).toHaveBeenCalledTimes(3);

    restart();
    await wait(LONG_WAIT_MS);
    expect(ask).toHaveBeenCalledTimes(3);

    ask.mockResolvedValue('answer');
    failLastRequest(FAILURE);
    await wait(DELAYS_MS[0]);

    expect(onAnswer).toHaveBeenCalledWith('answer');
    expect(onFailure).not.toHaveBeenCalled();
  });

  it.each([
    ['between two requests', true, 1],
    ['before it may ask', false, 0],
  ])('stops at once when nobody needs the answer %s', async (_, isAllowed, requestCount) => {
    const ask = vi.fn().mockRejectedValue(FAILURE);
    const { controller, listeners, onFailure, restart } = start({ ask, isAllowed });
    await wait(0);

    controller.abort();
    await wait(0);
    expect(onFailure).toHaveBeenCalledWith(controller.signal.reason);
    expect(listeners.size).toBe(0);
    expect(vi.getTimerCount()).toBe(0);

    restart();
    await wait(LONG_WAIT_MS);
    expect(ask).toHaveBeenCalledTimes(requestCount);
  });

  it.each([
    ['with delays', DELAYS_MS],
    ['with a delay of zero', [0]],
  ])('does not ask again when nobody needs the answer meanwhile, %s', async (_, delaysMs) => {
    const ask = vi.fn().mockRejectedValue(FAILURE);
    const { controller, onFailure } = start({ ask, delaysMs });
    controller.abort();

    await wait(LONG_WAIT_MS);

    expect(onFailure).toHaveBeenCalledWith(FAILURE);
    expect(ask).toHaveBeenCalledTimes(1);
  });
});
