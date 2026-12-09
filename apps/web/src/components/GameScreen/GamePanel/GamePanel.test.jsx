import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { playGame } from '../../../game/test-utils.js';
import { GamePanel } from './GamePanel.jsx';

describe('GamePanel', () => {
  it('heads the panel with the title, its time control, and says it works offline', () => {
    render(<GamePanel title="Partie locale" timeControl="Sans limite" isOfflineCapable />);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Partie locale');
    expect(screen.getByText('· Sans limite')).toBeDefined();
    expect(screen.getByText('Hors ligne possible')).toBeDefined();
  });

  it('links to the settings of the game, and only when it has some', () => {
    const { rerender } = render(<GamePanel title="Contre l’ordinateur" timeControl="niveau 4" />, {
      wrapper: MemoryRouter,
    });

    expect(screen.queryByRole('link', { name: 'Changer' })).toBeNull();

    rerender(
      <GamePanel title="Contre l’ordinateur" timeControl="niveau 4" settingsPath="/ordinateur" />
    );

    expect(screen.getByText('· niveau 4')).toBeDefined();
    expect(screen.getByRole('link', { name: 'Changer' }).getAttribute('href')).toBe('/ordinateur');
  });

  it('shows the status, with its detail', () => {
    const status = { title: 'Aux noirs de jouer', detail: 'le roi noir est en échec' };
    const { container, rerender } = render(<GamePanel status={status} />);

    const line = container.querySelector('.game-status');
    expect(line.className).toBe('game-status');
    expect(line.textContent).toBe('Aux noirs de jouer· le roi noir est en échec');

    rerender(<GamePanel status={{ title: 'Les noirs gagnent', detail: null }} isOver />);

    expect(line.className).toBe('game-status game-status--over');
    expect(line.textContent).toBe('Les noirs gagnent');
  });

  it('offers to turn the board at each move, as a switch', () => {
    const onFlipsEachTurnChange = vi.fn();
    const { rerender } = render(
      <GamePanel canFlipEachTurn onFlipsEachTurnChange={onFlipsEachTurnChange} />
    );

    const option = screen.getByRole('switch', { name: 'Retourner le plateau à chaque tour' });
    expect(option.getAttribute('aria-checked')).toBe('false');
    expect(screen.getByText('Pratique face à face')).toBeDefined();

    fireEvent.click(option);
    expect(onFlipsEachTurnChange).toHaveBeenCalledTimes(1);

    rerender(<GamePanel canFlipEachTurn flipsEachTurn />);
    expect(option.getAttribute('aria-checked')).toBe('true');
  });

  it('lists the moves', () => {
    render(<GamePanel moves={playGame(['d2d4']).moves} />);

    expect(screen.getByRole('list', { name: 'Coups' }).textContent).toBe('1.d4');
  });

  it('shows the move under review in the list, hands it the moves picked, and focuses it', () => {
    const onShowMove = vi.fn();
    render(
      <GamePanel
        moves={playGame(['e2e4', 'e7e5', 'g1f3']).moves}
        shownPly={2}
        onShowMove={onShowMove}
        focusesShownMove
      />
    );

    const shown = screen.getByRole('button', { name: 'e5' });
    expect(shown.getAttribute('aria-current')).toBe('true');
    expect(document.activeElement).toBe(shown);
    fireEvent.click(screen.getByRole('button', { name: 'Dernier coup' }));

    expect(onShowMove).toHaveBeenCalledExactlyOnceWith(3);
  });

  it('calls onNewGame and onFlip', () => {
    const onNewGame = vi.fn();
    const onFlip = vi.fn();
    render(<GamePanel onNewGame={onNewGame} onFlip={onFlip} />);

    fireEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }));
    fireEvent.click(screen.getByRole('button', { name: 'Retourner le plateau' }));

    expect(onNewGame).toHaveBeenCalledTimes(1);
    expect(onFlip).toHaveBeenCalledTimes(1);
  });

  it('renders an empty heading, no option and buttons that do nothing, without props', () => {
    const { container } = render(<GamePanel />);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('');
    expect(container.querySelector('.game-title__time-control')).toBeNull();
    expect(container.querySelector('.game-panel__offline')).toBeNull();
    expect(screen.queryByRole('switch')).toBeNull();
    expect(screen.getByText('Aucun coup joué')).toBeDefined();
    expect(screen.queryByRole('button', { name: 'Annuler le coup' })).toBeNull();
    expect(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }));
      fireEvent.click(screen.getByRole('button', { name: 'Retourner le plateau' }));
    }).not.toThrow();
  });

  it('lets the switch be used without its callback', () => {
    render(<GamePanel canFlipEachTurn />);

    expect(() => fireEvent.click(screen.getByRole('switch'))).not.toThrow();
  });

  it('offers the three actions of the game in progress on one row, before the new game', () => {
    const onUndo = vi.fn();
    const onDeclareDraw = vi.fn();
    const onResign = vi.fn();
    const { container } = render(
      <GamePanel
        canUndo
        onUndo={onUndo}
        canDeclareDraw
        onDeclareDraw={onDeclareDraw}
        canResign
        onResign={onResign}
      />
    );

    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
      'Annuler le coup',
      'Déclarer nulle',
      'Abandonner',
      'Nouvelle partie',
      '',
    ]);
    const row = container.querySelector('.game-panel__actions--wrap');
    expect(row.querySelectorAll('button')).toHaveLength(3);
    const draw = screen.getByRole('button', { name: 'Déclarer nulle' });
    expect(draw.getAttribute('aria-haspopup')).toBe('dialog');
    const resign = screen.getByRole('button', { name: 'Abandonner' });
    expect(resign.getAttribute('aria-haspopup')).toBe('dialog');
    expect(resign.className).toContain('ec-btn--danger');

    fireEvent.click(screen.getByRole('button', { name: 'Annuler le coup' }));
    fireEvent.click(draw);
    fireEvent.click(resign);

    expect(onUndo).toHaveBeenCalledTimes(1);
    expect(onDeclareDraw).toHaveBeenCalledTimes(1);
    expect(onResign).toHaveBeenCalledTimes(1);
  });

  it('disables « Abandonner » once the game is over, and calls nothing then', () => {
    const onResign = vi.fn();
    render(<GamePanel canResign={false} onResign={onResign} />);

    const resign = screen.getByRole('button', { name: 'Abandonner' });
    expect(resign.disabled).toBe(true);
    fireEvent.click(resign);

    expect(onResign).not.toHaveBeenCalled();
  });

  it('disables « Annuler le coup » and « Déclarer nulle » while they can do nothing', () => {
    const onUndo = vi.fn();
    const onDeclareDraw = vi.fn();
    render(<GamePanel canDeclareDraw onUndo={onUndo} onDeclareDraw={onDeclareDraw} />);

    const undo = screen.getByRole('button', { name: 'Annuler le coup' });
    expect(undo.disabled).toBe(true);
    expect(screen.getByRole('button', { name: 'Déclarer nulle' }).disabled).toBe(false);
    fireEvent.click(undo);

    expect(onUndo).not.toHaveBeenCalled();
  });

  it('disables the three by default, when the mode offers them', () => {
    render(<GamePanel onUndo={() => {}} onDeclareDraw={() => {}} onResign={() => {}} />);

    expect(screen.getByRole('button', { name: 'Annuler le coup' }).disabled).toBe(true);
    expect(screen.getByRole('button', { name: 'Déclarer nulle' }).disabled).toBe(true);
    expect(screen.getByRole('button', { name: 'Abandonner' }).disabled).toBe(true);
  });

  it('offers none without their callbacks, for a mode that cannot', () => {
    const { container } = render(<GamePanel canUndo canDeclareDraw canResign />);

    expect(screen.queryByRole('button', { name: 'Annuler le coup' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Déclarer nulle' })).toBeNull();
    expect(screen.queryByRole('button', { name: 'Abandonner' })).toBeNull();
    expect(container.querySelectorAll('.game-panel__actions')).toHaveLength(1);
  });

  it.each([
    ['Annuler le coup', { onUndo: () => {} }],
    ['Déclarer nulle', { onDeclareDraw: () => {} }],
    ['Abandonner', { onResign: () => {} }],
  ])('offers « %s » alone when the mode offers it alone', (text, callbacks) => {
    render(<GamePanel canUndo canDeclareDraw canResign {...callbacks} />);

    expect(screen.getAllByRole('button').map((button) => button.textContent)).toEqual([
      text,
      'Nouvelle partie',
      '',
    ]);
  });
});
