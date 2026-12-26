import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useAnswerError } from './useAnswerError.js';

/** What `useMutation` gives before the first request, and after `reset()` or a success. */
const NO_ERROR = Object.freeze({ error: null, isPending: false });

/** What `useMutation` gives while a request waits for its answer: it has forgotten the last error. */
const PENDING = Object.freeze({ error: null, isPending: true });

/**
 * What `useMutation` gives after a refusal, with an error of its own for each answer.
 *
 * @param {string} [message] The message of the error.
 */
function refuse(message = 'refused') {
  return { error: new Error(message), isPending: false };
}

/**
 * Renders the hook for a mutation, whose next states `rerender` takes.
 *
 * @param {object} [mutation] The first state of the mutation.
 */
function renderAnswerError(mutation = NO_ERROR) {
  return renderHook(useAnswerError, { initialProps: mutation });
}

describe('useAnswerError', () => {
  it('has no error before the first request, nor while it waits', () => {
    const { result, rerender } = renderAnswerError();
    expect(result.current.error).toBeNull();

    rerender(PENDING);

    expect(result.current.error).toBeNull();
  });

  it('keeps the error, under the same number, until the next answer', () => {
    const { result, rerender } = renderAnswerError();
    const refusal = refuse();
    rerender(refusal);
    const { answerId } = result.current;
    expect(result.current.error).toBe(refusal.error);

    rerender(PENDING);
    rerender(PENDING);

    expect(result.current).toEqual({ error: refusal.error, answerId });
  });

  it.each([
    ['the same reason', 'refused'],
    ['another reason', 'too many requests'],
  ])('gives the error of a new refusal for %s, under a new number', (_case, message) => {
    const { result, rerender } = renderAnswerError();
    rerender(refuse());
    const firstId = result.current.answerId;
    rerender(PENDING);
    const refusal = refuse(message);

    rerender(refusal);

    expect(result.current.error).toBe(refusal.error);
    expect(result.current.answerId).not.toBe(firstId);
  });

  it('forgets the error once the request succeeds', () => {
    const { result, rerender } = renderAnswerError();
    rerender(refuse());
    rerender(PENDING);

    rerender(NO_ERROR);

    expect(result.current.error).toBeNull();
  });

  it('forgets the error at once when the form resets the mutation', () => {
    const { result, rerender } = renderAnswerError();
    rerender(refuse());

    rerender(NO_ERROR);

    expect(result.current.error).toBeNull();
  });

  it('never shows a render without the error between two states of the mutation', () => {
    const shown = [];
    const refusal = refuse();
    const { rerender } = renderHook(
      (mutation) => {
        const { error } = useAnswerError(mutation);
        shown.push(error);
      },
      { initialProps: refusal }
    );

    rerender(PENDING);

    expect(new Set(shown)).toEqual(new Set([refusal.error]));
  });

  it.each([
    ['no mutation', undefined],
    ['an empty one', {}],
    ['one without values', { error: undefined, isPending: undefined }],
  ])('has no error for %s', (_case, mutation) => {
    const { result } = renderHook(() => useAnswerError(mutation));

    expect(result.current.error).toBeNull();
  });
});
