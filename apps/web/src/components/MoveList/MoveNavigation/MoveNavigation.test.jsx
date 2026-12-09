import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MoveNavigation } from './MoveNavigation.jsx';

/** The names of the buttons, in their order. */
const NAMES = Object.freeze(['Premier coup', 'Coup précédent', 'Coup suivant', 'Dernier coup']);

/** Reads which buttons are disabled, by their name. */
function readDisabledButtons() {
  return NAMES.filter(
    (name) => screen.getByRole('button', { name }).getAttribute('aria-disabled') === 'true'
  );
}

describe('MoveNavigation', () => {
  it('renders four buttons with an icon each, all disabled, without props', () => {
    const { container } = render(<MoveNavigation />);

    const buttons = screen.getAllByRole('button');
    expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual(NAMES);
    expect(buttons.map((button) => button.className)).toEqual(
      NAMES.map(() => 'ec-btn ec-btn--secondary move-navigation__button')
    );
    expect(container.querySelectorAll('svg[aria-hidden="true"]')).toHaveLength(4);
    expect(readDisabledButtons()).toEqual(NAMES);
    expect(() => fireEvent.click(buttons[0])).not.toThrow();
  });

  it('shows the first, the previous, the next and the last move of a review', () => {
    const onShowMove = vi.fn();
    render(<MoveNavigation shownPly={3} moveCount={6} onShowMove={onShowMove} />);

    for (const name of NAMES) fireEvent.click(screen.getByRole('button', { name }));

    expect(onShowMove.mock.calls).toEqual([[1], [2], [4], [6]]);
    expect(readDisabledButtons()).toEqual([]);
  });

  it('disables the steps back at the first move, which keep their focus', () => {
    const onShowMove = vi.fn();
    render(<MoveNavigation shownPly={1} moveCount={6} onShowMove={onShowMove} />);
    const previous = screen.getByRole('button', { name: 'Coup précédent' });
    previous.focus();

    fireEvent.click(previous);
    fireEvent.click(screen.getByRole('button', { name: 'Premier coup' }));

    expect(readDisabledButtons()).toEqual(['Premier coup', 'Coup précédent']);
    expect(previous.disabled).toBe(false);
    expect(document.activeElement).toBe(previous);
    expect(onShowMove).not.toHaveBeenCalled();
  });

  it('disables the steps on at the last move, the current position', () => {
    const onShowMove = vi.fn();
    render(<MoveNavigation shownPly={6} moveCount={6} onShowMove={onShowMove} />);

    fireEvent.click(screen.getByRole('button', { name: 'Dernier coup' }));

    expect(readDisabledButtons()).toEqual(['Coup suivant', 'Dernier coup']);
    expect(onShowMove).not.toHaveBeenCalled();
  });

  it('disables every button of a game of one move', () => {
    render(<MoveNavigation shownPly={1} moveCount={1} />);

    expect(readDisabledButtons()).toEqual(NAMES);
  });

  it.each([
    ['past the last move', 9],
    ['missing', undefined],
    ['not a number', Number.NaN],
  ])('steps from the last move for a move shown %s', (_, shownPly) => {
    const onShowMove = vi.fn();
    render(<MoveNavigation shownPly={shownPly} moveCount={6} onShowMove={onShowMove} />);

    fireEvent.click(screen.getByRole('button', { name: 'Coup précédent' }));

    expect(onShowMove).toHaveBeenCalledExactlyOnceWith(5);
    expect(readDisabledButtons()).toEqual(['Coup suivant', 'Dernier coup']);
  });
});
