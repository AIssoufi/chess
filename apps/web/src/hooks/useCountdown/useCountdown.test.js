import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useCountdown } from './useCountdown.js';

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('useCountdown', () => {
  it('starts at 0', () => {
    const { result } = renderHook(useCountdown);

    expect(result.current.secondsLeft).toBe(0);
  });

  it('counts the seconds down, then stops reading the clock', () => {
    const { result } = renderHook(useCountdown);

    act(() => result.current.start(3));
    expect(result.current.secondsLeft).toBe(3);

    act(() => vi.advanceTimersByTime(1000));
    expect(result.current.secondsLeft).toBe(2);

    act(() => vi.advanceTimersByTime(2000));
    expect(result.current.secondsLeft).toBe(0);
    expect(vi.getTimerCount()).toBe(0);
  });

  it('starts again for the whole time', () => {
    const { result } = renderHook(useCountdown);
    act(() => result.current.start(60));
    act(() => vi.advanceTimersByTime(50_000));

    act(() => result.current.start(60));

    expect(result.current.secondsLeft).toBe(60);
  });

  it('keeps the same start from one render to the next', () => {
    const { result, rerender } = renderHook(useCountdown);
    const { start } = result.current;

    rerender();

    expect(result.current.start).toBe(start);
  });

  it('stops reading the clock when it leaves the page', () => {
    const { result, unmount } = renderHook(useCountdown);
    act(() => result.current.start(60));

    unmount();

    expect(vi.getTimerCount()).toBe(0);
  });
});
