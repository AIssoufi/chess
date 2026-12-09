import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GameActionBar } from './GameActionBar.jsx';

/**
 * The callbacks of a mode that takes back moves, declares draws and resigns, as the local game.
 */
const OFFERED_ACTIONS = Object.freeze({
  onUndo: () => {},
  onDeclareDraw: () => {},
  onResign: () => {},
});

describe('GameActionBar', () => {
  it('offers its five actions, each under its icon', () => {
    render(
      <GameActionBar canUndo canDeclareDraw canResign onShowMoves={() => {}} {...OFFERED_ACTIONS} />
    );

    const bar = screen.getByRole('navigation', { name: 'Actions de partie' });
    const actions = within(bar).getAllByRole('button');
    expect(actions.map((action) => action.textContent)).toEqual([
      'Coups',
      'Retourner',
      'Annuler',
      'Nulle',
      'Abandon',
    ]);
    expect(actions.map((action) => action.querySelectorAll('svg').length)).toEqual([1, 1, 1, 1, 1]);
    expect(actions.map((action) => action.getAttribute('aria-haspopup'))).toEqual([
      'dialog',
      null,
      null,
      'dialog',
      'dialog',
    ]);
    expect(actions.map((action) => action.disabled)).toEqual([false, false, false, false, false]);
  });

  it('draws « Abandon » alone in coral', () => {
    render(<GameActionBar {...OFFERED_ACTIONS} />);

    const coral = document.querySelectorAll('.game-action-bar__action--danger');
    expect([...coral].map((action) => action.textContent)).toEqual(['Abandon']);
  });

  it('names each action after its full name, which holds its short one', () => {
    render(<GameActionBar {...OFFERED_ACTIONS} />);

    expect(screen.getByRole('button', { name: 'Retourner le plateau' }).textContent).toBe(
      'Retourner'
    );
    expect(screen.getByRole('button', { name: 'Annuler le coup' }).textContent).toBe('Annuler');
    expect(screen.getByRole('button', { name: 'Déclarer nulle' }).textContent).toBe('Nulle');
    expect(screen.getByRole('button', { name: 'Abandonner' }).textContent).toBe('Abandon');
  });

  it('calls each of its callbacks', () => {
    const callbacks = {
      onShowMoves: vi.fn(),
      onFlip: vi.fn(),
      onUndo: vi.fn(),
      onDeclareDraw: vi.fn(),
      onResign: vi.fn(),
    };
    render(<GameActionBar canUndo canDeclareDraw canResign {...callbacks} />);

    fireEvent.click(screen.getByRole('button', { name: 'Coups' }));
    fireEvent.click(screen.getByRole('button', { name: 'Retourner le plateau' }));
    fireEvent.click(screen.getByRole('button', { name: 'Annuler le coup' }));
    fireEvent.click(screen.getByRole('button', { name: 'Déclarer nulle' }));
    fireEvent.click(screen.getByRole('button', { name: 'Abandonner' }));

    for (const callback of Object.values(callbacks)) expect(callback).toHaveBeenCalledTimes(1);
  });

  it('disables « Annuler » and « Nulle » while they can do nothing, and by default', () => {
    const onUndo = vi.fn();
    const onDeclareDraw = vi.fn();
    const { rerender } = render(<GameActionBar onUndo={onUndo} onDeclareDraw={onDeclareDraw} />);

    const undo = screen.getByRole('button', { name: 'Annuler le coup' });
    const draw = screen.getByRole('button', { name: 'Déclarer nulle' });
    expect([undo.disabled, draw.disabled]).toEqual([true, true]);
    fireEvent.click(undo);
    fireEvent.click(draw);
    expect(onUndo).not.toHaveBeenCalled();
    expect(onDeclareDraw).not.toHaveBeenCalled();

    rerender(
      <GameActionBar canUndo={false} canDeclareDraw onUndo={onUndo} onDeclareDraw={onDeclareDraw} />
    );

    expect([undo.disabled, draw.disabled]).toEqual([true, false]);
  });

  it('disables « Abandon » once the game is over, and by default', () => {
    const onResign = vi.fn();
    const { rerender } = render(<GameActionBar onResign={onResign} />);

    const resign = screen.getByRole('button', { name: 'Abandonner' });
    expect(resign.disabled).toBe(true);
    fireEvent.click(resign);
    expect(onResign).not.toHaveBeenCalled();

    rerender(<GameActionBar canResign onResign={onResign} />);

    expect(resign.disabled).toBe(false);
  });

  it('offers no « Coups » without its callback, for a screen that shows the moves', () => {
    render(<GameActionBar onFlip={() => {}} {...OFFERED_ACTIONS} />);

    expect(screen.getAllByRole('button').map((action) => action.textContent)).toEqual([
      'Retourner',
      'Annuler',
      'Nulle',
      'Abandon',
    ]);
  });

  it('sticks to the bottom of the window, but in the column of a phone held sideways', () => {
    const { rerender } = render(<GameActionBar />);
    const bar = screen.getByRole('navigation', { name: 'Actions de partie' });
    expect(bar.className).toBe('game-action-bar');

    rerender(<GameActionBar isInColumn />);

    expect(bar.className).toBe('game-action-bar game-action-bar--column');
  });

  it('offers no action of the game without their callbacks, and the rest still works', () => {
    render(<GameActionBar canUndo canDeclareDraw canResign onShowMoves={() => {}} />);

    const actions = screen.getAllByRole('button');
    expect(actions.map((action) => action.textContent)).toEqual(['Coups', 'Retourner']);
    expect(() => {
      for (const action of actions) fireEvent.click(action);
    }).not.toThrow();
  });

  it.each([
    ['« Annuler » alone', { onUndo: () => {} }, ['Coups', 'Retourner', 'Annuler']],
    ['« Nulle » alone', { onDeclareDraw: () => {} }, ['Coups', 'Retourner', 'Nulle']],
    ['« Abandon » alone', { onResign: () => {} }, ['Coups', 'Retourner', 'Abandon']],
  ])('offers %s when the mode offers it alone', (_case, callbacks, texts) => {
    render(<GameActionBar onShowMoves={() => {}} {...callbacks} />);

    expect(screen.getAllByRole('button').map((action) => action.textContent)).toEqual(texts);
  });
});
