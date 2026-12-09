import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GameActionBar } from './GameActionBar.jsx';

describe('GameActionBar', () => {
  it('offers « Coups » and « Retourner », each under its icon, in the bar of the game', () => {
    render(<GameActionBar />);

    const bar = screen.getByRole('navigation', { name: 'Actions de partie' });
    const actions = within(bar).getAllByRole('button');
    expect(actions.map((action) => action.textContent)).toEqual(['Coups', 'Retourner']);
    expect(actions.map((action) => action.querySelectorAll('svg').length)).toEqual([1, 1]);
    expect(actions[0].getAttribute('aria-haspopup')).toBe('dialog');
  });

  it('names the button that turns the board after its full action', () => {
    render(<GameActionBar />);

    expect(screen.getByRole('button', { name: 'Retourner le plateau' }).textContent).toBe(
      'Retourner'
    );
  });

  it('calls onShowMoves and onFlip', () => {
    const onShowMoves = vi.fn();
    const onFlip = vi.fn();
    render(<GameActionBar onShowMoves={onShowMoves} onFlip={onFlip} />);

    fireEvent.click(screen.getByRole('button', { name: 'Coups' }));
    fireEvent.click(screen.getByRole('button', { name: 'Retourner le plateau' }));

    expect(onShowMoves).toHaveBeenCalledTimes(1);
    expect(onFlip).toHaveBeenCalledTimes(1);
  });

  it('lets each action happen without callbacks', () => {
    render(<GameActionBar />);

    expect(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Coups' }));
      fireEvent.click(screen.getByRole('button', { name: 'Retourner le plateau' }));
    }).not.toThrow();
  });
});
