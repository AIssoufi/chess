import { fireEvent, render, screen } from '@testing-library/react';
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
