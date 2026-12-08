import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { NBSP } from '../../game/labels/constants.js';
import { SAVED_GAME_KEY } from '../../game/saved-game/constants.js';
import { serializeSavedGame } from '../../game/saved-game/utils.js';
import { useLocalGame } from '../../game/sources/local/useLocalGame.js';
import { BEFORE_PROMOTION, FOOLS_MATE, STALEMATE } from '../../game/test-utils.js';
import { GameScreen } from './GameScreen.jsx';

/** The game screen of the local game, the first source that drives it. */
function LocalGameScreen() {
  return <GameScreen source={useLocalGame()} />;
}

/** Renders the local game, after the moves kept from an earlier visit. */
function renderGame(moves = []) {
  if (moves.length > 0) localStorage.setItem(SAVED_GAME_KEY, serializeSavedGame(moves));
  return render(<LocalGameScreen />);
}

/** Returns the button of a square. */
function getSquare(square) {
  return document.querySelector(`[data-square="${square}"]`);
}

/** Clicks the squares in order. */
function clickSquares(...squares) {
  for (const square of squares) fireEvent.click(getSquare(square));
}

/** Reads the names of the players, from the top of the board to its bottom. */
function readStripNames() {
  return [...document.querySelectorAll('.player-strip__name')].map((name) => name.textContent);
}

