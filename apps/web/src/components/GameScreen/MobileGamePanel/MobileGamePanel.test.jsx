import { fireEvent, render, screen } from '@testing-library/react';
import { createRef } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { playGame } from '../../../game/test-utils.js';
import { MobileGamePanel } from './MobileGamePanel.jsx';

describe('MobileGamePanel', () => {
  it('shows the status on one line, then the moves on one line', () => {
    const status = { title: 'Aux noirs de jouer', detail: 'le roi noir est en échec' };
    const { container } = render(
      <MobileGamePanel status={status} moves={playGame(['e2e4']).moves} />
    );

    const line = container.querySelector('.game-status');
    expect(line.className).toBe('game-status game-status--compact');
    expect(line.textContent).toBe('Aux noirs de jouer· le roi noir est en échec');
    const moves = screen.getByRole('button', { name: 'Voir tous les coups' });
    expect(moves.textContent).toBe('1.e4');
  });

  it('stops the dot of the status once the game is over', () => {
    const status = { title: 'Les blancs gagnent', detail: null };
    const { container } = render(<MobileGamePanel status={status} isOver />);

    expect(container.querySelector('.game-status').className).toBe(
      'game-status game-status--compact game-status--over'
    );
  });

  it('offers to turn the board at each move', () => {
    const onFlipsEachTurnChange = vi.fn();
    render(
      <MobileGamePanel
        canFlipEachTurn
        flipsEachTurn
        onFlipsEachTurnChange={onFlipsEachTurnChange}
      />
    );

    const option = screen.getByRole('switch', { name: 'Retourner le plateau à chaque tour' });
    expect(option.getAttribute('aria-checked')).toBe('true');
    fireEvent.click(option);

    expect(onFlipsEachTurnChange).toHaveBeenCalledTimes(1);
  });

  it('calls onShowMoves and onNewGame', () => {
    const onShowMoves = vi.fn();
    const onNewGame = vi.fn();
    render(<MobileGamePanel onShowMoves={onShowMoves} onNewGame={onNewGame} />);

    fireEvent.click(screen.getByRole('button', { name: 'Voir tous les coups' }));
    fireEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }));

    expect(onShowMoves).toHaveBeenCalledTimes(1);
    expect(onNewGame).toHaveBeenCalledTimes(1);
  });

  describe('while the game is reviewed', () => {
    const { moves } = playGame(['e2e4', 'e7e5', 'g1f3']);

    it('ends the line on the move shown, with the navigation under it', () => {
      const { container } = render(<MobileGamePanel moves={moves} shownPly={2} />);

      const line = screen.getByRole('button', { name: 'Voir tous les coups' });
      expect(line.textContent).toBe('1.e4e5');
      const navigation = container.querySelector('.move-navigation');
      expect(navigation.previousElementSibling).toBe(line);
      expect(screen.getByRole('button', { name: 'Coup suivant' })).toBeDefined();
    });

    it('shows the moves the navigation picks, keeping its focus on the way', () => {
      const onShowMove = vi.fn();
      const moveLineRef = createRef();
      render(
        <MobileGamePanel
          moves={moves}
          shownPly={1}
          onShowMove={onShowMove}
          moveLineRef={moveLineRef}
        />
      );
      const next = screen.getByRole('button', { name: 'Coup suivant' });
      next.focus();

      fireEvent.click(next);

      expect(onShowMove).toHaveBeenCalledExactlyOnceWith(2);
      expect(document.activeElement).toBe(next);
    });

    it('gives the focus to the line once the navigation reaches the current position', () => {
      const onShowMove = vi.fn();
      const moveLineRef = createRef();
      render(
        <MobileGamePanel
          moves={moves}
          shownPly={2}
          onShowMove={onShowMove}
          moveLineRef={moveLineRef}
        />
      );

      fireEvent.click(screen.getByRole('button', { name: 'Dernier coup' }));

      expect(onShowMove).toHaveBeenCalledExactlyOnceWith(3);
      expect(document.activeElement).toBe(moveLineRef.current);
      expect(moveLineRef.current.textContent).toBe('1.e4e5');
    });

    it('ends the review without onShowMove nor a ref to the line', () => {
      render(<MobileGamePanel moves={moves} shownPly={2} />);

      expect(() =>
        fireEvent.click(screen.getByRole('button', { name: 'Dernier coup' }))
      ).not.toThrow();
    });
  });

  it('shows no navigation at the current position', () => {
    const { moves } = playGame(['e2e4', 'e7e5']);
    const { rerender } = render(<MobileGamePanel moves={moves} />);

    expect(screen.queryByRole('button', { name: 'Dernier coup' })).toBeNull();

    rerender(<MobileGamePanel moves={moves} shownPly={2} />);

    expect(screen.queryByRole('button', { name: 'Dernier coup' })).toBeNull();
  });

  it('renders an empty status, no option and buttons that do nothing, without props', () => {
    const { container } = render(<MobileGamePanel />);

    expect(container.querySelector('.game-status__title').textContent).toBe('');
    expect(screen.queryByRole('switch')).toBeNull();
    expect(screen.getByText('Aucun coup joué')).toBeDefined();
    expect(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Voir tous les coups' }));
      fireEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }));
    }).not.toThrow();
  });
});
