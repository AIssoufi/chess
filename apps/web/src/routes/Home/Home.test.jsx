import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { Route, Routes, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ACCOUNT_API_PATHS, SIGNED_IN_STORAGE_KEY } from '../../account/constants.js';
import {
  AccountTestProviders,
  markSignedIn,
  resetAccountState,
  stubAccountApi,
} from '../../account/test-utils.js';
import { Home } from './Home.jsx';

/**
 * The texts of the actions that need the server of online play, which the mockup shows and which
 * come back with phase 4, and the mention of the former disabled buttons.
 */
const LATER_ACTION_TEXTS = Object.freeze(['Ouvrir le salon', 'Trouver un adversaire', 'bientôt']);

/** The account of a player whose address is confirmed. */
const CONFIRMED_ACCOUNT = Object.freeze({
  id: 'user-1',
  email: 'adam@exemple.fr',
  emailVerified: true,
  pseudo: 'Issoufi',
  createdAt: '2026-12-09T10:00:00.000Z',
});

/** The account of a player whose address waits for its confirmation. */
const UNCONFIRMED_ACCOUNT = Object.freeze({ ...CONFIRMED_ACCOUNT, emailVerified: false });

/** The address and the parameters of the sign-in screen, as the probe of its route shows them. */
function SignInProbe() {
  const { pathname, search } = useLocation();
  return <h1>{`${pathname}${search}`}</h1>;
}

/** Shows the parameters of the address of the home, which the confirmation link leaves. */
function SearchProbe() {
  const { search } = useLocation();
  return <p data-testid="search">{search}</p>;
}

/**
 * Renders the home on its route, with a screen on each path that its actions lead to.
 *
 * @param {string} [route] The address the home opens at.
 */
function renderHome(route = '/') {
  return render(
    <AccountTestProviders initialEntries={[route]}>
      <Routes>
        <Route
          path="/"
          element={
            <>
              <Home />
              <SearchProbe />
            </>
          }
        />
        <Route path="/partie/locale" element={<h1>Partie locale</h1>} />
        <Route path="/ordinateur" element={<h1>Réglages contre l&apos;ordinateur</h1>} />
        <Route path="/connexion" element={<SignInProbe />} />
      </Routes>
    </AccountTestProviders>
  );
}

beforeEach(() => {
  stubAccountApi({ [ACCOUNT_API_PATHS.me]: { status: 401, body: { code: 'UNAUTHORIZED' } } });
});

afterEach(() => {
  resetAccountState();
  vi.unstubAllGlobals();
});

describe('Home', () => {
  it('heads the main landmark with the title of a site without online play', () => {
    renderHome();

    const heading = screen.getByRole('heading', { level: 1 });

    expect(heading.textContent).toBe('Jouez aux échecs. Ici ou contre la machine.');
    expect(screen.getByRole('main').contains(heading)).toBe(true);
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1);
  });

  describe('for a visitor', () => {
    it('shows the ways to play, then the progress that an account keeps', () => {
      renderHome();

      expect(
        screen.getAllByRole('heading', { level: 2 }).map(({ textContent }) => textContent)
      ).toEqual(['Choisissez votre façon de jouer', 'Suivez votre progression']);
      expect(screen.queryByRole('heading', { name: 'Partie rapide en ligne' })).toBeNull();
    });

    it.each([
      ['Jouer maintenant', 'Partie locale'],
      ['Lancer une partie locale', 'Partie locale'],
      ['Défier l’ordinateur', "Réglages contre l'ordinateur"],
      ['Créer un compte', '/connexion?onglet=inscription'],
      ['Créer un compte gratuit', '/connexion?onglet=inscription'],
    ])('leads "%s" to its screen', (name, title) => {
      renderHome();

      fireEvent.click(screen.getByRole('link', { name }));

      expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(title);
    });

    it('links to the games and to the sign-up only from its main landmark', () => {
      renderHome();

      expect(
        within(screen.getByRole('main'))
          .getAllByRole('link')
          .map((link) => link.getAttribute('href'))
      ).toEqual([
        '/partie/locale',
        '/connexion?onglet=inscription',
        '/partie/locale',
        '/ordinateur',
        '/connexion?onglet=inscription',
      ]);
    });

    it('shows no button, and asks the API nothing', () => {
      renderHome();

      expect(screen.queryByRole('button')).toBeNull();
      expect(fetch).not.toHaveBeenCalled();
    });
  });

  describe('for a player signed in', () => {
    it('leaves out « Créer un compte » and the progress once the API names the player', async () => {
      stubAccountApi({ [ACCOUNT_API_PATHS.me]: { body: CONFIRMED_ACCOUNT } });
      markSignedIn();

      renderHome();

      expect(screen.queryByRole('link', { name: 'Créer un compte' })).toBeNull();
      await act(async () => {});
      expect(screen.queryByRole('link', { name: /Créer un compte/ })).toBeNull();
      expect(screen.queryByRole('heading', { name: 'Suivez votre progression' })).toBeNull();
      expect(screen.queryByRole('heading', { name: 'Confirmez votre adresse e-mail' })).toBeNull();
    });

    it('asks for the confirmation of an address that waits for it, above the hero', async () => {
      stubAccountApi({ [ACCOUNT_API_PATHS.me]: { body: UNCONFIRMED_ACCOUNT } });
      markSignedIn();

      renderHome();

      const banner = await screen.findByRole('region', { name: 'Confirmez votre adresse e-mail' });
      expect(banner.textContent).toContain('Un lien vous attend à adam@exemple.fr.');
      expect(screen.getByRole('main').firstElementChild).toBe(banner);
    });

    it('shows the offers of a visitor again when the API says the session has ended', async () => {
      markSignedIn();

      renderHome();

      expect(await screen.findByRole('link', { name: 'Créer un compte' })).not.toBeNull();
      expect(localStorage.getItem(SIGNED_IN_STORAGE_KEY)).toBeNull();
    });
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

  describe('opened by the link of a confirmation e-mail', () => {
    it('welcomes the player, starts the session and cleans the address', async () => {
      stubAccountApi({ [ACCOUNT_API_PATHS.me]: { body: CONFIRMED_ACCOUNT } });

      renderHome('/?adresse=confirmee&depuis=courriel');

      expect(screen.getByRole('status').textContent).toBe('Adresse confirmée, bienvenue\u00a0!');
      expect(localStorage.getItem(SIGNED_IN_STORAGE_KEY)).toBe('true');
      expect(screen.getByTestId('search').textContent).toBe('?depuis=courriel');
      await act(async () => {});
      expect(screen.queryByRole('link', { name: 'Créer un compte' })).toBeNull();
    });

    it('says that an expired link failed, without a session', () => {
      renderHome('/?adresse=confirmee&error=TOKEN_EXPIRED');

      expect(screen.getByRole('alert').textContent).toBe(
        'Ce lien a expiré ou a déjà servi. Demandez-en un nouveau.'
      );
      expect(localStorage.getItem(SIGNED_IN_STORAGE_KEY)).toBeNull();
      expect(screen.getByTestId('search').textContent).toBe('');
    });

    it.each(['/?adresse=autre', '/?error=TOKEN_EXPIRED', '/?adresse='])(
      'ignores the address %s, which no confirmation link leaves',
      (route) => {
        renderHome(route);

        expect(screen.queryByRole('alert')).toBeNull();
        expect(screen.getByRole('status').textContent).toBe('');
        expect(localStorage.getItem(SIGNED_IN_STORAGE_KEY)).toBeNull();
      }
    );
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
