import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { createFakeEngine } from '../../engine/test-utils.js';
import { NBSP } from '../../game/labels/constants.js';
import { SAVED_GAME_KEY } from '../../game/saved-game/constants.js';
import { serializeSavedGame } from '../../game/saved-game/utils.js';
import { useComputerGame } from '../../game/sources/computer/useComputerGame.js';
import { useLocalGame } from '../../game/sources/local/useLocalGame.js';
import { BEFORE_PROMOTION, FOOLS_MATE, STALEMATE } from '../../game/test-utils.js';
import { SETTINGS_STORAGE_KEY } from '../../settings/constants.js';
import { settingsStore, updateSettings } from '../../settings/store.js';
import { GameScreen } from './GameScreen.jsx';

/** The window of a phone, under the 720 px of the mobile layout. */
const PHONE_VIEWPORT = Object.freeze({ width: 390, height: 844 });

/** The window of a desktop, the default one of the tests. */
const DESKTOP_VIEWPORT = Object.freeze({ width: 1024, height: 768 });

/** The game screen of the local game, the first source that drives it. */
function LocalGameScreen() {
  return <GameScreen source={useLocalGame()} />;
}

/**
 * The game screen of a game against the computer at level 3, the player with black, on a fake
 * engine.
 *
 * @param {{ startEngine: () => import('../../engine/engine.js').Engine }} props
 */
function ComputerGameScreen({ startEngine }) {
  return <GameScreen source={useComputerGame({ level: 3, playerColor: 'black', startEngine })} />;
}

