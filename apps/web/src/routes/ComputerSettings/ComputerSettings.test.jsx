import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { hasSavedComputerGame, saveComputerGame } from '../../game/saved-computer-game/storage.js';
import { ComputerSettings } from './ComputerSettings.jsx';

/** Shows the state that the game against the computer receives, in place of the game. */
function GameState() {
  return <output>{JSON.stringify(useLocation().state)}</output>;
}

/** Renders the settings at `/ordinateur`, with the home and the game as their next screens. */
function renderSettings() {
  return render(
    <MemoryRouter initialEntries={['/ordinateur']}>
      <Routes>
        <Route path="/" element={<h1>Accueil</h1>} />
        <Route path="/ordinateur" element={<ComputerSettings />} />
        <Route path="/partie/ordinateur" element={<GameState />} />
      </Routes>
    </MemoryRouter>
  );
}

/** Reads the state that the game received. */
function readGameState() {
  return JSON.parse(screen.getByRole('status').textContent);
}

describe('ComputerSettings', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    localStorage.clear();
  });

  it('forgets the kept game once a new one starts, not before', () => {
    saveComputerGame({ level: 2, playerColor: 'black', moves: ['e2e4'] });
    renderSettings();
    fireEvent.click(screen.getByRole('radio', { name: 'Blancs' }));
    expect(hasSavedComputerGame()).toBe(true);

    fireEvent.click(screen.getByRole('button', { name: /^Commencer/ }));

    expect(hasSavedComputerGame()).toBe(false);
    expect(readGameState()).toEqual({ level: 4, playerColor: 'white' });
  });

  it('heads the screen, and names the document after it', () => {
    renderSettings();

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Contre l’ordinateur');
    expect(document.title).toBe("Réglages contre l'ordinateur · Jeu d'échecs");
  });

  it('leads back to the home', () => {
    renderSettings();

    fireEvent.click(screen.getByRole('link', { name: 'Retour à l’accueil' }));

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Accueil');
  });

  it('starts at level 4 with the color left to chance, as the artboard does', () => {
    renderSettings();

    expect(
      screen.getByRole('radio', { name: 'Niveau 4, Joueur de club' }).getAttribute('aria-checked')
    ).toBe('true');
    expect(screen.getByRole('radio', { name: 'Au hasard' }).getAttribute('aria-checked')).toBe(
      'true'
    );
    expect(screen.getByRole('complementary').textContent).toContain('Ordinateur, niveau 4');
  });

  it('starts the game at the chosen level and color', () => {
    renderSettings();

    fireEvent.click(screen.getByRole('radio', { name: 'Niveau 7, Maître' }));
    fireEvent.click(screen.getByRole('radio', { name: 'Noirs' }));
    expect(screen.getByRole('complementary').textContent).toContain('Ordinateur, niveau 7');
    expect(document.querySelector('.computer-settings__narrow-only').textContent).toBe(
      'Commencer · niveau 7'
    );
    fireEvent.click(screen.getByRole('button', { name: /Commencer la partie/ }));

    expect(readGameState()).toEqual({ level: 7, playerColor: 'black' });
  });

  it.each([
    [0.2, 'white'],
    [0.8, 'black'],
  ])('draws the color left to chance when the game starts (draw %s)', (draw, playerColor) => {
    vi.spyOn(Math, 'random').mockReturnValue(draw);
    renderSettings();

    fireEvent.submit(screen.getByRole('button', { name: /Commencer/ }).closest('form'));

    expect(readGameState()).toEqual({ level: 4, playerColor });
  });
});
