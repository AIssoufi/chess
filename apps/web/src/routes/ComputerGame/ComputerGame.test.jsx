import { act, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { createFakeEngine } from '../../engine/test-utils.js';
import { ComputerGame } from './ComputerGame.jsx';

/**
 * Renders the game against the computer on a fake engine, with the state of the history that the
 * settings give it.
 *
 * @param {unknown} [state] The state of the history.
 */
function renderGame(state) {
  const kit = createFakeEngine();
  const rendered = render(
    <MemoryRouter initialEntries={[{ pathname: '/partie/ordinateur', state }]}>
      <ComputerGame startEngine={kit.startEngine} />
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
    const { startEngine, searches } = renderGame({ level: 6, playerColor: 'black' });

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
  ])('plays level 4 with white on %s', (_case, state) => {
    const { startEngine, searches } = renderGame(state);

    expect(startEngine).toHaveBeenCalledWith({ level: 4 });
    expect(readStripNames()).toEqual(['Ordinateur niveau 4', 'Vous']);
    expect(searches).toEqual([]);
  });

  it('names the document after the screen', () => {
    renderGame();

    expect(document.title).toBe("Partie contre l'ordinateur · Jeu d'échecs");
  });

  it('stops the engine when the player leaves', () => {
    const { engine, unmount } = renderGame();

    unmount();

    expect(engine.terminate).toHaveBeenCalledOnce();
  });

  it('says that the computer does not answer when its worker cannot start', async () => {
    render(
      <MemoryRouter initialEntries={[{ pathname: '/', state: { playerColor: 'black' } }]}>
        <ComputerGame />
      </MemoryRouter>
    );

    expect(await screen.findByText('L’ordinateur ne répond pas')).toBeDefined();
  });
});
