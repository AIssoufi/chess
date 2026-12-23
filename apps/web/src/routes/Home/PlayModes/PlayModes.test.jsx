import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, describe, expect, it } from 'vitest';
import { SAVED_COMPUTER_GAME_KEY } from '../../../game/saved-computer-game/constants.js';
import { saveComputerGame } from '../../../game/saved-computer-game/storage.js';
import { FOOLS_MATE } from '../../../game/test-utils.js';
import { PlayModes } from './PlayModes.jsx';

/** Renders the section on the home route, with a screen on each path of its cards. */
function renderModes() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<PlayModes />} />
        <Route path="/partie/locale" element={<h1>Partie locale</h1>} />
        <Route path="/ordinateur" element={<h1>Réglages contre l&apos;ordinateur</h1>} />
        <Route path="/partie/ordinateur" element={<h1>Partie contre l&apos;ordinateur</h1>} />
      </Routes>
    </MemoryRouter>
  );
}

/** Opens « Défier l'ordinateur », and reads the title of the screen it leads to. */
function openComputerMode() {
  fireEvent.click(screen.getByRole('link', { name: 'Défier l’ordinateur' }));
  return screen.getByRole('heading', { level: 1 }).textContent;
}

describe('PlayModes', () => {
  afterEach(() => {
    localStorage.clear();
  });

  it('opens the game against the computer that is in progress', () => {
    saveComputerGame({ level: 4, playerColor: 'white', moves: ['e2e4'] });
    renderModes();

    expect(openComputerMode()).toBe("Partie contre l'ordinateur");
  });

  it.each([
    ['lost by checkmate', { moves: [...FOOLS_MATE] }],
    ['resigned', { moves: ['e2e4'], isResigned: true }],
  ])('opens the settings once the kept game is %s', (_case, game) => {
    saveComputerGame({ level: 4, playerColor: 'white', ...game });
    renderModes();

    expect(openComputerMode()).toBe("Réglages contre l'ordinateur");
  });

  it('opens the settings when the kept game cannot be read', () => {
    localStorage.setItem(SAVED_COMPUTER_GAME_KEY, 'not json');
    renderModes();

    expect(openComputerMode()).toBe("Réglages contre l'ordinateur");
  });

  it('names the section after its heading', () => {
    renderModes();

    expect(screen.getByRole('region', { name: 'Choisissez votre façon de jouer' })).not.toBeNull();
  });

  it('shows the two ways to play that work without a server, in the order of the mockup', () => {
    renderModes();

    expect(
      screen.getAllByRole('heading', { level: 3 }).map(({ textContent }) => textContent)
    ).toEqual(['Même écran', 'Contre l’ordinateur']);
  });

  it('counts those two modes in its lead, which no longer asks for an account', () => {
    const { container } = renderModes();

    expect(container.querySelector('.home-modes__lead.home-wide-only').textContent).toBe(
      "Deux modes, une seule interface. Aucun compte n'est nécessaire."
    );
  });

  it.each([
    ['Lancer une partie locale', 'Partie locale'],
    ['Défier l’ordinateur', "Réglages contre l'ordinateur"],
  ])('opens the screen of its mode with "%s"', (name, title) => {
    renderModes();

    fireEvent.click(screen.getByRole('link', { name }));

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(title);
  });

  it('leaves out the online mode and its lobby until online play comes', () => {
    renderModes();

    expect(screen.queryByRole('heading', { name: 'En ligne' })).toBeNull();
    expect(screen.queryByText(/salon/i)).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });
});