describe('GameScreen', () => {
  afterEach(() => {
    localStorage.clear();
  });

  it('shows the board between its players, white at the bottom, and the panel of the game', () => {
    renderGame();

    const boardSection = screen.getByRole('region', { name: 'Plateau' });
    expect(within(boardSection).getByRole('grid', { name: 'Échiquier' })).toBeDefined();
    expect(readStripNames()).toEqual(['Noirs', 'Blancs']);
    expect(document.querySelector('.ec-player--active').dataset.color).toBe('white');
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Partie locale');
    expect(screen.getByText('Aux blancs de jouer')).toBeDefined();
    expect(screen.getByRole('status').textContent).toBe('Aux blancs de jouer.');
    // Not before the app has a service worker (deviation #312).
    expect(screen.queryByText('Hors ligne possible')).toBeNull();
  });

  it('selects a piece, shows its moves, then plays one and reads it out', () => {
    renderGame();

    clickSquares('g1');

    expect(getSquare('g1').getAttribute('aria-label')).toBe('g1, cavalier blanc, sélectionnée');
    expect(getSquare('f3').getAttribute('aria-label')).toBe('f3, vide, coup possible');

    clickSquares('f3');

    expect(getSquare('f3').getAttribute('aria-label')).toBe('f3, cavalier blanc');
    expect(document.querySelector('.board__square--selected')).toBeNull();
    expect(screen.getByRole('list', { name: 'Coups' }).textContent).toBe('1.Cf3');
    expect(screen.getByRole('status').textContent).toBe(
      `Dernier coup${NBSP}: cavalier blanc de g1 à f3. Aux noirs de jouer.`
    );
    expect(document.querySelector('.ec-player--active').dataset.color).toBe('black');
  });

  it('clears the selection on a square the piece cannot reach, and never selects the other side', () => {
    renderGame();

    clickSquares('e7');
    expect(document.querySelector('.board__square--selected')).toBeNull();

    clickSquares('e2', 'e5');
    expect(document.querySelector('.board__square--selected')).toBeNull();
    expect(getSquare('e2').getAttribute('aria-label')).toBe('e2, pion blanc');
  });

  it('asks for the new piece of a pawn on its last rank, then plays it', () => {
    renderGame(BEFORE_PROMOTION);

    clickSquares('b7', 'a8');

    const dialog = screen.getByRole('dialog', { name: 'Promouvoir le pion en' });
    expect(getSquare('a8').getAttribute('aria-label')).toBe('a8, tour noire');

    fireEvent.click(within(dialog).getByRole('button', { name: 'Tour' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(getSquare('a8').getAttribute('aria-label')).toBe('a8, tour blanche');
    expect(document.activeElement).toBe(getSquare('a8'));
  });

  it('cancels the promotion with Escape and gives the focus back to the pawn', () => {
    renderGame(BEFORE_PROMOTION);

    clickSquares('b7', 'b8');
    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(getSquare('b7').getAttribute('aria-label')).toBe('b7, pion blanc');
    expect(document.activeElement).toBe(getSquare('b7'));
  });

  it('lets no piece move while the promotion waits for its piece', () => {
    renderGame(BEFORE_PROMOTION);

    clickSquares('b7', 'b8', 'g1');

    expect(document.querySelector('.board__square--selected')).toBeNull();
  });

  it('turns the board around, and to the side to play when asked to', () => {
    renderGame();

    fireEvent.click(screen.getByRole('button', { name: 'Retourner le plateau' }));
    expect(screen.getAllByRole('gridcell')[0].dataset.square).toBe('h1');
    expect(readStripNames()).toEqual(['Blancs', 'Noirs']);

    fireEvent.click(screen.getByRole('button', { name: 'Retourner le plateau' }));
    fireEvent.click(screen.getByRole('switch', { name: 'Retourner le plateau à chaque tour' }));
    clickSquares('e2', 'e4');

    expect(screen.getAllByRole('gridcell')[0].dataset.square).toBe('h1');
    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('true');
  });

  it('shows the end of game card after a checkmate, with the board marking the result', () => {
    renderGame(FOOLS_MATE);

    const card = screen.getByRole('region', { name: 'Les noirs gagnent' });
    expect(within(card).getByText('Partie locale · Sans limite')).toBeDefined();
    expect(within(card).getByText('Échec et mat en 2 coups.')).toBeDefined();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Partie locale');
    expect(getSquare('e1').querySelector('.board__piece--fallen')).not.toBeNull();
    expect(document.querySelector('.board--glowing')).not.toBeNull();
    expect(document.querySelector('.ec-player--active')).toBeNull();
    expect(screen.getByRole('status').textContent).toBe(
      `Dernier coup${NBSP}: dame noire de d8 à h4. Échec et mat, les noirs gagnent.`
    );
  });

  it('lights both kings after a stalemate', () => {
    renderGame(STALEMATE);

    expect(screen.getByRole('region', { name: 'Pat' })).toBeDefined();
    expect(document.querySelectorAll('.board__piece--lit')).toHaveLength(2);
    expect(document.querySelector('.board--glowing')).toBeNull();
  });

  it('reviews the finished game: the panel comes back and the focus goes to the last move', () => {
    renderGame(FOOLS_MATE);

    fireEvent.click(screen.getByRole('button', { name: 'Revoir' }));

    expect(screen.queryByRole('region', { name: 'Les noirs gagnent' })).toBeNull();
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    expect(screen.getByText('Les noirs gagnent').className).toBe('game-panel__status-title');
    expect(document.activeElement).toBe(getSquare('h4'));

    clickSquares('e2');
    expect(document.querySelector('.board__square--selected')).toBeNull();
  });

  it('starts a new game from the end of game card', () => {
    renderGame(FOOLS_MATE);

    fireEvent.click(screen.getByRole('button', { name: 'Rejouer' }));

    expect(screen.getByText('Aucun coup joué')).toBeDefined();
    expect(screen.getByText('Aux blancs de jouer')).toBeDefined();
    expect(localStorage.getItem(SAVED_GAME_KEY)).toBeNull();
  });

  it('starts a new game from the panel and forgets the selection', () => {
    renderGame(['e2e4']);
    clickSquares('e7');

    act(() => {
      fireEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }));
    });

    expect(screen.getByText('Aucun coup joué')).toBeDefined();
    expect(document.querySelector('.board__square--selected')).toBeNull();
    expect(getSquare('e2').getAttribute('aria-label')).toBe('e2, pion blanc');
  });

  it('shows the moves and the captures of a game kept from an earlier visit', () => {
    renderGame(['e2e4', 'd7d5', 'e4d5']);

    expect(screen.getByRole('list', { name: 'Coups' }).textContent).toBe('1.e4d52.exd5');
    expect(screen.getByText('· les blancs viennent de prendre en d5')).toBeDefined();
    expect(document.querySelector('.player-strip__advantage').textContent).toBe('+1');
  });
});
