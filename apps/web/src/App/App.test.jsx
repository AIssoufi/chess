import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { HERO_TITLE } from '../routes/Home/HomeHero/constants.js';
import { App } from './App.jsx';

/**
 * Renders the app at a path, as if the player had opened that address.
 *
 * @param {string} route The path the router starts on.
 */
function renderAt(route) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <App />
    </MemoryRouter>
  );
}

/** A path of each screen: every route of phase 2, and an unknown path for the not-found screen. */
const EVERY_SCREEN_ROUTE = Object.freeze([
  '/',
  '/ordinateur',
  '/partie/locale',
  '/partie/ordinateur',
  '/salon',
]);

/** The text of the only heading of the screen. */
function getScreenTitle() {
  return screen.getByRole('heading', { level: 1 }).textContent;
}

describe('App', () => {
  it.each([
    ['/', HERO_TITLE],
    ['/ordinateur', "Réglages contre l'ordinateur"],
    ['/partie/locale', 'Partie locale'],
    ['/partie/ordinateur', "Partie contre l'ordinateur"],
  ])('renders the screen of %s', (route, title) => {
    renderAt(route);

    expect(getScreenTitle()).toBe(title);
  });

  it('ignores a trailing slash', () => {
    renderAt('/partie/locale/');

    expect(getScreenTitle()).toBe('Partie locale');
  });

  it.each([
    ['an unknown path', '/salon'],
    ['the parent of the game routes', '/partie'],
    ['a path below a screen', '/partie/locale/1'],
    ['a misspelt path', '/ordinateurs'],
    ['an empty segment', '//ordinateur'],
  ])('renders the not-found screen for %s', (_case, route) => {
    renderAt(route);

    expect(getScreenTitle()).toBe('Page introuvable');
  });

  it('goes back to the home screen from the not-found screen', () => {
    renderAt('/salon');

    fireEvent.click(screen.getByRole('link', { name: "Retour à l'accueil" }));

    expect(getScreenTitle()).toBe(HERO_TITLE);
  });

  it.each(EVERY_SCREEN_ROUTE)('renders %s inside the shell, under the header', (route) => {
    const { container } = renderAt(route);

    expect(container.childElementCount).toBe(2);
    expect(container.firstElementChild).toBe(screen.getByRole('banner'));
    expect(container.lastElementChild).toBe(screen.getByRole('main'));
  });

  it.each(EVERY_SCREEN_ROUTE)('goes back to the home screen from the logo of %s', (route) => {
    renderAt(route);

    fireEvent.click(screen.getByRole('link', { name: 'Échecs, accueil' }));

    expect(getScreenTitle()).toBe(HERO_TITLE);
    expect(screen.getAllByRole('banner')).toHaveLength(1);
  });

  it.each([
    ['/', "Jeu d'échecs"],
    ['/ordinateur', "Réglages contre l'ordinateur · Jeu d'échecs"],
    ['/partie/locale', "Partie locale · Jeu d'échecs"],
    ['/partie/ordinateur', "Partie contre l'ordinateur · Jeu d'échecs"],
    ['/salon', "Page introuvable · Jeu d'échecs"],
  ])('gives the document of %s its title', (route, title) => {
    renderAt(route);

    expect(document.title).toBe(title);
  });

  it('gives the document the title of the next screen after a move', () => {
    renderAt('/salon');

    fireEvent.click(screen.getByRole('link', { name: 'Échecs, accueil' }));

    expect(document.title).toBe("Jeu d'échecs");
  });
});
