import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TOAST_DURATION_MS } from '../../constants.js';
import { useToast } from './useToast.js';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

/**
 * Shows a toast through the hook.
 *
 * @param {{ current: ReturnType<typeof useToast> }} result The result of `renderHook`.
 * @param {object} [request] The toast to show.
 */
function show(result, request) {
  act(() => {
    result.current.showToast(request);
  });
}

describe('useToast', () => {
  it('shows no toast at first', () => {
    const { result } = renderHook(() => useToast());

    expect(result.current.toast).toBeNull();
  });

  it('shows a toast with its text and tone', () => {
    const { result } = renderHook(() => useToast());

    show(result, { message: 'Enregistré', tone: 'ok' });

    expect(result.current.toast).toEqual({
      id: 1,
      message: 'Enregistré',
      tone: 'ok',
      durationMs: TOAST_DURATION_MS,
    });
  });

  it('keeps a toast for the time it asks for, over that of the hook', () => {
    const { result } = renderHook(() => useToast({ durationMs: 1000 }));
    show(result, { message: 'Pas enregistré', tone: 'error', durationMs: 6000 });

    act(() => {
      vi.advanceTimersByTime(5999);
    });
    expect(result.current.toast).not.toBeNull();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current.toast).toBeNull();
  });

  it('keeps the next toast for the time of the hook again', () => {
    const { result } = renderHook(() => useToast());
    show(result, { message: 'Pas enregistré', durationMs: 6000 });

    show(result, { message: 'Enregistré' });

    expect(result.current.toast.durationMs).toBe(TOAST_DURATION_MS);
  });

  it('hides the toast after 4 seconds, not before', () => {
    const { result } = renderHook(() => useToast());
    show(result, { message: 'Enregistré' });

    act(() => {
      vi.advanceTimersByTime(TOAST_DURATION_MS - 1);
    });
    expect(result.current.toast).not.toBeNull();

    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current.toast).toBeNull();
  });

  it('gives a new toast of the same text a new id, and its whole time again', () => {
    const { result } = renderHook(() => useToast());
    show(result, { message: 'Enregistré' });
    act(() => {
      vi.advanceTimersByTime(TOAST_DURATION_MS - 1000);
    });

    show(result, { message: 'Enregistré' });
    act(() => {
      vi.advanceTimersByTime(TOAST_DURATION_MS - 1);
    });

    expect(result.current.toast).toMatchObject({ id: 2, message: 'Enregistré' });
  });

  it('keeps a toast for the duration it is given', () => {
    const { result } = renderHook(() => useToast({ durationMs: 1000 }));
    show(result, { message: 'Enregistré' });

    act(() => {
      vi.advanceTimersByTime(1000);
    });

    expect(result.current.toast).toBeNull();
  });

  it.each([0, -1, NaN, Infinity, '1000', null])(
    'keeps a toast 4 seconds for the duration %j',
    (durationMs) => {
      const { result } = renderHook(() => useToast({ durationMs }));
      show(result, { message: 'Enregistré' });

      act(() => {
        vi.advanceTimersByTime(TOAST_DURATION_MS - 1);
      });
      expect(result.current.toast).not.toBeNull();

      act(() => {
        vi.advanceTimersByTime(1);
      });
      expect(result.current.toast).toBeNull();
    }
  );

  it.each([undefined, {}, { message: 7 }])('shows an empty text for the request %j', (request) => {
    const { result } = renderHook(() => useToast());

    show(result, request);

    expect(result.current.toast).toMatchObject({ message: '' });
  });

  it('clears its timer when the screen leaves', () => {
    const { result, unmount } = renderHook(() => useToast());
    show(result, { message: 'Enregistré' });

    unmount();

    expect(vi.getTimerCount()).toBe(0);
  });

  it('keeps the same function to show a toast from one render to the next', () => {
    const { result, rerender } = renderHook(() => useToast());
    const { showToast } = result.current;

    rerender();

    expect(result.current.showToast).toBe(showToast);
  });
});
