import { act, render } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HistoryCountSkeleton } from './HistoryCountSkeleton.jsx';

describe('HistoryCountSkeleton', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('keeps the line of the number from the start, and shows its bar after 200 ms', () => {
    const { container } = render(<HistoryCountSkeleton />);
    const line = container.firstElementChild;
    act(() => vi.advanceTimersByTime(199));
    expect(line.classList).toContain('history__count');
    expect(line.childElementCount).toBe(0);

    act(() => vi.advanceTimersByTime(1));

    expect(line.querySelectorAll('.ec-skeleton')).toHaveLength(1);
  });

  it('says nothing to screen readers', () => {
    const { container } = render(<HistoryCountSkeleton />);

    expect(container.firstElementChild.getAttribute('aria-hidden')).toBe('true');
  });
});
