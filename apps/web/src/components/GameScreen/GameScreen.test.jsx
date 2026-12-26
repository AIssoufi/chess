import { BOARD_FILES, BOARD_SIZE } from '@chess/rules';
import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MOTION_ATTRIBUTE, MOTIONS } from '../../design-system/motion/constants.js';
import { createFakeEngine } from '../../engine/test-utils.js';
import { NBSP } from '../../game/labels/constants.js';
import { SAVED_GAME_KEY } from '../../game/saved-game/constants.js';
import { readSavedGame } from '../../game/saved-game/storage.js';
import { serializeSavedGame } from '../../game/saved-game/utils.js';
import { useComputerGame } from '../../game/sources/computer/useComputerGame.js';
import { useLocalGame } from '../../game/sources/local/useLocalGame.js';
import { BEFORE_CASTLING, BEFORE_PROMOTION, FOOLS_MATE, STALEMATE } from '../../game/test-utils.js';
import { SETTINGS_STORAGE_KEY } from '../../settings/constants.js';
import { settingsStore, updateSettings } from '../../settings/store.js';
import { stubAnimationFrames, stubCanvasContext, stubLayout } from '../ParticleLayer/test-utils.js';
import { GameScreen } from './GameScreen.jsx';

/** The window of a phone, under the 720 px of the mobile layout. */
const PHONE_VIEWPORT = Object.freeze({ width: 390, height: 844 });

/** The window of a phone held sideways, 500 px high at most (deviation #391). */
const SIDEWAYS_PHONE_VIEWPORT = Object.freeze({ width: 844, height: 390 });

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

/** The box of the board in the tests of a drag: 600 px from the top left, 75 px a square. */
const BOARD_RECT = Object.freeze({ left: 0, top: 0, width: 600, height: 600 });

/** The box of every element in the tests of the particles: a square of 75 px. */
const SQUARE_BOX = Object.freeze({ left: 300, top: 75, width: 75, height: 75 });

/** The pointer of a mouse, the main one of the screen. */
const MOUSE = Object.freeze({ pointerId: 1, isPrimary: true, button: 0 });

/** Returns the center of a square on BOARD_RECT, white at the bottom. */
function getSquareCenter(square) {
  const squareSize = BOARD_RECT.width / BOARD_SIZE;
  const column = BOARD_FILES.indexOf(square[0]);
  const row = BOARD_SIZE - Number(square[1]);
  const half = squareSize / 2;
  return { clientX: column * squareSize + half, clientY: row * squareSize + half };
}

/** Drags a piece with a mouse from its square to the center of another, and lets go of it. */
function dragPiece({ from, to }) {
  const grid = screen.getByRole('grid', { name: 'Échiquier' });
  grid.getBoundingClientRect = () => BOARD_RECT;
  fireEvent.pointerDown(getSquare(from), { ...MOUSE, ...getSquareCenter(from) });
  fireEvent.pointerMove(grid, { ...MOUSE, ...getSquareCenter(to) });
  fireEvent.pointerUp(grid, { ...MOUSE, ...getSquareCenter(to) });
}

/** The title of the modal that confirms a draw, which names its dialog. */
const DRAW_TITLE = `Déclarer la partie nulle${NBSP}?`;

/** The title of the modal that confirms a resignation, which names its dialog. */
const RESIGNATION_TITLE = `Abandonner la partie${NBSP}?`;

/** Opens the modal of the draw from a button, which takes the focus first, as a click does. */
function openDrawModal(opener) {
  opener.focus();
  fireEvent.click(opener);
  return screen.getByRole('dialog', { name: DRAW_TITLE });
}

/** Opens the modal of the resignation from a button, which takes the focus first. */
function openResignationModal(opener) {
  opener.focus();
  fireEvent.click(opener);
  return screen.getByRole('dialog', { name: RESIGNATION_TITLE });
}

/** Returns the button of a move of the move list, by its notation. */
function getMove(notation) {
  return within(screen.getByRole('list', { name: 'Coups' })).getByRole('button', {
    name: notation,
  });
}

