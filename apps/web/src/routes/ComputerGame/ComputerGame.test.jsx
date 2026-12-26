import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createAccountWrapper,
  markSignedIn,
  readRequestBody,
  resetAccountState,
  stubAccountApi,
} from '../../account/test-utils.js';
import { createFakeEngine } from '../../engine/test-utils.js';
import { SAVED_COMPUTER_GAME_KEY } from '../../game/saved-computer-game/constants.js';
import { readSavedComputerGame, saveComputerGame } from '../../game/saved-computer-game/storage.js';
import { FOOLS_MATE } from '../../game/test-utils.js';
import { ComputerGame } from './ComputerGame.jsx';

/** The settings that the settings screen hands the game: level 6, the player with black. */
const SETTINGS = Object.freeze({ level: 6, playerColor: 'black' });

/** Shows the screen of the settings, in place of the settings themselves, with its history. */
function SettingsProbe() {
  const location = useLocation();
  return <h1>{`Réglages ${location.pathname}`}</h1>;
}

/**
 * Renders the game against the computer on a fake engine, with the state of the history that the
 * settings give it, and the settings screen it goes back to.
 *
 * @param {unknown} [state] The state of the history.
 */
function renderGame(state) {
  const kit = createFakeEngine();
  const rendered = render(
    <MemoryRouter initialEntries={[{ pathname: '/partie/ordinateur', state }]}>
      <Routes>
        <Route path="/ordinateur" element={<SettingsProbe />} />
        <Route path="/partie/ordinateur" element={<ComputerGame startEngine={kit.startEngine} />} />
      </Routes>
    </MemoryRouter>,
    { wrapper: createAccountWrapper(null) }
  );
  return { ...rendered, ...kit };
}

/** Reads the names of the players, from the top of the board to its bottom. */
function readStripNames() {
  return [...document.querySelectorAll('.player-strip__name')].map((name) => name.textContent);
}

