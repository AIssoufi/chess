import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { GameActionBar } from './GameActionBar.jsx';

/** The callbacks of a mode that takes back moves and declares draws, as the local game. */
const OFFERED_ACTIONS = Object.freeze({ onUndo: () => {}, onDeclareDraw: () => {} });

describe('GameActionBar', () => {
  it('offers « Coups », « Retourner », « Annuler » and « Nulle », each under its icon', () => {
    render(<GameActionBar canUndo canDeclareDraw {...OFFERED_ACTIONS} />);

    const bar = screen.getByRole('navigation', { name: 'Actions de partie' });
    const actions = within(bar).getAllByRole('button');
    expect(actions.map((action) => action.textContent)).toEqual([
      'Coups',
      'Retourner',
      'Annuler',
      'Nulle',
    ]);
    expect(actions.map((action) => action.querySelectorAll('svg').length)).toEqual([1, 1, 1, 1]);
    expect(actions.map((action) => action.getAttribute('aria-haspopup'))).toEqual([
      'dialog',
      null,
      null,
      'dialog',
    ]);
    expect(actions.map((action) => action.disabled)).toEqual([false, false, false, false]);
  });

  it('names each action after its full name, which holds its short one', () => {
    render(<GameActionBar {...OFFERED_ACTIONS} />);

    expect(screen.getByRole('button', { name: 'Retourner le plateau' }).textContent).toBe(
      'Retourner'
    );
    expect(screen.getByRole('button', { name: 'Annuler le coup' }).textContent).toBe('Annuler');
    expect(screen.getByRole('button', { name: 'Déclarer nulle' }).textContent).toBe('Nulle');
  });

  it('calls each of its callbacks', () => {
    const callbacks = {
      onShowMoves: vi.fn(),
      onFlip: vi.fn(),
      onUndo: vi.fn(),
      onDeclareDraw: vi.fn(),
    };
    render(<GameActionBar canUndo canDeclareDraw {...callbacks} />);

    fireEvent.click(screen.getByRole('button', { name: 'Coups' }));
    fireEvent.click(screen.getByRole('button', { name: 'Retourner le plateau' }));
    fireEvent.click(screen.getByRole('button', { name: 'Annuler le coup' }));
    fireEvent.click(screen.getByRole('button', { name: 'Déclarer nulle' }));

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

  it('offers neither « Annuler » nor « Nulle » without their callbacks, and the rest still works', () => {
    render(<GameActionBar canUndo canDeclareDraw />);

    const actions = screen.getAllByRole('button');
    expect(actions.map((action) => action.textContent)).toEqual(['Coups', 'Retourner']);
    expect(() => {
      for (const action of actions) fireEvent.click(action);
    }).not.toThrow();
  });

  it.each([
    ['« Annuler » alone', { onUndo: () => {} }, ['Coups', 'Retourner', 'Annuler']],
    ['« Nulle » alone', { onDeclareDraw: () => {} }, ['Coups', 'Retourner', 'Nulle']],
  ])('offers %s when the mode offers it alone', (_case, callbacks, texts) => {
    render(<GameActionBar {...callbacks} />);

    expect(screen.getAllByRole('button').map((action) => action.textContent)).toEqual(texts);
  });
});