/** Renders the local game, after the moves kept from an earlier visit. */
function renderGame(moves = []) {
  if (moves.length > 0) localStorage.setItem(SAVED_GAME_KEY, serializeSavedGame({ moves }));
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
    settingsStore.reload();
    window.happyDOM.setViewport(DESKTOP_VIEWPORT);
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

  it('keeps the switch that turns the board at each move as a setting of the visitor', () => {
    renderGame();

    fireEvent.click(screen.getByRole('switch', { name: 'Retourner le plateau à chaque tour' }));

    expect(settingsStore.getState().settings.flipsBoardInLocalGame).toBe(true);
    expect(JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY)).flipsBoardInLocalGame).toBe(true);

    fireEvent.click(screen.getByRole('switch', { name: 'Retourner le plateau à chaque tour' }));

    expect(settingsStore.getState().settings.flipsBoardInLocalGame).toBe(false);
  });

  it('turns the board to the side to play from the start when the setting asks for it', () => {
    updateSettings({ flipsBoardInLocalGame: true });
    renderGame();

    clickSquares('e2', 'e4');

    expect(screen.getAllByRole('gridcell')[0].dataset.square).toBe('h1');
    expect(screen.getByRole('switch').getAttribute('aria-checked')).toBe('true');
  });

  it('never turns the board at each move for a source that does not offer it', () => {
    updateSettings({ flipsBoardInLocalGame: true });
    function FixedBoardScreen() {
      return <GameScreen source={{ ...useLocalGame(), canFlipEachTurn: false }} />;
    }
    render(<FixedBoardScreen />);

    clickSquares('e2', 'e4');

    expect(screen.getAllByRole('gridcell')[0].dataset.square).toBe('a8');
    expect(screen.queryByRole('switch')).toBeNull();
  });

  it('hides the coordinates when the setting asks for it, at once', () => {
    renderGame();
    expect(document.querySelectorAll('.board__coordinate')).toHaveLength(16);

    act(() => {
      updateSettings({ showsCoordinates: false });
    });

    expect(document.querySelectorAll('.board__coordinate')).toHaveLength(0);
  });

  it('hides the moves of the selected piece when the setting asks for it, and still plays', () => {
    updateSettings({ showsLegalMoves: false });
    renderGame();

    clickSquares('g1');

    expect(getSquare('g1').getAttribute('aria-label')).toBe('g1, cavalier blanc, sélectionnée');
    expect(getSquare('f3').getAttribute('aria-label')).toBe('f3, vide');
    expect(document.querySelectorAll('.board__hint')).toHaveLength(0);

    clickSquares('f3');

    expect(getSquare('f3').getAttribute('aria-label')).toBe('f3, cavalier blanc');
  });

  it('makes a pawn a queen without asking when the setting asks for it', () => {
    updateSettings({ autoQueen: true });
    renderGame(BEFORE_PROMOTION);

    clickSquares('b7', 'a8');

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(getSquare('a8').getAttribute('aria-label')).toBe('a8, dame blanche');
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
    expect(screen.getByText('Les noirs gagnent').className).toBe('game-status__title');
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

  it('plays against the computer from the side of the player, with the link to its settings', async () => {
    const { startEngine, searches } = createFakeEngine();
    render(
      <MemoryRouter>
        <ComputerGameScreen startEngine={startEngine} />
      </MemoryRouter>
    );

    expect(screen.getAllByRole('gridcell')[0].dataset.square).toBe('h1');
    expect(readStripNames()).toEqual(['Ordinateur niveau 3', 'Vous']);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Contre l’ordinateur');
    expect(screen.getByRole('link', { name: 'Changer' }).getAttribute('href')).toBe('/ordinateur');
    expect(screen.getByText('L’ordinateur réfléchit…')).toBeDefined();
    expect(screen.queryByRole('switch')).toBeNull();

    clickSquares('e7');
    expect(document.querySelector('.board__square--selected')).toBeNull();

    await act(async () => {
      searches[0].resolve('e2e4');
    });
    clickSquares('e7', 'e5');

    expect(screen.getByRole('list', { name: 'Coups' }).textContent).toBe('1.e4e5');
    expect(searches.at(-1).moves).toEqual(['e2e4', 'e7e5']);
  });

  it('shows the moves and the captures of a game kept from an earlier visit', () => {
    renderGame(['e2e4', 'd7d5', 'e4d5']);

    expect(screen.getByRole('list', { name: 'Coups' }).textContent).toBe('1.e4d52.exd5');
    expect(screen.getByText('· les blancs viennent de prendre en d5')).toBeDefined();
    expect(document.querySelector('.player-strip__advantage').textContent).toBe('+1');
  });

  // It starts on a desktop: happy-dom misses the first change of a query that matched when its
  // listener came, which a browser does not.
  it('takes the layout of a phone and back as the window crosses 720 px', () => {
    renderGame();
    expect(screen.getByRole('main').className).toBe('game-screen');

    act(() => window.happyDOM.setViewport(PHONE_VIEWPORT));
    expect(screen.getByRole('main').className).toBe('phone-game-layout');

    act(() => window.happyDOM.setViewport(DESKTOP_VIEWPORT));
    expect(screen.getByRole('main').className).toBe('game-screen');
    expect(screen.queryByRole('navigation', { name: 'Actions de partie' })).toBeNull();
  });

  describe('on a phone', () => {
    beforeEach(() => {
      window.happyDOM.setViewport(PHONE_VIEWPORT);
    });

    it('lays out the screen of a phone: the title, the board, its panel and the action bar', () => {
      renderGame(['e2e4']);

      expect(screen.getByRole('main').className).toBe('phone-game-layout');
      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Partie locale');
      expect(screen.getByRole('region', { name: 'Plateau' }).className).toBe(
        'game-screen__board-column game-screen__board-column--compact'
      );
      expect(screen.getByRole('button', { name: 'Voir tous les coups' }).textContent).toBe('1.e4');
      expect(screen.getByRole('navigation', { name: 'Actions de partie' })).toBeDefined();
      expect(screen.getByRole('status').textContent).toBe(
        `Dernier coup${NBSP}: pion blanc de e2 à e4. Aux noirs de jouer.`
      );
    });

    it('shows every move in a sheet, which follows the game', () => {
      renderGame(['e2e4', 'e7e5']);

      fireEvent.click(screen.getByRole('button', { name: 'Coups' }));

      const sheet = screen.getByRole('dialog', { name: 'Coups' });
      expect(within(sheet).getByRole('list', { name: 'Coups' }).textContent).toBe('1.e4e5');
    });

    it('turns the board from « Retourner » of the action bar', () => {
      renderGame();

      fireEvent.click(screen.getByRole('button', { name: 'Retourner le plateau' }));

      expect(screen.getAllByRole('gridcell')[0].dataset.square).toBe('h1');
      expect(readStripNames()).toEqual(['Blancs', 'Noirs']);
    });

    it('asks for the new piece of a pawn in a sheet, outside the board', () => {
      renderGame(BEFORE_PROMOTION);

      clickSquares('b7', 'a8');

      const sheet = screen.getByRole('dialog', { name: 'Promouvoir le pion en' });
      expect(sheet.closest('.sheet')).not.toBeNull();
      expect(sheet.closest('[role="grid"]')).toBeNull();
      fireEvent.click(within(sheet).getByRole('button', { name: 'Dame' }));
      expect(getSquare('a8').getAttribute('aria-label')).toBe('a8, dame blanche');
      expect(document.activeElement).toBe(getSquare('a8'));
    });

    it('starts a new game from the panel under the board', () => {
      renderGame(['e2e4']);

      fireEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }));

      expect(screen.getByRole('button', { name: 'Voir tous les coups' }).textContent).toBe(
        'Aucun coup joué'
      );
    });

    it('shows the end of game card in place of the panel, under the title of the game', () => {
      renderGame(FOOLS_MATE);

      expect(screen.getByRole('region', { name: 'Les noirs gagnent' })).toBeDefined();
      expect(screen.queryByRole('button', { name: 'Voir tous les coups' })).toBeNull();
      expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Partie locale');
    });
  });
});