describe('ComputerGame', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    resetAccountState();
  });

  it('gives back the game after a reload: moves, level, side and player to move', async () => {
    const { searches } = renderGame(SETTINGS);
    await act(async () => {
      searches[0].resolve('e2e4');
    });
    cleanup();

    const reopened = renderGame(SETTINGS);

    expect(reopened.startEngine).toHaveBeenCalledWith({ level: 6 });
    expect(readStripNames()).toEqual(['Ordinateur niveau 6', 'Vous']);
    expect(screen.getByRole('list', { name: 'Coups' }).textContent).toBe('1.e4');
    expect(screen.getByText('À vous de jouer')).toBeDefined();
    expect(reopened.searches).toHaveLength(0);
  });

  it('opens the kept game without the state of the history, at its own level and side', () => {
    saveComputerGame({ level: 2, playerColor: 'white', moves: ['e2e4', 'e7e5'] });

    const { startEngine } = renderGame();

    expect(startEngine).toHaveBeenCalledWith({ level: 2 });
    expect(readStripNames()).toEqual(['Ordinateur niveau 2', 'Vous']);
  });

  it('has the computer play the move it owed, once', async () => {
    saveComputerGame({ level: 2, playerColor: 'white', moves: ['e2e4'] });
    const { searches } = renderGame();
    expect(searches.map(({ moves }) => moves)).toEqual([['e2e4']]);

    await act(async () => {
      searches[0].resolve('e7e5');
    });

    expect(searches).toHaveLength(1);
    expect(readSavedComputerGame().moves).toEqual(['e2e4', 'e7e5']);
    expect(screen.getByText('À vous de jouer')).toBeDefined();
  });

  it('gives the game that ends to the account of the player, with its level and side', async () => {
    saveComputerGame({ level: 3, playerColor: 'black', moves: FOOLS_MATE.slice(0, 3) });
    const fetchStub = stubAccountApi({
      '/api/me': { body: { id: 'user-1' } },
      '/api/games': { body: {} },
    });
    markSignedIn();
    renderGame();

    fireEvent.click(document.querySelector('[data-square="d8"]'));
    fireEvent.click(document.querySelector('[data-square="h4"]'));

    await waitFor(() => expect(fetchStub).toHaveBeenCalledWith('/api/games', expect.anything()));
    expect(readRequestBody({ fetchStub, path: '/api/games' })).toEqual({
      accountId: 'user-1',
      id: readSavedComputerGame().id,
      mode: 'computer',
      moves: [...FOOLS_MATE],
      ending: null,
      level: 3,
      playerColor: 'black',
    });
  });

  it('shows a finished game without its card, then starts a new one at the same settings', () => {
    saveComputerGame({ level: 2, playerColor: 'white', moves: [...FOOLS_MATE] });
    renderGame();

    expect(screen.getByText('Défaite')).toBeDefined();
    expect(screen.queryByRole('region', { name: 'Défaite' })).toBeNull();
    expect(document.activeElement).toBe(document.body);

    fireEvent.click(screen.getByRole('button', { name: 'Nouvelle partie' }));

    expect(readSavedComputerGame()).toMatchObject({
      level: 2,
      playerColor: 'white',
      moves: [],
      isResigned: false,
    });
    expect(screen.getByText('À vous de jouer')).toBeDefined();
  });

  it.each([
    ['is not JSON', '{"version":1'],
    ['has another version', '{"version":2,"level":4,"playerColor":"white","moves":[]}'],
    ['has a level outside 1 to 8', '{"version":1,"level":9,"playerColor":"white","moves":[]}'],
    ['has an illegal move', '{"version":1,"level":4,"playerColor":"white","moves":["e2e5"]}'],
  ])('goes to the settings when the kept game %s, even after a reload', (_case, text) => {
    localStorage.setItem(SAVED_COMPUTER_GAME_KEY, text);

    const { startEngine } = renderGame(SETTINGS);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Réglages /ordinateur');
    expect(startEngine).not.toHaveBeenCalled();
  });

  it('plays the game of the settings without a storage', () => {
    vi.stubGlobal('localStorage', undefined);

    const { startEngine } = renderGame(SETTINGS);

    expect(startEngine).toHaveBeenCalledWith({ level: 6 });
  });

  it('plays at the level and on the side that the settings chose', async () => {
    const { startEngine, searches } = renderGame(SETTINGS);

    expect(startEngine).toHaveBeenCalledWith({ level: 6 });
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Contre l’ordinateur');
    expect(screen.getByText('· niveau 6')).toBeDefined();
    expect(readStripNames()).toEqual(['Ordinateur niveau 6', 'Vous']);
    expect(searches.map(({ moves }) => moves)).toEqual([[]]);

    await act(async () => {
      searches[0].resolve('e2e4');
    });

    expect(screen.getByText('À vous de jouer')).toBeDefined();
  });

  it.each([
    ['a direct visit', undefined],
    ['settings that are not ones', { level: 12, playerColor: 'green' }],
    ['a level without a color', { level: 4 }],
  ])('goes to the settings, without a game, on %s', (_case, state) => {
    const { startEngine } = renderGame(state);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Réglages /ordinateur');
    expect(startEngine).not.toHaveBeenCalled();
  });

  it('offers « Annuler le coup », disabled before the first move, and no « Déclarer nulle »', () => {
    renderGame(SETTINGS);

    expect(screen.getByRole('button', { name: 'Nouvelle partie' })).toBeDefined();
    expect(screen.getByRole('button', { name: 'Annuler le coup' }).disabled).toBe(true);
    expect(screen.queryByRole('button', { name: 'Déclarer nulle' })).toBeNull();
  });

  it('names the document after the screen', () => {
    renderGame(SETTINGS);

    expect(document.title).toBe("Partie contre l'ordinateur · Jeu d'échecs");
  });

  it('stops the engine when the player leaves', () => {
    const { engine, unmount } = renderGame(SETTINGS);

    unmount();

    expect(engine.terminate).toHaveBeenCalledOnce();
  });

  it('says that the computer does not answer when its worker cannot start', async () => {
    render(
      <MemoryRouter initialEntries={[{ pathname: '/', state: SETTINGS }]}>
        <ComputerGame />
      </MemoryRouter>,
      { wrapper: createAccountWrapper(null) }
    );

    expect(await screen.findByText('L’ordinateur ne répond pas')).toBeDefined();
  });
});
