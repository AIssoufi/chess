import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { Home } from './Home.jsx';

/**
 * The texts of the actions that need an account or the server, which the mockup shows and which
 * come back with phases 3 and 4, and the mention of the former disabled buttons.
 */
const LATER_ACTION_TEXTS = Object.freeze([
  'Créer un compte',
  'Ouvrir le salon',
  'Trouver un adversaire',
  'bientôt',
]);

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
  it('heads the main landmark with the title of a site without online play', () => {
    renderHome();

    const heading = screen.getByRole('heading', { level: 1 });

    expect(heading.textContent).toBe('Jouez aux échecs. Ici ou contre la machine.');
    expect(screen.getByRole('main').contains(heading)).toBe(true);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  it('shows only the sections that work without a server, until phases 3 and 4', () => {
    renderHome();

    expect(
      screen.getAllByRole('heading', { level: 2 }).map(({ textContent }) => textContent)
    ).toEqual(['Choisissez votre façon de jouer']);
    expect(screen.queryByRole('heading', { name: 'Partie rapide en ligne' })).toBeNull();
    expect(screen.queryByRole('heading', { name: 'Suivez votre progression' })).toBeNull();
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

  it('links only to the screens of phase 2 from its main landmark', () => {
    renderHome();

    expect(
      within(screen.getByRole('main'))
        .getAllByRole('link')
        .map((link) => link.getAttribute('href'))
    ).toEqual(['/partie/locale', '/partie/locale', '/ordinateur']);
  });

  it('ends with its footer, after the main landmark, with the links to the policy and the code', () => {
    renderHome();

    const footer = screen.getByRole('contentinfo');

    expect(screen.getByRole('main').nextElementSibling).toBe(footer);
    expect(
      within(footer)
        .getAllByRole('link')
        .map((link) => link.getAttribute('href'))
    ).toEqual(['/confidentialite', 'https://github.com/AIssoufi/chess']);
  });

  it('shows no disabled button for the actions that need an account or the server', () => {
    renderHome();

    expect(screen.queryByRole('button')).toBeNull();
  });

  it.each(LATER_ACTION_TEXTS)('leaves out "%s" until its screen exists', (text) => {
    renderHome();

    expect(screen.queryByText(text, { exact: false })).toBeNull();
  });

  it("gives the document the title of the site alone, which keeps « Jeu d'échecs »", () => {
    document.title = 'Partie locale';

    renderHome();

    expect(document.title).toBe("Jeu d'échecs");
  });
});