/** Reads the squares of the last move that the board highlights. */
function readLastMoveSquares() {
  return [...document.querySelectorAll('.board__square--last')].map(
    ({ dataset }) => dataset.square
  );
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
    // Since the app has a service worker (#363, decision of deviation #312).
    expect(screen.getByText('Hors ligne possible')).toBeDefined();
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

  it('plays a move by dragging the piece to its square, and reads it out', () => {
    renderGame();

    dragPiece({ from: 'g1', to: 'f3' });

    expect(getSquare('f3').getAttribute('aria-label')).toBe('f3, cavalier blanc');
    expect(getSquare('g1').getAttribute('aria-label')).toBe('g1, vide');
    expect(document.querySelector('.board__square--selected')).toBeNull();
    expect(screen.getByRole('list', { name: 'Coups' }).textContent).toBe('1.Cf3');
    expect(screen.getByRole('status').textContent).toBe(
      `Dernier coup${NBSP}: cavalier blanc de g1 à f3. Aux noirs de jouer.`
    );
  });

  it('leaves the position as it was after a drop on a square the piece cannot reach', () => {
    renderGame();

    dragPiece({ from: 'g1', to: 'g3' });

    expect(getSquare('g1').getAttribute('aria-label')).toBe('g1, cavalier blanc, sélectionnée');
    expect(getSquare('g3').getAttribute('aria-label')).toBe('g3, vide');
    expect(screen.getByRole('status').textContent).toBe('Aux blancs de jouer.');
    // The piece stays selected: a press on one of its squares still plays it.
    clickSquares('h3');
    expect(getSquare('h3').getAttribute('aria-label')).toBe('h3, cavalier blanc');
  });

  it('drags the pieces of the side to play alone, and none while a promotion waits', () => {
    renderGame(['e2e4']);

    expect(getSquare('g8').classList).toContain('board__square--draggable');
    expect(getSquare('g1').classList).not.toContain('board__square--draggable');
    expect(getSquare('e8').classList).not.toContain('board__square--draggable');

    cleanup();
    localStorage.clear();
    renderGame(BEFORE_PROMOTION);
    dragPiece({ from: 'b7', to: 'a8' });

    expect(screen.getByRole('dialog', { name: 'Promouvoir le pion en' })).toBeDefined();
    expect(document.querySelectorAll('.board__square--draggable')).toHaveLength(0);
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
    expect(document.activeElement).toBe(getMove('Dh4#'));
    expect(getMove('Dh4#').getAttribute('aria-current')).toBe('true');

    clickSquares('e2');
    expect(document.querySelector('.board__square--selected')).toBeNull();
  });

  it('goes back through the finished game, without the marks of its end but on its last move', () => {
    renderGame(FOOLS_MATE);
    fireEvent.click(screen.getByRole('button', { name: 'Revoir' }));

    fireEvent.keyDown(getMove('Dh4#'), { key: 'ArrowLeft' });

    expect(document.activeElement).toBe(getMove('g4'));
    expect(getSquare('h4').getAttribute('aria-label')).toBe('h4, vide');
    expect(getSquare('e1').querySelector('.board__piece--fallen')).toBeNull();
    expect(document.querySelector('.board--glowing')).toBeNull();
    expect(screen.queryByRole('region', { name: 'Les noirs gagnent' })).toBeNull();

    fireEvent.keyDown(getMove('g4'), { key: 'End' });

    expect(getSquare('e1').querySelector('.board__piece--fallen')).not.toBeNull();
    expect(document.querySelector('.board--glowing')).not.toBeNull();
  });

  it('shows the position of a past move, read-only, and the current one again from « Dernier coup »', () => {
    renderGame(['e2e4', 'e7e5', 'g1f3']);

    fireEvent.click(getMove('e4'));

    expect(getMove('e4').getAttribute('aria-current')).toBe('true');
    expect(getSquare('e4').getAttribute('aria-label')).toBe('e4, pion blanc');
    expect(getSquare('e7').getAttribute('aria-label')).toBe('e7, pion noir');
    expect(getSquare('g1').getAttribute('aria-label')).toBe('g1, cavalier blanc');
    expect(readLastMoveSquares().sort()).toEqual(['e2', 'e4']);
    expect(screen.getByRole('status').textContent).toBe(
      `Position après le coup 1 des blancs${NBSP}: pion blanc de e2 à e4.`
    );
    // The game goes on behind: black is still the side to play.
    expect(document.querySelector('.ec-player--active').dataset.color).toBe('black');
    expect(screen.getByText('Aux noirs de jouer')).toBeDefined();

    clickSquares('b8', 'c6');
    expect(document.querySelector('.board__square--selected')).toBeNull();
    expect(getSquare('b8').getAttribute('aria-label')).toBe('b8, cavalier noir');
    expect(screen.getByRole('list', { name: 'Coups' }).textContent).toBe('1.e4e52.Cf3');

    fireEvent.click(screen.getByRole('button', { name: 'Dernier coup' }));

    expect(getSquare('f3').getAttribute('aria-label')).toBe('f3, cavalier blanc');
    expect(getMove('Cf3').getAttribute('aria-current')).toBe('true');
    expect(screen.getByRole('status').textContent).toBe(
      `Dernier coup${NBSP}: cavalier blanc de g1 à f3. Aux noirs de jouer.`
    );
    clickSquares('b8', 'c6');
    expect(screen.getByRole('list', { name: 'Coups' }).textContent).toBe('1.e4e52.Cf3Cc6');
  });

  it('goes through the moves with the arrows of the list and the buttons under it', () => {
    renderGame(['e2e4', 'e7e5', 'g1f3']);
    getMove('Cf3').focus();

    fireEvent.keyDown(getMove('Cf3'), { key: 'Home' });

    expect(document.activeElement).toBe(getMove('e4'));
    expect(getSquare('e5').getAttribute('aria-label')).toBe('e5, vide');

    fireEvent.click(screen.getByRole('button', { name: 'Coup suivant' }));

    expect(getMove('e5').getAttribute('aria-current')).toBe('true');
    expect(getSquare('e5').getAttribute('aria-label')).toBe('e5, pion noir');
    expect(screen.getByRole('status').textContent).toBe(
      `Position après le coup 1 des noirs${NBSP}: pion noir de e7 à e5.`
    );
  });

  it('shows the king in check and the pieces taken of the position reviewed', () => {
    renderGame(['e2e4', 'f7f6', 'd1h5', 'g7g6', 'h5g6']);
    expect(document.querySelector('.player-strip__advantage').textContent).toBe('+1');

    fireEvent.click(getMove('Dh5+'));

    expect(getSquare('e8').getAttribute('aria-label')).toBe('e8, roi noir, en échec');
    expect(document.querySelector('.player-strip__advantage')).toBeNull();
    expect(screen.getByRole('status').textContent).toBe(
      `Position après le coup 2 des blancs${NBSP}: dame blanche de d1 à h5. ` +
        'Les noirs sont en échec.'
    );
  });

  it('forgets the selection and the promotion choice to review a move', () => {
    renderGame(BEFORE_PROMOTION);
    clickSquares('b7', 'a8');
    expect(screen.getByRole('dialog', { name: 'Promouvoir le pion en' })).toBeDefined();

    fireEvent.click(getMove('a4'));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(getSquare('a4').getAttribute('aria-label')).toBe('a4, pion blanc');

    fireEvent.click(screen.getByRole('button', { name: 'Dernier coup' }));
    clickSquares('b7');
    expect(getSquare('b7').getAttribute('aria-label')).toBe('b7, pion blanc, sélectionnée');
    fireEvent.click(getMove('a4'));
    expect(document.querySelector('.board__square--selected')).toBeNull();
  });

  it('shows the current position again on an action of the game', () => {
    renderGame(['e2e4', 'e7e5', 'g1f3']);
    fireEvent.click(getMove('e4'));

    fireEvent.click(screen.getByRole('button', { name: 'Annuler le coup' }));

    expect(screen.getByRole('list', { name: 'Coups' }).textContent).toBe('1.e4e5');
    expect(getMove('e5').getAttribute('aria-current')).toBe('true');
    expect(getSquare('e5').getAttribute('aria-label')).toBe('e5, pion noir');
  });

  it('shows the current position again on a new game', () => {
    renderGame(['e2e4', 'e7e5', 'g1f3']);
    fireEvent.click(getMove('e4'));

    fireEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }));
    clickSquares('d2', 'd4');

    expect(screen.getByRole('list', { name: 'Coups' }).textContent).toBe('1.d4');
    expect(getSquare('d4').getAttribute('aria-label')).toBe('d4, pion blanc');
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

  it('takes back the last move from « Annuler le coup », a promotion included', () => {
    renderGame(BEFORE_PROMOTION);
    clickSquares('b7', 'a8');
    fireEvent.click(screen.getByRole('button', { name: 'Dame' }));
    expect(getSquare('a8').getAttribute('aria-label')).toBe('a8, dame blanche');

    fireEvent.click(screen.getByRole('button', { name: 'Annuler le coup' }));

    expect(getSquare('a8').getAttribute('aria-label')).toBe('a8, tour noire');
    expect(getSquare('b7').getAttribute('aria-label')).toBe('b7, pion blanc');
    expect(screen.getByRole('list', { name: 'Coups' }).textContent).toBe(
      '1.a4b52.axb5a63.bxa6Fb74.axb7Cc6'
    );
    expect(screen.getByText('Aux blancs de jouer')).toBeDefined();
    expect(JSON.parse(localStorage.getItem(SAVED_GAME_KEY)).moves).toEqual(BEFORE_PROMOTION);
  });

  it('takes back a castling: the king and the rook go back to their squares', () => {
    renderGame(BEFORE_CASTLING);
    clickSquares('e1', 'c1');

    fireEvent.click(screen.getByRole('button', { name: 'Annuler le coup' }));

    expect(getSquare('e1').getAttribute('aria-label')).toBe('e1, roi blanc');
    expect(getSquare('a1').getAttribute('aria-label')).toBe('a1, tour blanche');
    expect(getSquare('c1').getAttribute('aria-label')).toBe('c1, vide');
    expect(getSquare('d1').getAttribute('aria-label')).toBe('d1, vide');
  });

  it('disables « Annuler le coup » before the first move, and gives the focus to the piece that came back', () => {
    renderGame();
    const undo = screen.getByRole('button', { name: 'Annuler le coup' });
    expect(undo.disabled).toBe(true);
    clickSquares('g1', 'f3');
    expect(undo.disabled).toBe(false);

    undo.focus();
    fireEvent.click(undo);

    expect(undo.disabled).toBe(true);
    expect(getSquare('g1').getAttribute('aria-label')).toBe('g1, cavalier blanc');
    expect(document.activeElement).toBe(getSquare('g1'));
    expect(screen.getByRole('status').textContent).toBe('Aux blancs de jouer.');
  });

  it('disables the three actions once the game is over', () => {
    renderGame(FOOLS_MATE);

    fireEvent.click(screen.getByRole('button', { name: 'Revoir' }));

    expect(screen.getByRole('button', { name: 'Annuler le coup' }).disabled).toBe(true);
    expect(screen.getByRole('button', { name: 'Déclarer nulle' }).disabled).toBe(true);
    expect(screen.getByRole('button', { name: 'Abandonner' }).disabled).toBe(true);
  });

  it('asks the side to play to confirm its resignation, and goes on with « Continuer »', () => {
    renderGame(['e2e4', 'e7e5']);
    const opener = screen.getByRole('button', { name: 'Abandonner' });
    expect(opener.getAttribute('aria-haspopup')).toBe('dialog');

    const modal = openResignationModal(opener);

    expect(modal.closest('.modal').className).toBe('modal modal--over-board');
    expect(
      within(modal).getByText('Les blancs abandonnent et les noirs gagnent la partie.')
    ).toBeDefined();
    const [cancel, confirm] = within(modal).getAllByRole('button');
    expect([cancel.textContent, confirm.textContent]).toEqual(['Continuer', 'Abandonner']);
    expect(confirm.className).toContain('ec-btn--solid-danger');
    expect(document.activeElement).toBe(cancel);

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);

    fireEvent.click(
      within(openResignationModal(opener)).getByRole('button', { name: 'Continuer' })
    );

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);
    expect(screen.getByText('Aux blancs de jouer')).toBeDefined();
    clickSquares('g1', 'f3');
    expect(screen.getByRole('list', { name: 'Coups' }).textContent).toBe('1.e4e52.Cf3');
  });

  it('ends the game on the resignation of black, with the winner, the move and the glow', () => {
    renderGame(['e2e4']);
    const modal = openResignationModal(screen.getByRole('button', { name: 'Abandonner' }));
    expect(
      within(modal).getByText('Les noirs abandonnent et les blancs gagnent la partie.')
    ).toBeDefined();

    fireEvent.click(within(modal).getByRole('button', { name: 'Abandonner' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    const card = screen.getByRole('region', { name: 'Les blancs gagnent' });
    expect(within(card).getByText('Les noirs abandonnent au 1er coup.')).toBeDefined();
    expect(document.activeElement).toBe(within(card).getByRole('button', { name: 'Rejouer' }));
    expect(getSquare('e8').querySelector('.board__piece--fallen')).not.toBeNull();
    expect(document.querySelector('.board--glowing')).not.toBeNull();
    expect(document.querySelector('.ec-player--active')).toBeNull();
    expect(screen.getByRole('status').textContent).toBe(
      `Dernier coup${NBSP}: pion blanc de e2 à e4. Les noirs abandonnent, les blancs gagnent.`
    );
    expect(JSON.parse(localStorage.getItem(SAVED_GAME_KEY))).toMatchObject({
      version: 1,
      moves: ['e2e4'],
      isResigned: true,
    });

    fireEvent.click(within(card).getByRole('button', { name: 'Revoir' }));

    expect(screen.getByRole('button', { name: 'Abandonner' }).disabled).toBe(true);
    clickSquares('e7');
    expect(document.querySelector('.board__square--selected')).toBeNull();
  });

  it('ends the game on the resignation of white, at the number of its move', () => {
    renderGame(BEFORE_CASTLING);
    const modal = openResignationModal(screen.getByRole('button', { name: 'Abandonner' }));

    fireEvent.click(within(modal).getByRole('button', { name: 'Abandonner' }));

    const card = screen.getByRole('region', { name: 'Les noirs gagnent' });
    expect(within(card).getByText('Les blancs abandonnent au 8e coup.')).toBeDefined();
    expect(getSquare('e1').querySelector('.board__piece--fallen')).not.toBeNull();
  });

  it('finds the resignation after a reload, then starts a new game', () => {
    localStorage.setItem(
      SAVED_GAME_KEY,
      serializeSavedGame({ moves: ['e2e4', 'e7e5'], isResigned: true })
    );
    render(<LocalGameScreen />);

    const card = screen.getByRole('region', { name: 'Les noirs gagnent' });
    expect(within(card).getByText('Les blancs abandonnent au 2e coup.')).toBeDefined();
    fireEvent.click(within(card).getByRole('button', { name: 'Rejouer' }));

    expect(screen.getByText('Aux blancs de jouer')).toBeDefined();
    expect(screen.getByRole('button', { name: 'Abandonner' }).disabled).toBe(false);
  });

  it('lets the player resign while the computer thinks, without « Déclarer nulle »', () => {
    const { startEngine, engine } = createFakeEngine();
    render(
      <MemoryRouter>
        <ComputerGameScreen startEngine={startEngine} />
      </MemoryRouter>
    );
    expect(screen.getByRole('button', { name: 'Annuler le coup' }).disabled).toBe(true);
    expect(screen.queryByRole('button', { name: 'Déclarer nulle' })).toBeNull();

    const modal = openResignationModal(screen.getByRole('button', { name: 'Abandonner' }));
    expect(within(modal).getByText('L’ordinateur gagne la partie.')).toBeDefined();
    fireEvent.click(within(modal).getByRole('button', { name: 'Abandonner' }));

    const card = screen.getByRole('region', { name: 'Défaite' });
    expect(within(card).getByText('Vous abandonnez au 1er coup.')).toBeDefined();
    expect(document.activeElement).toBe(within(card).getByRole('button', { name: 'Rejouer' }));
    expect(getSquare('e8').querySelector('.board__piece--fallen')).not.toBeNull();
    expect(document.querySelector('.board--glowing')).toBeNull();
    expect(engine.cancel).toHaveBeenCalled();
  });

  it('takes back the reply of the computer with the move of the player, then gives the focus to the piece', async () => {
    const { startEngine, searches } = createFakeEngine();
    render(
      <MemoryRouter>
        <ComputerGameScreen startEngine={startEngine} />
      </MemoryRouter>
    );
    await act(async () => {
      searches[0].resolve('e2e4');
    });
    const undo = screen.getByRole('button', { name: 'Annuler le coup' });
    expect(undo.disabled).toBe(true);
    clickSquares('e7', 'e5');
    expect(undo.disabled).toBe(false);
    await act(async () => {
      searches[1].resolve('g1f3');
    });

    undo.focus();
    fireEvent.click(undo);

    expect(screen.getByRole('list', { name: 'Coups' }).textContent).toBe('1.e4');
    expect(getSquare('e7').getAttribute('aria-label')).toBe('e7, pion noir');
    expect(getSquare('g1').getAttribute('aria-label')).toBe('g1, cavalier blanc');
    expect(undo.disabled).toBe(true);
    expect(document.activeElement).toBe(getSquare('e7'));
    expect(screen.getByText('À vous de jouer')).toBeDefined();
  });

  it('keeps the position reviewed while the computer answers behind it', async () => {
    const { startEngine, searches } = createFakeEngine();
    render(
      <MemoryRouter>
        <ComputerGameScreen startEngine={startEngine} />
      </MemoryRouter>
    );
    await act(async () => {
      searches[0].resolve('e2e4');
    });
    clickSquares('e7', 'e5');

    fireEvent.click(getMove('e4'));
    await act(async () => {
      searches[1].resolve('g1f3');
    });

    expect(screen.getByRole('list', { name: 'Coups' }).textContent).toBe('1.e4e52.Cf3');
    expect(getMove('e4').getAttribute('aria-current')).toBe('true');
    expect(getSquare('e7').getAttribute('aria-label')).toBe('e7, pion noir');
    expect(getSquare('g1').getAttribute('aria-label')).toBe('g1, cavalier blanc');
    clickSquares('b8', 'c6');
    expect(getSquare('c6').getAttribute('aria-label')).toBe('c6, vide');

    fireEvent.click(screen.getByRole('button', { name: 'Dernier coup' }));
    clickSquares('b8', 'c6');

    expect(screen.getByRole('list', { name: 'Coups' }).textContent).toBe('1.e4e52.Cf3Cc6');
  });

  it('takes back the move of the player while the computer thinks, and stops its search', async () => {
    const { startEngine, searches, engine } = createFakeEngine();
    render(
      <MemoryRouter>
        <ComputerGameScreen startEngine={startEngine} />
      </MemoryRouter>
    );
    await act(async () => {
      searches[0].resolve('e2e4');
    });
    clickSquares('e7', 'e5');
    await act(async () => {
      searches[1].resolve('g1f3');
    });
    clickSquares('b8', 'c6');
    expect(screen.getByText('L’ordinateur réfléchit…')).toBeDefined();
    const undo = screen.getByRole('button', { name: 'Annuler le coup' });

    undo.focus();
    fireEvent.click(undo);

    expect(engine.cancel).toHaveBeenCalled();
    expect(screen.getByRole('list', { name: 'Coups' }).textContent).toBe('1.e4e52.Cf3');
    expect(getSquare('b8').getAttribute('aria-label')).toBe('b8, cavalier noir');
    expect(screen.getByText('À vous de jouer')).toBeDefined();
    // A move of the player is left to take back: the button keeps the focus.
    expect(undo.disabled).toBe(false);
    expect(document.activeElement).toBe(undo);
    await act(async () => {
      searches[2].resolve('d2d4');
    });
    expect(screen.getByRole('list', { name: 'Coups' }).textContent).toBe('1.e4e52.Cf3');
  });

  it('asks to confirm the draw in a modal over the board, and goes on when cancelled', () => {
    renderGame(['e2e4']);
    const opener = screen.getByRole('button', { name: 'Déclarer nulle' });
    expect(opener.getAttribute('aria-haspopup')).toBe('dialog');

    const modal = openDrawModal(opener);

    expect(modal.closest('.board')).not.toBeNull();
    expect(modal.closest('.modal').className).toBe('modal modal--over-board');
    expect(within(modal).getByText(/la partie s’arrête sur une nulle/)).toBeDefined();
    expect(document.activeElement).toBe(within(modal).getByRole('button', { name: 'Annuler' }));

    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(opener);
    expect(screen.getByText('Aux noirs de jouer')).toBeDefined();

    fireEvent.click(within(openDrawModal(opener)).getByRole('button', { name: 'Annuler' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(readSavedGame()).toMatchObject({ moves: ['e2e4'], isDrawAgreed: false });
  });

  it('ends the game on a confirmed draw, with its card, which takes the focus', () => {
    renderGame(['e2e4']);
    const modal = openDrawModal(screen.getByRole('button', { name: 'Déclarer nulle' }));

    fireEvent.click(within(modal).getByRole('button', { name: 'Déclarer nulle' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    const card = screen.getByRole('region', { name: 'Nulle' });
    expect(within(card).getByText('Partie nulle d’un commun accord.')).toBeDefined();
    expect(document.activeElement).toBe(within(card).getByRole('button', { name: 'Rejouer' }));
    expect(document.querySelectorAll('.board__piece--lit')).toHaveLength(2);
    expect(document.querySelector('.ec-player--active')).toBeNull();
    expect(screen.getByRole('status').textContent).toBe(
      `Dernier coup${NBSP}: pion blanc de e2 à e4. Match nul${NBSP}: d’un commun accord.`
    );

    clickSquares('e7');
    expect(document.querySelector('.board__square--selected')).toBeNull();
  });

  it('finds the agreed draw after a reload, then starts a new game', () => {
    localStorage.setItem(
      SAVED_GAME_KEY,
      serializeSavedGame({ moves: ['e2e4'], isDrawAgreed: true })
    );
    render(<LocalGameScreen />);

    const card = screen.getByRole('region', { name: 'Nulle' });
    expect(document.activeElement).toBe(document.body);
    fireEvent.click(within(card).getByRole('button', { name: 'Rejouer' }));

    expect(screen.getByText('Aux blancs de jouer')).toBeDefined();
    expect(screen.getByRole('button', { name: 'Déclarer nulle' }).disabled).toBe(false);
  });

  it('forgets the promotion choice to ask for the draw, and the draw for a new game', () => {
    renderGame(BEFORE_PROMOTION);
    clickSquares('b7', 'b8');
    expect(screen.getByRole('dialog', { name: 'Promouvoir le pion en' })).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: 'Déclarer nulle' }));

    expect(screen.queryByRole('dialog', { name: 'Promouvoir le pion en' })).toBeNull();
    expect(screen.getByRole('dialog', { name: DRAW_TITLE })).toBeDefined();

    fireEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByText('Aucun coup joué')).toBeDefined();
  });

  it('closes the modal of the draw when « Annuler le coup » takes back a move', () => {
    renderGame(['e2e4', 'e7e5']);
    fireEvent.click(screen.getByRole('button', { name: 'Déclarer nulle' }));

    fireEvent.click(screen.getByRole('button', { name: 'Annuler le coup' }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('list', { name: 'Coups' }).textContent).toBe('1.e4');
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

  describe('particles', () => {
    let frames;
    let context;
    let restoreLayout;

    beforeEach(() => {
      // happy-dom passes no custom property down to the children, as browsers do.
      const theme = document.head.appendChild(document.createElement('style'));
      theme.textContent = '.particle-layer { --brass: #e3b448; --piece-white: #fbf8f1; }';
      frames = stubAnimationFrames();
      context = stubCanvasContext();
      restoreLayout = stubLayout({ box: SQUARE_BOX, canvasSize: { width: 1024, height: 900 } });
    });

    afterEach(() => {
      restoreLayout();
      vi.restoreAllMocks();
      document.head.replaceChildren();
    });

    /** Runs the frames asked for, a while after now. */
    const runFrameSoon = () => frames.runFrame(window.performance.now() + 100);

    it('lays a layer of particles over the screen, that screen readers skip', () => {
      renderGame();

      const layer = screen.getByRole('main').querySelector(':scope > canvas.particle-layer');
      expect(layer.getAttribute('aria-hidden')).toBe('true');
      expect(frames.countPending()).toBe(0);
    });

    it('bursts the piece just taken into its ripple and its shards', () => {
      renderGame(['e2e4', 'd7d5']);

      clickSquares('e4', 'd5');
      runFrameSoon();

      expect(context.countCalls('arc')).toBe(1);
      expect(context.countCalls('fill')).toBe(12);
    });

    it('bursts nothing for a capture found on a reload, nor for a move that takes nothing', () => {
      renderGame(['e2e4', 'd7d5', 'e4d5']);
      expect(frames.countPending()).toBe(0);

      clickSquares('g8', 'f6');

      expect(frames.countPending()).toBe(0);
      expect(context.calls).toEqual([]);
    });

    it('drops confetti when the game is won, and wipes them for a new game', () => {
      renderGame(FOOLS_MATE.slice(0, -1));

      clickSquares('d8', 'h4');
      expect(frames.countPending()).toBe(1);
      frames.runFrame(window.performance.now() + 1500);
      expect(context.countCalls('fill')).toBeGreaterThan(0);

      fireEvent.click(screen.getByRole('button', { name: 'Rejouer' }));
      expect(frames.countPending()).toBe(0);
    });

    it('drops no confetti for a game found won after a reload', () => {
      renderGame(FOOLS_MATE);

      expect(screen.getByRole('region', { name: 'Les noirs gagnent' })).toBeDefined();
      expect(frames.countPending()).toBe(0);
    });

    it('lays the layer over the screen of a phone too', () => {
      window.happyDOM.setViewport(PHONE_VIEWPORT);
      renderGame(['e2e4', 'd7d5']);

      expect(
        screen.getByRole('main').querySelector(':scope > canvas.particle-layer')
      ).not.toBeNull();
      clickSquares('e4', 'd5');
      runFrameSoon();
      expect(context.countCalls('arc')).toBe(1);
    });
  });

  describe('flight of the piece taken', () => {
    let restoreLayout;
    let animate;

    beforeEach(() => {
      stubAnimationFrames();
      stubCanvasContext();
      restoreLayout = stubLayout({ box: SQUARE_BOX, canvasSize: { width: 1024, height: 900 } });
      animate = vi.spyOn(Element.prototype, 'animate').mockImplementation(() => ({}));
    });

    afterEach(() => {
      restoreLayout();
      vi.restoreAllMocks();
      document.documentElement.removeAttribute(MOTION_ATTRIBUTE);
    });

    /** Returns the flying pieces of the screen. */
    const getFlyingPieces = () => [...document.querySelectorAll('.capture-flight-layer__piece')];

    /** Returns the glyph of a piece taken, of a type, in the strip of a color. */
    const getReserveGlyph = ({ color, type }) =>
      document.querySelector(`.player-strip[data-color="${color}"] [data-captured-type="${type}"]`);

    /** Tells whether an element played an animation of its opacity alone. */
    const hasFaded = (element) =>
      animate.mock.contexts.some(
        (context, index) =>
          context === element && animate.mock.calls[index][0].every((frame) => 'opacity' in frame)
      );

    it('lays a layer of flights over the screen, after the particles, that screen readers skip', () => {
      renderGame();

      const layer = screen.getByRole('main').querySelector(':scope > .capture-flight-layer');
      expect(layer.previousElementSibling.className).toBe('particle-layer');
      expect(layer.getAttribute('aria-hidden')).toBe('true');
      expect(layer.childElementCount).toBe(0);
    });

    it('flies the pawn of black taken by white to the reserve of white, hidden until then', () => {
      renderGame(['e2e4', 'd7d5']);

      clickSquares('e4', 'd5');

      const [piece] = getFlyingPieces();
      expect(getFlyingPieces()).toHaveLength(1);
      expect(piece.className).toContain('ec-piece--black');
      expect(piece.textContent).toMatch(/^♟/);
      expect(hasFaded(getReserveGlyph({ color: 'white', type: 'pawn' }))).toBe(true);
    });

    it('flies the pawn of white taken by black to the reserve of black', () => {
      renderGame(['e2e4', 'd7d5', 'b1c3']);

      clickSquares('d5', 'e4');

      expect(getFlyingPieces()[0].className).toContain('ec-piece--white');
      expect(hasFaded(getReserveGlyph({ color: 'black', type: 'pawn' }))).toBe(true);
    });

    it('flies the pawn taken en passant', () => {
      renderGame(['e2e4', 'a7a6', 'e4e5', 'd7d5']);

      clickSquares('e5', 'd6');

      expect(getFlyingPieces()).toHaveLength(1);
      expect(hasFaded(getReserveGlyph({ color: 'white', type: 'pawn' }))).toBe(true);
    });

    it('flies nothing for a capture found on a reload, nor for a move that takes nothing', () => {
      renderGame(['e2e4', 'd7d5', 'e4d5']);

      clickSquares('g8', 'f6');

      expect(getFlyingPieces()).toHaveLength(0);
    });

    it('flies nothing when the page reduces its motion', () => {
      document.documentElement.setAttribute(MOTION_ATTRIBUTE, MOTIONS.reduced);
      renderGame(['e2e4', 'd7d5']);

      clickSquares('e4', 'd5');

      expect(getFlyingPieces()).toHaveLength(0);
      expect(hasFaded(getReserveGlyph({ color: 'white', type: 'pawn' }))).toBe(false);
    });

    it('reads the same announcement with the flight as with the fade', () => {
      renderGame(['e2e4', 'd7d5']);
      clickSquares('e4', 'd5');
      const withFlight = screen.getByRole('status').textContent;
      cleanup();

      document.documentElement.setAttribute(MOTION_ATTRIBUTE, MOTIONS.reduced);
      renderGame(['e2e4', 'd7d5']);
      clickSquares('e4', 'd5');

      expect(screen.getByRole('status').textContent).toBe(withFlight);
      expect(withFlight).toContain('d5');
    });

    it('flies the piece taken on the screen of a phone too', () => {
      window.happyDOM.setViewport(PHONE_VIEWPORT);
      renderGame(['e2e4', 'd7d5']);

      clickSquares('e4', 'd5');

      const layer = screen.getByRole('main').querySelector(':scope > .capture-flight-layer');
      expect(layer.childElementCount).toBe(1);
      expect(hasFaded(getReserveGlyph({ color: 'white', type: 'pawn' }))).toBe(true);
    });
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

    it('reviews a past position from the sheet, then under the board once it is closed', () => {
      renderGame(['e2e4', 'e7e5', 'g1f3']);
      const line = screen.getByRole('button', { name: 'Voir tous les coups' });
      line.focus();
      fireEvent.click(line);
      const sheet = screen.getByRole('dialog', { name: 'Coups' });

      fireEvent.click(within(sheet).getByRole('button', { name: 'e5' }));

      expect(getSquare('e5').getAttribute('aria-label')).toBe('e5, pion noir');
      expect(getSquare('f3').getAttribute('aria-label')).toBe('f3, vide');

      fireEvent.keyDown(document, { key: 'Escape' });

      expect(screen.queryByRole('dialog')).toBeNull();
      expect(document.activeElement).toBe(line);
      expect(line.textContent).toBe('1.e4e5');
      expect(getSquare('f3').getAttribute('aria-label')).toBe('f3, vide');
      clickSquares('b8');
      expect(document.querySelector('.board__square--selected')).toBeNull();

      fireEvent.click(screen.getByRole('button', { name: 'Dernier coup' }));

      expect(getSquare('f3').getAttribute('aria-label')).toBe('f3, cavalier blanc');
      expect(line.textContent).toBe('1.e4e52.Cf3');
      expect(document.activeElement).toBe(line);
      expect(screen.queryByRole('button', { name: 'Dernier coup' })).toBeNull();
    });

    it('opens the review in the sheet from « Revoir », then gives the focus to the line', () => {
      renderGame(FOOLS_MATE);

      fireEvent.click(screen.getByRole('button', { name: 'Revoir' }));

      expect(screen.queryByRole('region', { name: 'Les noirs gagnent' })).toBeNull();
      const sheet = screen.getByRole('dialog', { name: 'Coups' });
      expect(document.activeElement).toBe(within(sheet).getByRole('button', { name: 'Dh4#' }));
      fireEvent.keyDown(document.activeElement, { key: 'ArrowLeft' });
      expect(getSquare('h4').getAttribute('aria-label')).toBe('h4, vide');

      fireEvent.keyDown(document, { key: 'Escape' });

      expect(document.activeElement).toBe(
        screen.getByRole('button', { name: 'Voir tous les coups' })
      );
      expect(screen.getByRole('button', { name: 'Dernier coup' })).toBeDefined();
    });

    it('reviews from the sheet over the end of game card, which shows the end again once closed', () => {
      renderGame(FOOLS_MATE);
      fireEvent.click(screen.getByRole('button', { name: 'Coups' }));
      const sheet = screen.getByRole('dialog', { name: 'Coups' });

      fireEvent.click(within(sheet).getByRole('button', { name: 'e5' }));

      expect(getSquare('h4').getAttribute('aria-label')).toBe('h4, vide');
      expect(getSquare('e1').querySelector('.board__piece--fallen')).toBeNull();

      fireEvent.keyDown(document, { key: 'Escape' });

      expect(screen.getByRole('region', { name: 'Les noirs gagnent' })).toBeDefined();
      expect(getSquare('h4').getAttribute('aria-label')).toBe('h4, dame noire');
      expect(getSquare('e1').querySelector('.board__piece--fallen')).not.toBeNull();

      fireEvent.click(screen.getByRole('button', { name: 'Coups' }));
      const reopened = screen.getByRole('dialog', { name: 'Coups' });
      expect(
        within(reopened).getByRole('button', { name: 'Dh4#' }).getAttribute('aria-current')
      ).toBe('true');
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

    it('takes back the last move from « Annuler » of the action bar', () => {
      renderGame(['e2e4', 'e7e5']);
      const bar = screen.getByRole('navigation', { name: 'Actions de partie' });

      fireEvent.click(within(bar).getByRole('button', { name: 'Annuler le coup' }));

      expect(screen.getByRole('button', { name: 'Voir tous les coups' }).textContent).toBe('1.e4');
      expect(getSquare('e7').getAttribute('aria-label')).toBe('e7, pion noir');
    });

    it('asks to confirm the draw in a sheet from « Nulle », then ends the game', () => {
      renderGame(['e2e4']);
      const bar = screen.getByRole('navigation', { name: 'Actions de partie' });
      const opener = within(bar).getByRole('button', { name: 'Déclarer nulle' });

      const sheet = openDrawModal(opener);

      expect(sheet.closest('.sheet')).not.toBeNull();
      expect(sheet.closest('[role="grid"]')).toBeNull();
      const cancel = within(sheet).getByRole('button', { name: 'Annuler' });
      expect(document.activeElement).toBe(cancel);
      fireEvent.click(cancel);
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(document.activeElement).toBe(opener);

      fireEvent.click(
        within(openDrawModal(opener)).getByRole('button', { name: 'Déclarer nulle' })
      );

      const card = screen.getByRole('region', { name: 'Nulle' });
      expect(document.activeElement).toBe(within(card).getByRole('button', { name: 'Rejouer' }));
      expect(opener.disabled).toBe(true);
      expect(within(bar).getByRole('button', { name: 'Annuler le coup' }).disabled).toBe(true);
    });

    it('asks to confirm the resignation in a sheet from « Abandon », then ends the game', () => {
      renderGame(['e2e4', 'e7e5']);
      const bar = screen.getByRole('navigation', { name: 'Actions de partie' });
      const opener = within(bar).getByRole('button', { name: 'Abandonner' });

      const sheet = openResignationModal(opener);

      expect(sheet.closest('.sheet')).not.toBeNull();
      const [, confirm, cancel] = within(sheet).getAllByRole('button');
      expect([confirm.textContent, cancel.textContent]).toEqual(['Abandonner', 'Continuer']);
      expect(document.activeElement).toBe(cancel);
      fireEvent.click(cancel);
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(document.activeElement).toBe(opener);

      fireEvent.click(
        within(openResignationModal(opener)).getByRole('button', { name: 'Abandonner' })
      );

      const card = screen.getByRole('region', { name: 'Les noirs gagnent' });
      expect(within(card).getByText('Les blancs abandonnent au 2e coup.')).toBeDefined();
      expect(document.activeElement).toBe(within(card).getByRole('button', { name: 'Rejouer' }));
      expect(opener.disabled).toBe(true);
    });
  });

  describe('on a phone held sideways', () => {
    /** Renders the local game after its moves, in a router for the link of the logo. */
    const renderSidewaysGame = (moves = []) => {
      if (moves.length > 0) localStorage.setItem(SAVED_GAME_KEY, serializeSavedGame({ moves }));
      return render(
        <MemoryRouter>
          <LocalGameScreen />
        </MemoryRouter>
      );
    };

    /** Returns the action bar of the column. */
    const getBar = () => screen.getByRole('navigation', { name: 'Actions de partie' });

    beforeEach(() => {
      window.happyDOM.setViewport(SIDEWAYS_PHONE_VIEWPORT);
    });

    it('lays the board on the left and the column of the game on the right', () => {
      renderSidewaysGame(['e2e4']);

      const main = screen.getByRole('main');
      expect(main.className).toBe('landscape-game-layout');
      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Partie locale');
      const boardSection = screen.getByRole('region', { name: 'Plateau' });
      expect(within(boardSection).getByRole('grid', { name: 'Échiquier' })).toBeDefined();
      expect(within(boardSection).queryByText('Noirs')).toBeNull();
      expect(screen.getByRole('link', { name: 'Accueil' }).getAttribute('href')).toBe('/');
      expect(readStripNames()).toEqual(['Noirs', 'Blancs']);
      expect(document.querySelector('.player-strip--compact')).not.toBeNull();
      expect(screen.getByRole('list', { name: 'Coups' }).textContent).toBe('1.e4');
      expect(screen.queryByRole('complementary')).toBeNull();
      expect(screen.getByRole('status').textContent).toBe(
        `Dernier coup${NBSP}: pion blanc de e2 à e4. Aux noirs de jouer.`
      );
    });

    it('offers the actions of the bar of a phone, but « Coups », whose list stands above', () => {
      renderSidewaysGame(['e2e4']);

      expect(
        within(getBar())
          .getAllByRole('button')
          .map(({ textContent }) => textContent)
      ).toEqual(['Retourner', 'Annuler', 'Nulle', 'Abandon']);
      expect(screen.queryByRole('button', { name: 'Nouvelle partie' })).toBeNull();
      expect(screen.queryByRole('button', { name: 'Voir tous les coups' })).toBeNull();

      fireEvent.click(within(getBar()).getByRole('button', { name: 'Retourner le plateau' }));

      expect(readStripNames()).toEqual(['Blancs', 'Noirs']);
    });

    it('takes the layout of a phone held upright and back as the window turns', () => {
      renderSidewaysGame();

      act(() => window.happyDOM.setViewport(PHONE_VIEWPORT));
      expect(screen.getByRole('main').className).toBe('phone-game-layout');

      act(() => window.happyDOM.setViewport(SIDEWAYS_PHONE_VIEWPORT));
      expect(screen.getByRole('main').className).toBe('landscape-game-layout');
    });

    it('asks for the new piece of a pawn over the board, not in a sheet', () => {
      renderSidewaysGame(BEFORE_PROMOTION);

      clickSquares('b7', 'a8');

      const chooser = screen.getByRole('dialog', { name: 'Promouvoir le pion en' });
      expect(chooser.closest('.sheet')).toBeNull();
      expect(chooser.closest('.board')).not.toBeNull();
      fireEvent.click(within(chooser).getByRole('button', { name: 'Dame' }));
      expect(getSquare('a8').getAttribute('aria-label')).toBe('a8, dame blanche');
    });

    it('asks to confirm the resignation in a window in the middle of the screen', () => {
      renderSidewaysGame(['e2e4', 'e7e5']);
      const opener = within(getBar()).getByRole('button', { name: 'Abandonner' });

      const modal = openResignationModal(opener);

      expect(modal.closest('.sheet')).toBeNull();
      expect(modal.closest('.board')).toBeNull();
      expect(modal.parentElement.className).toBe('modal');
      expect(document.activeElement).toBe(within(modal).getByRole('button', { name: 'Continuer' }));

      fireEvent.click(within(modal).getByRole('button', { name: 'Abandonner' }));

      const card = screen.getByRole('region', { name: 'Les noirs gagnent' });
      expect(document.activeElement).toBe(within(card).getByRole('button', { name: 'Rejouer' }));
    });

    it('shows the end of game card over the board, beside the moves', () => {
      renderSidewaysGame(FOOLS_MATE);

      const card = screen.getByRole('region', { name: 'Les noirs gagnent' });
      expect(card.parentElement.className).toBe('game-screen__end-card-layer');
      expect(card.closest('.board')).not.toBeNull();
      expect(screen.getByRole('list', { name: 'Coups' })).toBeDefined();
      expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
    });

    it('puts the card away for the review from « Revoir », on the last move', () => {
      renderSidewaysGame(FOOLS_MATE);

      fireEvent.click(screen.getByRole('button', { name: 'Revoir' }));

      expect(screen.queryByRole('region', { name: 'Les noirs gagnent' })).toBeNull();
      expect(document.activeElement).toBe(getMove('Dh4#'));
      fireEvent.keyDown(document.activeElement, { key: 'ArrowLeft' });
      expect(getSquare('h4').getAttribute('aria-label')).toBe('h4, vide');
    });

    it('puts the card away for the position of a move pressed in the list', () => {
      renderSidewaysGame(FOOLS_MATE);

      fireEvent.click(getMove('e5'));

      expect(screen.queryByRole('region', { name: 'Les noirs gagnent' })).toBeNull();
      expect(getSquare('h4').getAttribute('aria-label')).toBe('h4, vide');
      expect(getMove('e5').getAttribute('aria-current')).toBe('true');
      expect(screen.getByRole('button', { name: 'Dernier coup' })).toBeDefined();
    });

    it('keeps the end of game card of a phone held upright, from a move of the sheet', () => {
      window.happyDOM.setViewport(PHONE_VIEWPORT);
      renderSidewaysGame(FOOLS_MATE);
      fireEvent.click(screen.getByRole('button', { name: 'Coups' }));

      fireEvent.click(
        within(screen.getByRole('dialog', { name: 'Coups' })).getByRole('button', { name: 'e5' })
      );
      fireEvent.keyDown(document, { key: 'Escape' });

      expect(screen.getByRole('region', { name: 'Les noirs gagnent' })).toBeDefined();
    });
  });
});
