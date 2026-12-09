import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { playGame } from '../../../game/test-utils.js';
import { MoveLine } from './MoveLine.jsx';

/** The moves of an Italian game, up to the fifth move of white. */
const ITALIAN = Object.freeze([
  'e2e4',
  'e7e5',
  'g1f3',
  'b8c6',
  'f1c4',
  'g8f6',
  'f3g5',
  'd7d5',
  'e4d5',
]);

/** Reads the line as its parts: the turns and the « … » before them. */
function readLine() {
  const moves = document.querySelector('.move-line__moves');
  return [...moves.children].map((part) => part.textContent);
}

describe('MoveLine', () => {
  it('is a button that opens every move, and says that none was played without props', () => {
    render(<MoveLine />);

    const line = screen.getByRole('button', { name: 'Voir tous les coups' });
    expect(line.getAttribute('aria-haspopup')).toBe('dialog');
    expect(readLine()).toEqual(['Aucun coup joué']);
    expect(document.querySelector('.move-line__move--current')).toBeNull();
    expect(() => fireEvent.click(line)).not.toThrow();
  });

  it('shows the turns of a short game, the last move in brass', () => {
    const { moves } = playGame(ITALIAN.slice(0, 3));
    render(<MoveLine moves={moves} />);

    expect(readLine()).toEqual(['1.e4e5', '2.Cf3']);
    const current = document.querySelectorAll('.move-line__move--current');
    expect([...current].map((move) => move.textContent)).toEqual(['Cf3']);
  });

  it('shows the last three turns after « … » in a longer game', () => {
    const { moves } = playGame(ITALIAN.slice(0, 8));
    render(<MoveLine moves={moves} />);

    expect(readLine()).toEqual(['…', '2.Cf3Cc6', '3.Fc4Cf6', '4.Cg5d5']);
    expect(document.querySelector('.move-line__move--current').textContent).toBe('d5');
  });

  it('ends on the move shown while the game is reviewed, in brass', () => {
    const { moves } = playGame(ITALIAN);
    render(<MoveLine moves={moves} shownPly={5} />);

    expect(readLine()).toEqual(['1.e4e5', '2.Cf3Cc6', '3.Fc4']);
    const current = document.querySelectorAll('.move-line__move--current');
    expect([...current].map((move) => move.textContent)).toEqual(['Fc4']);
  });

  it('shows the last three turns before the move shown, after « … »', () => {
    const { moves } = playGame(ITALIAN);
    render(<MoveLine moves={moves} shownPly={8} />);

    expect(readLine()).toEqual(['…', '2.Cf3Cc6', '3.Fc4Cf6', '4.Cg5d5']);
  });

  it.each([
    ['past the last move', 12],
    ['before the first move', 0],
    ['not a number', Number.NaN],
  ])('ends on the last move for a move shown %s', (_, shownPly) => {
    const { moves } = playGame(ITALIAN);
    render(<MoveLine moves={moves} shownPly={shownPly} />);

    expect(document.querySelector('.move-line__move--current').textContent).toBe('exd5');
  });

  it('hands its button to its ref', () => {
    const ref = createRef();
    render(<MoveLine ref={ref} />);

    expect(ref.current).toBe(screen.getByRole('button', { name: 'Voir tous les coups' }));
  });

  it('calls onOpen when pressed', () => {
    const onOpen = vi.fn();
    render(<MoveLine onOpen={onOpen} />);

    fireEvent.click(screen.getByRole('button', { name: 'Voir tous les coups' }));

    expect(onOpen).toHaveBeenCalledTimes(1);
  });

  it('scrolls to its end, the last move, at each move', () => {
    const { moves } = playGame(ITALIAN);
    const { rerender } = render(<MoveLine moves={moves.slice(0, 8)} />);
    const line = document.querySelector('.move-line__moves');
    Object.defineProperty(line, 'scrollWidth', { value: 360, configurable: true });

    rerender(<MoveLine moves={moves} />);

    expect(line.scrollLeft).toBe(360);
  });
});
