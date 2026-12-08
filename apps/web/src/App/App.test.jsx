import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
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

/** The text of the only heading of the screen. */
function getScreenTitle() {
  return screen.getByRole('heading', { level: 1 }).textContent;
}

describe('App', () => {
  it.each([
    ['/', 'Accueil'],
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

    expect(getScreenTitle()).toBe('Accueil');
  });
});
