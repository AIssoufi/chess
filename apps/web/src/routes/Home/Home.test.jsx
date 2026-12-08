import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { Home } from './Home.jsx';

/** Renders the home on its route, with a screen on each path that its actions lead to. */
function renderHome() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/partie/locale" element={<h1>Partie locale</h1>} />
        <Route path="/ordinateur" element={<h1>Réglages contre l&apos;ordinateur</h1>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('Home', () => {
  it('heads the main landmark with the title of the mockup', () => {
    renderHome();

    const heading = screen.getByRole('heading', { level: 1 });

    expect(heading.textContent).toBe('Jouez aux échecs. Ici, à distance ou contre la machine.');
    expect(screen.getByRole('main').contains(heading)).toBe(true);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('shows the sections of the mockup in its order', () => {
    renderHome();

    expect(
      screen.getAllByRole('heading', { level: 2 }).map(({ textContent }) => textContent)
    ).toEqual([
      'Choisissez votre façon de jouer',
      'Partie rapide en ligne',
      'Suivez votre progression',
    ]);
  });

  it.each([
    ['Jouer maintenant', 'Partie locale'],
    ['Lancer une partie locale', 'Partie locale'],
    ['Défier l’ordinateur', "Réglages contre l'ordinateur"],
  ])('leads "%s" to its screen', (name, title) => {
    renderHome();

    fireEvent.click(screen.getByRole('link', { name }));

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(title);
  });

  it('links only to the screens of phase 2', () => {
    renderHome();

    expect(screen.getAllByRole('link').map((link) => link.getAttribute('href'))).toEqual([
      '/partie/locale',
      '/partie/locale',
      '/ordinateur',
    ]);
  });

  it('keeps the actions that need an account or the server disabled', () => {
    renderHome();

    const disabledNames = screen
      .getAllByRole('button')
      .filter((button) => button.disabled)
      .map((button) => button.textContent);
    expect(disabledNames).toEqual([
      'Créer un compte (bientôt)',
      'Ouvrir le salon (bientôt)',
      'Trouver un adversaire (bientôt)',
      'Créer un compte gratuit (bientôt)',
    ]);
  });

  it("gives the document the title of the site alone, which keeps « Jeu d'échecs »", () => {
    document.title = 'Partie locale';

    renderHome();

    expect(document.title).toBe("Jeu d'échecs");
  });
});
