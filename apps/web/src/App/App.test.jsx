import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { markSignedIn, resetAccountState, stubAccountApi } from '../account/test-utils.js';
import { buildGames, buildHistoryRoutes } from '../history/test-utils.js';
import { HERO_TITLE } from '../routes/Home/HomeHero/constants.js';
import { App } from './App.jsx';

/** The game against the computer as its settings open it, with the level and the side chosen. */
const COMPUTER_GAME_ENTRY = Object.freeze({
  pathname: '/partie/ordinateur',
  state: { level: 4, playerColor: 'white' },
});

/** Shows the path of the address after the app, which a redirect changes. */
function PathProbe() {
  return <output data-testid="path">{useLocation().pathname}</output>;
}

/**
 * Renders the app at a path, as if the player had opened that address.
 *
 * @param {string | { pathname: string, state?: unknown }} route The path the router starts on,
 *   or its entry with the state of the history.
 * @param {{ showsPath?: boolean }} [options] Whether to show the path of the address after the
 *   app, for `readPath`.
 */
function renderAt(route, { showsPath = false } = {}) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <App />
      {showsPath && <PathProbe />}
    </MemoryRouter>
  );
}

/** Reads the path of the address, which `renderAt` shows with `showsPath`. */
function readPath() {
  return screen.getByTestId('path').textContent;
}

/**
 * A path of each screen: every route of phase 2, the privacy policy, and an unknown path for the
 * not-found screen.
 */
const EVERY_SCREEN_ROUTE = Object.freeze([
  '/',
  '/ordinateur',
  '/partie/locale',
  '/partie/ordinateur',
  '/parametres',
  '/confidentialite',
  '/salon',
]);

/** The text of the only heading of the screen. */
function getScreenTitle() {
  return screen.getByRole('heading', { level: 1 }).textContent;
}

describe('App', () => {
  afterEach(() => {
    localStorage.clear();
  });

  it.each([
    ['/', HERO_TITLE],
    ['/ordinateur', 'Contre l’ordinateur'],
    ['/partie/locale', 'Partie locale'],
    [COMPUTER_GAME_ENTRY, 'Contre l’ordinateur'],
    ['/parametres', 'Paramètres'],
    ['/confidentialite', 'Politique de confidentialité'],
  ])('renders the screen of %o', (route, title) => {
    renderAt(route, { showsPath: true });

    expect(getScreenTitle()).toBe(title);
    expect(readPath()).toBe(route.pathname ?? route);
  });

  describe('with a player signed in', () => {
    afterEach(() => {
      resetAccountState();
      vi.unstubAllGlobals();
    });

    it('opens the history of the games from the account menu', async () => {
      stubAccountApi({
        '/api/me': { body: { id: 'user-1', pseudo: 'Issoufi' } },
        ...buildHistoryRoutes(buildGames(1)),
      });
      markSignedIn();
      renderAt('/', { showsPath: true });

      fireEvent.click(await screen.findByRole('button', { name: 'Issoufi, menu du compte' }));
      fireEvent.click(screen.getByRole('menuitem', { name: 'Historique des parties' }));

      expect(await screen.findByRole('table')).toBeDefined();
      expect(getScreenTitle()).toBe('Historique des parties');
      expect(document.title).toBe("Historique des parties · Jeu d'échecs");
      expect(readPath()).toBe('/profil/historique');
    });
  });

  it('sends a visitor of the history to the sign-in', () => {
    renderAt('/profil/historique', { showsPath: true });

    expect(readPath()).toBe('/connexion');
  });

  it('opens the settings on a direct visit of the game against the computer', () => {
    renderAt('/partie/ordinateur', { showsPath: true });

    expect(readPath()).toBe('/ordinateur');
    expect(screen.getByRole('button', { name: /^Commencer/ })).toBeDefined();
    expect(document.title).toBe("Réglages contre l'ordinateur · Jeu d'échecs");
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

    expect(getScreenTitle()).toBe('Cette page est introuvable');
  });

  it('renders the « Hors ligne » state for an unknown path offline, and the screens as usual', () => {
    const onLine = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);

    renderAt('/invitation/abc123');
    expect(getScreenTitle()).toBe('Pas de connexion internet');

    fireEvent.click(screen.getByRole('link', { name: /^Jouer à deux sur cet écran/ }));
    expect(getScreenTitle()).toBe('Partie locale');
    onLine.mockRestore();
  });

  it('goes back to the home screen from the not-found screen', () => {
    renderAt('/salon');

    fireEvent.click(screen.getByRole('link', { name: 'Retour à l’accueil' }));

    expect(getScreenTitle()).toBe(HERO_TITLE);
  });

  it('starts a game on one screen from the not-found screen', () => {
    renderAt('/salon');

    fireEvent.click(screen.getByRole('link', { name: 'Nouvelle partie' }));

    expect(getScreenTitle()).toBe('Partie locale');
    expect(document.title).toBe("Partie locale · Jeu d'échecs");
  });

  it('marks no entry of the navigation as current on the not-found screen', () => {
    renderAt('/salon');

    const play = screen.getByRole('link', { name: 'Jouer' });
    expect(play.hasAttribute('aria-current')).toBe(false);
  });

  it.each(EVERY_SCREEN_ROUTE)('renders %s inside the shell, under the header', (route) => {
    const { container } = renderAt(route);
    // Only the home has a footer (deviation #415).
    const isHome = route === '/';
    const footers = isHome ? [screen.getByRole('contentinfo')] : [];

    expect([...container.children]).toEqual([
      screen.getByRole('banner'),
      screen.getByRole('main'),
      ...footers,
    ]);
    expect(screen.queryAllByRole('contentinfo')).toEqual(footers);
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
    [COMPUTER_GAME_ENTRY, "Partie contre l'ordinateur · Jeu d'échecs"],
    ['/parametres', "Paramètres · Jeu d'échecs"],
    ['/confidentialite', "Politique de confidentialité · Jeu d'échecs"],
    ['/salon', "Page introuvable · Jeu d'échecs"],
  ])('gives the document of %o its title', (route, title) => {
    renderAt(route);

    expect(document.title).toBe(title);
  });

  it('opens the privacy policy from the settings, which it does not link back to', () => {
    renderAt('/parametres', { showsPath: true });

    fireEvent.click(screen.getByRole('link', { name: 'Politique de confidentialité' }));

    expect(readPath()).toBe('/confidentialite');
    expect(getScreenTitle()).toBe('Politique de confidentialité');
    expect(screen.getByRole('link', { name: 'Jouer' }).hasAttribute('aria-current')).toBe(false);

    expect(within(screen.getByRole('main')).queryByRole('link', { name: 'Paramètres' })).toBeNull();
  });

  it('gives the document the title of the next screen after a move', () => {
    renderAt('/salon');

    fireEvent.click(screen.getByRole('link', { name: 'Échecs, accueil' }));

    expect(document.title).toBe("Jeu d'échecs");
  });
});
