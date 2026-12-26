import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useDelay } from './useDelay.js';

const DELAY_MS = 200;

describe('useDelay', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('turns true once the delay has passed, not before', () => {
    const { result } = renderHook(() => useDelay(DELAY_MS));
    expect(result.current).toBe(false);

    act(() => vi.advanceTimersByTime(DELAY_MS - 1));
    expect(result.current).toBe(false);

    act(() => vi.advanceTimersByTime(1));
    expect(result.current).toBe(true);
  });

  it('waits again for a new delay', () => {
    const { result, rerender } = renderHook(useDelay, { initialProps: DELAY_MS });
    act(() => vi.advanceTimersByTime(DELAY_MS));

    rerender(2 * DELAY_MS);
    expect(result.current).toBe(false);

    act(() => vi.advanceTimersByTime(2 * DELAY_MS));
    expect(result.current).toBe(true);
  });

  it('stops its timer with the component', () => {
    const { unmount } = renderHook(() => useDelay(DELAY_MS));

    unmount();

    expect(vi.getTimerCount()).toBe(0);
  });
});
