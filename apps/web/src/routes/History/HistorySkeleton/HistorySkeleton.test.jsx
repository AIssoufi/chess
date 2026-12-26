import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { HistorySkeleton } from './HistorySkeleton.jsx';

/** Finds the shapes, which the roles leave out since screen readers do not get them. */
function findShapes(container) {
  return container.querySelector('[aria-hidden="true"]');
}

describe('HistorySkeleton', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('shows nothing during the first 200 ms, then says that the games are coming', () => {
    const { container } = render(<HistorySkeleton isPhone={false} />);
    act(() => vi.advanceTimersByTime(199));
    expect(container.firstElementChild.childElementCount).toBe(0);
    expect(container.firstElementChild.getAttribute('aria-busy')).toBe('true');

    act(() => vi.advanceTimersByTime(1));

    expect(screen.getByRole('status').textContent).toBe('Chargement de vos parties…');
  });

  it('draws the card, the header and four rows of the table on a computer', () => {
    const { container } = render(<HistorySkeleton isPhone={false} />);
    act(() => vi.advanceTimersByTime(200));

    const shapes = findShapes(container);
    expect(shapes.classList).toContain('game-table');
    expect(shapes.querySelectorAll('thead .ec-skeleton')).toHaveLength(5);
    const rows = [...shapes.querySelectorAll('tbody tr')];
    expect(rows.map((row) => row.querySelectorAll('.ec-skeleton').length)).toEqual([5, 5, 5, 5]);
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('draws four rows of the list on a phone, without a card', () => {
    const { container } = render(<HistorySkeleton isPhone />);
    act(() => vi.advanceTimersByTime(200));

    const shapes = findShapes(container);
    expect(shapes.classList).toContain('game-list');
    const rows = [...shapes.querySelectorAll('.game-list__row')];
    expect(rows.map((row) => row.querySelectorAll('.ec-skeleton').length)).toEqual([4, 4, 4, 4]);
    expect(container.querySelector('.game-table')).toBeNull();
  });
});
