import { fireEvent, render, screen, within } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { playGame } from '../../../game/test-utils.js';
import { PhoneGameLayout } from './PhoneGameLayout.jsx';

/** The panel of a game of two moves, white to play. */
const PANEL = Object.freeze({
  status: { title: 'Aux blancs de jouer', detail: null },
  moves: playGame(['e2e4', 'e7e5']).moves,
});

/**
 * The layout as the game screen holds it, with the state of its sheet of the moves.
 *
 * @param {import('./PhoneGameLayout.jsx').PhoneGameLayoutProps & { isOpenAtFirst?: boolean }}
 *   props
 */
function Layout({ isOpenAtFirst = false, ...props }) {
  const [isMoveSheetOpen, setIsMoveSheetOpen] = useState(isOpenAtFirst);
  return (
    <PhoneGameLayout
      {...props}
      isMoveSheetOpen={isMoveSheetOpen}
      onMoveSheetChange={setIsMoveSheetOpen}
    />
  );
}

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
    render(<Layout panel={PANEL} />);

    const line = screen.getByRole('button', { name: 'Voir tous les coups' });
    const sheet = openMoves(line);

    expect(within(sheet).getByRole('list', { name: 'Coups' }).textContent).toBe('1.e4e5');
    expect(document.activeElement).toBe(within(sheet).getByRole('button', { name: 'e5' }));
    fireEvent.click(within(sheet).getByRole('button', { name: 'Fermer' }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(line);
  });

  it('opens every move from « Coups » of the action bar, and closes them with Escape', () => {
    render(<Layout panel={PANEL} />);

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

  it('offers neither « Annuler » nor « Nulle » without actions', () => {
    render(<PhoneGameLayout />);

    expect(screen.queryByRole('button', { name: 'Annuler le coup' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Déclarer nulle' })).toBeNull();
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

  it('asks to open and to close the sheet of the moves, which it shows when told to', () => {
    const onMoveSheetChange = vi.fn();
    const { rerender } = render(
      <PhoneGameLayout panel={PANEL} onMoveSheetChange={onMoveSheetChange} />
    );

    fireEvent.click(screen.getByRole('button', { name: 'Voir tous les coups' }));

    expect(onMoveSheetChange).toHaveBeenLastCalledWith(true);
    expect(screen.queryByRole('dialog')).toBeNull();

    rerender(
      <PhoneGameLayout panel={PANEL} isMoveSheetOpen onMoveSheetChange={onMoveSheetChange} />
    );
    fireEvent.keyDown(document, { key: 'Escape' });

    expect(onMoveSheetChange).toHaveBeenLastCalledWith(false);
  });

  it('shows the move under review in the sheet, and hands it the moves the player picks', () => {
    const moves = playGame(['e2e4', 'e7e5', 'g1f3']).moves;
    const onShowMove = vi.fn();
    render(<Layout panel={{ moves, shownPly: 1, onShowMove }} isOpenAtFirst />);

    const sheet = screen.getByRole('dialog', { name: 'Coups' });
    const shown = within(sheet).getByRole('button', { name: 'e4' });
    expect(shown.getAttribute('aria-current')).toBe('true');
    expect(document.activeElement).toBe(shown);
    fireEvent.click(within(sheet).getByRole('button', { name: 'Coup suivant' }));
    fireEvent.click(within(sheet).getByRole('button', { name: 'Cf3' }));

    expect(onShowMove.mock.calls).toEqual([[2], [3]]);
  });

  it('gives the focus to the line of the moves when the sheet closes after its opener left', () => {
    render(<Layout panel={PANEL} isOpenAtFirst />);

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(
      screen.getByRole('button', { name: 'Voir tous les coups' })
    );
  });

  it('renders without props, and opens no sheet without being told to', () => {
    render(<PhoneGameLayout />);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('');
    fireEvent.click(screen.getByRole('button', { name: 'Coups' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('opens an empty list of moves without moves', () => {
    render(<Layout />);

    const sheet = openMoves(screen.getByRole('button', { name: 'Coups' }));
    expect(within(sheet).getByText('Aucun coup joué')).toBeDefined();
    expect(within(sheet).queryByRole('button', { name: 'Premier coup' })).toBeNull();
  });

  it('takes a missing panel as an empty one', () => {
    render(<Layout panel={null} />);

    const sheet = openMoves(screen.getByRole('button', { name: 'Voir tous les coups' }));
    expect(within(sheet).getByText('Aucun coup joué')).toBeDefined();
  });
});
