import { fireEvent, render, screen, within } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { playGame } from '../../../game/test-utils.js';
import { PhoneGameLayout } from './PhoneGameLayout.jsx';

/** The panel of a game of two moves, white to play. */
const PANEL = Object.freeze({
  status: { title: 'Aux blancs de jouer', detail: null },
  moves: playGame(['e2e4', 'e7e5']).moves,
});

/** Opens the sheet of the moves from a button, which takes the focus first. */
function openMoves(opener) {
  opener.focus();
  fireEvent.click(opener);
  return screen.getByRole('dialog', { name: 'Coups' });
}

describe('PhoneGameLayout', () => {
  it('lays out the title, the board, the panel, then the action bar', () => {
    const { container } = render(
      <PhoneGameLayout
        title="Partie locale"
        timeControl="Sans limite"
        board={<section aria-label="Plateau" />}
        panel={PANEL}
      />
    );

    const main = screen.getByRole('main');
    expect(main.className).toBe('phone-game-layout');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Partie locale');
    expect(container.querySelector('.game-title').className).toBe(
      'game-title game-title--prominent'
    );
    const body = container.querySelector('.phone-game-layout__body');
    expect([...body.children].map((child) => child.className || child.tagName)).toEqual([
      'game-title game-title--prominent',
      'SECTION',
      'phone-game-layout__panel',
    ]);
    expect(within(body).getByText('Aux blancs de jouer')).toBeDefined();
    expect(body.nextElementSibling).toBe(
      screen.getByRole('navigation', { name: 'Actions de partie' })
    );
  });

  it('opens every move from the line of the moves, and gives the focus back once closed', () => {
    render(<PhoneGameLayout panel={PANEL} />);

    const line = screen.getByRole('button', { name: 'Voir tous les coups' });
    const sheet = openMoves(line);

    expect(within(sheet).getByRole('list', { name: 'Coups' }).textContent).toBe('1.e4e5');
    fireEvent.click(within(sheet).getByRole('button', { name: 'Fermer' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(line);
  });

  it('opens every move from « Coups » of the action bar, and closes them with Escape', () => {
    render(<PhoneGameLayout panel={PANEL} />);

    const action = screen.getByRole('button', { name: 'Coups' });
    openMoves(action);
    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(action);
  });

  it('calls onFlip from « Retourner » of the action bar', () => {
    const onFlip = vi.fn();
    render(<PhoneGameLayout onFlip={onFlip} />);

    fireEvent.click(screen.getByRole('button', { name: 'Retourner le plateau' }));

    expect(onFlip).toHaveBeenCalledTimes(1);
  });

  it('hands the actions of the game to « Annuler » and « Nulle » of the action bar', () => {
    const actions = {
      canUndo: true,
      onUndo: vi.fn(),
      canDeclareDraw: true,
      onDeclareDraw: vi.fn(),
    };
    render(<PhoneGameLayout actions={actions} />);

    fireEvent.click(screen.getByRole('button', { name: 'Annuler le coup' }));
    fireEvent.click(screen.getByRole('button', { name: 'Déclarer nulle' }));

    expect(actions.onUndo).toHaveBeenCalledTimes(1);
    expect(actions.onDeclareDraw).toHaveBeenCalledTimes(1);
  });

  it('disables « Annuler » and « Nulle » without actions', () => {
    render(<PhoneGameLayout />);

    expect(screen.getByRole('button', { name: 'Annuler le coup' }).disabled).toBe(true);
    expect(screen.getByRole('button', { name: 'Déclarer nulle' }).disabled).toBe(true);
  });

  it('shows the end card in place of the panel', () => {
    render(<PhoneGameLayout panel={PANEL} endCard={<p>Les blancs gagnent</p>} />);

    expect(screen.getByText('Les blancs gagnent')).toBeDefined();
    expect(screen.queryByText('Aux blancs de jouer')).toBeNull();
    expect(screen.queryByRole('button', { name: 'Voir tous les coups' })).toBeNull();
  });

  it('lays its children over the page, after the action bar', () => {
    render(
      <PhoneGameLayout>
        <div role="status">Aux blancs de jouer.</div>
      </PhoneGameLayout>
    );

    const bar = screen.getByRole('navigation', { name: 'Actions de partie' });
    expect(bar.nextElementSibling).toBe(screen.getByRole('status'));
  });

  it('renders without props, and opens an empty list of moves', () => {
    render(<PhoneGameLayout />);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('');
    const sheet = openMoves(screen.getByRole('button', { name: 'Coups' }));
    expect(within(sheet).getByText('Aucun coup joué')).toBeDefined();
  });

  it('takes a missing panel as an empty one', () => {
    render(<PhoneGameLayout panel={null} />);

    const sheet = openMoves(screen.getByRole('button', { name: 'Voir tous les coups' }));
    expect(within(sheet).getByText('Aucun coup joué')).toBeDefined();
  });
});
