import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HistorySkeleton } from './HistorySkeleton.jsx';

describe('HistorySkeleton', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows nothing during the first 200 ms, then the shapes of the rows', () => {
    const { container } = render(<HistorySkeleton />);
    act(() => vi.advanceTimersByTime(199));
    expect(container.firstElementChild.childElementCount).toBe(0);
    expect(container.firstElementChild.getAttribute('aria-busy')).toBe('true');

    act(() => vi.advanceTimersByTime(1));

    expect(screen.getByRole('status').textContent).toBe('Chargement de vos parties…');
    expect(container.querySelectorAll('.history-skeleton__row')).toHaveLength(4);
  });
});
