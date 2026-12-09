import { fireEvent, render, screen, within } from '@testing-library/react';
import { createRef } from 'react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { playGame } from '../../../game/test-utils.js';
import { LandscapeGameLayout } from './LandscapeGameLayout.jsx';

/** The status of a game in progress, white to move. */
const STATUS = Object.freeze({ title: 'Aux blancs de jouer', detail: null });

/** Renders the layout in a router, for the link of its logo. */
function renderLayout(props = {}) {
  return render(<LandscapeGameLayout {...props} />, { wrapper: MemoryRouter });
}

describe('LandscapeGameLayout', () => {
  it('renders without props: the heading, the board, the logo, the moves and the bar', () => {
    renderLayout();

    expect(screen.getByRole('main').className).toBe('landscape-game-layout');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('');
    expect(screen.getByRole('region', { name: 'Plateau' }).childElementCount).toBe(0);
    expect(screen.getByRole('link', { name: 'Accueil' }).getAttribute('href')).toBe('/');
    expect(screen.getByText('Aucun coup joué')).toBeDefined();
    const bar = screen.getByRole('navigation', { name: 'Actions de partie' });
    expect(bar.className).toBe('game-action-bar game-action-bar--column');
    expect(
      within(bar)
        .getAllByRole('button')
        .map(({ textContent }) => textContent)
    ).toEqual(['Retourner']);
  });

  it('names the screen after the game for screen readers alone', () => {
    renderLayout({ title: 'Partie locale' });

    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading.textContent).toBe('Partie locale');
    expect(heading.className).toBe('visually-hidden');
  });

  it('lays the board on the left and the column in its order on the right', () => {
    const { moves } = playGame(['e2e4']);
    renderLayout({
      board: <div data-testid="board" />,
      topStrip: <div data-testid="top-strip" />,
      bottomStrip: <div data-testid="bottom-strip" />,
      panel: { status: STATUS, moves },
    });

    const boardSection = screen.getByRole('region', { name: 'Plateau' });
    expect(within(boardSection).getByTestId('board')).toBeDefined();
    const column = boardSection.nextElementSibling;
    expect(column.className).toBe('landscape-game-layout__column');
    expect([...column.children].map((child) => child.dataset.testid ?? child.className)).toEqual([
      'landscape-game-layout__home',
      'top-strip',
      'game-status game-status--compact',
      'move-list move-list--column',
      'bottom-strip',
      'game-action-bar game-action-bar--column',
    ]);
    expect(within(column).getByRole('list', { name: 'Coups' }).textContent).toBe('1.e4');
  });

  it('draws the mark of the logo alone in its link, hidden from screen readers', () => {
    renderLayout();

    const link = screen.getByRole('link', { name: 'Accueil' });
    expect(link.textContent).toBe('');
    expect(link.firstElementChild.className).toBe('logo-mark');
    expect(link.firstElementChild.getAttribute('aria-hidden')).toBe('true');
  });

  it('says the status of the game on one line', () => {
    renderLayout({ panel: { status: STATUS } });

    expect(screen.getByText('Aux blancs de jouer').closest('.game-status--compact')).not.toBeNull();
  });

  it('shows the move shown, and the navigation of a review', () => {
    const { moves } = playGame(['e2e4', 'e7e5', 'g1f3']);
    const onShowMove = vi.fn();
    renderLayout({ panel: { moves, shownPly: 1, onShowMove } });

    expect(screen.getByRole('button', { name: 'e4' }).getAttribute('aria-current')).toBe('true');
    fireEvent.click(screen.getByRole('button', { name: 'Dernier coup' }));
    fireEvent.click(screen.getByRole('button', { name: 'Cf3' }));

    expect(onShowMove.mock.calls).toEqual([[3], [3]]);
  });

  it('gives the focus to the move shown when asked to', () => {
    const { moves } = playGame(['e2e4', 'e7e5']);
    renderLayout({ panel: { moves, focusesShownMove: true } });

    expect(document.activeElement).toBe(screen.getByRole('button', { name: 'e5' }));
  });

  it('offers the actions of the mode in the bar, without « Coups »', () => {
    const actions = {
      canUndo: true,
      onUndo: vi.fn(),
      canDeclareDraw: true,
      onDeclareDraw: vi.fn(),
      canResign: true,
      onResign: vi.fn(),
    };
    const onFlip = vi.fn();
    renderLayout({ actions, onFlip });

    for (const name of [
      'Retourner le plateau',
      'Annuler le coup',
      'Déclarer nulle',
      'Abandonner',
    ]) {
      fireEvent.click(screen.getByRole('button', { name }));
    }

    expect(screen.queryByRole('button', { name: 'Coups' })).toBeNull();
    expect(onFlip).toHaveBeenCalledTimes(1);
    expect(actions.onUndo).toHaveBeenCalledTimes(1);
    expect(actions.onDeclareDraw).toHaveBeenCalledTimes(1);
    expect(actions.onResign).toHaveBeenCalledTimes(1);
  });

  it('hands its screen to rootRef, and lays its children over it', () => {
    const rootRef = createRef();
    renderLayout({ rootRef, children: <p>Couche</p> });

    expect(rootRef.current).toBe(screen.getByRole('main'));
    expect(screen.getByRole('main').lastElementChild.textContent).toBe('Couche');
  });

  it('tolerates a panel and actions that are null', () => {
    expect(() => renderLayout({ panel: null, actions: null })).not.toThrow();
    expect(screen.getByText('Aucun coup joué')).toBeDefined();
  });
});
