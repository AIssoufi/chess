import { act, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { describe, expect, it } from 'vitest';
import { createFakeEngine } from '../../engine/test-utils.js';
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
    </MemoryRouter>
  );
  return { ...rendered, ...kit };
}

/** Reads the names of the players, from the top of the board to its bottom. */
function readStripNames() {
  return [...document.querySelectorAll('.player-strip__name')].map((name) => name.textContent);
}

describe('ComputerGame', () => {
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
      </MemoryRouter>
    );

    expect(await screen.findByText('L’ordinateur ne répond pas')).toBeDefined();
  });
});
