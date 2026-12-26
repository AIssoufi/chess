import { act, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { useState } from 'react';
import { Route, Routes, useLocation, useNavigate } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ACCOUNT_RETRY_DELAYS_MS } from '../../account/constants.js';
import { useAccountSession } from '../../account/hooks/useAccountSession/useAccountSession.js';
import {
  AccountTestProviders,
  markSignedIn,
  resetAccountState,
  stubAccountApi,
} from '../../account/test-utils.js';
import { buildGames, buildHistoryRoutes } from '../../history/test-utils.js';
import { History } from './History.jsx';

/** The window of a desktop and of a phone, as the tests of the game screens give them. */
const DESKTOP_VIEWPORT = Object.freeze({ width: 1024, height: 768 });
const PHONE_VIEWPORT = Object.freeze({ width: 390, height: 844 });

const ACCOUNT_ROUTE = Object.freeze({ body: { id: 'user-1', pseudo: 'Issoufi' } });
const SERVER_ERROR = Object.freeze({ status: 503, body: { code: 'ACCOUNTS_UNAVAILABLE' } });

/** What the timers of TanStack Query add to the waits of the app, in milliseconds. */
const MARGIN_MS = 100;

/** Shows where the visitor was sent, and with which state. */
function LocationProbe() {
  const { pathname, state } = useLocation();
  return <p data-testid="location">{JSON.stringify({ pathname, state })}</p>;
}

/** Signs out as the account menu does: it ends the session, then leads home. */
function SignOutButton() {
  const { endSession } = useAccountSession();
  const navigate = useNavigate();
  const [visited, setVisited] = useState([]);
  const { pathname } = useLocation();
  if (visited.at(-1) !== pathname) setVisited([...visited, pathname]);
  const signOut = () => {
    endSession();
    navigate('/');
  };
  return (
    <button type="button" data-visited={visited.join(' ')} onClick={signOut}>
      Se déconnecter
    </button>
  );
}

/** Renders the history at its address, with the home and the sign-in beside it. */
function renderHistory() {
  return render(
    <AccountTestProviders initialEntries={['/profil/historique']}>
      <Routes>
        <Route path="/" element={<h1>Accueil</h1>} />
        <Route path="/connexion" element={<h1>Connexion</h1>} />
        <Route path="/profil/historique" element={<History />} />
      </Routes>
      <LocationProbe />
      <SignOutButton />
    </AccountTestProviders>
  );
}

/** Signs a player in whose account holds some games. */
function stubGames(count) {
  const routes = { '/api/me': ACCOUNT_ROUTE, ...buildHistoryRoutes(buildGames(count)) };
  markSignedIn();
  return { routes, fetchStub: stubAccountApi(routes) };
}

/** Reads where the app is. */
function readLocation() {
  return JSON.parse(screen.getByTestId('location').textContent);
}

afterEach(() => {
  window.happyDOM.setViewport(DESKTOP_VIEWPORT);
  resetAccountState();
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('History', () => {
  it('shows the games of the account in a table on a computer, under their number', async () => {
    stubGames(11);

    renderHistory();

    const table = await screen.findByRole('table', { name: 'Historique des parties' });
    expect(table.querySelectorAll('tbody tr')).toHaveLength(10);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Historique des parties');
    expect(screen.getByText('11 parties')).toBeDefined();
    expect(document.title).toBe("Historique des parties · Jeu d'échecs");

    fireEvent.click(screen.getByRole('button', { name: 'Suivant' }));
    await screen.findByText('Page 2 sur 2');
    expect(table.querySelectorAll('tbody tr')).toHaveLength(1);
  });

  it('shows them in a list on a phone, whose header names the page', async () => {
    window.happyDOM.setViewport(PHONE_VIEWPORT);
    stubGames(11);

    renderHistory();

    const list = await screen.findByRole('list', { name: 'Historique des parties' });
    expect(list.children).toHaveLength(10);
    expect(screen.queryByRole('table')).toBeNull();
    expect(screen.getByRole('heading', { level: 1 }).className).toContain('visually-hidden');

    fireEvent.click(screen.getByRole('button', { name: 'Afficher 10 parties de plus' }));
    await screen.findByText('11 sur 11');
    expect(list.children).toHaveLength(11);
  });

  it('invites the player of an empty account to play, without a number', async () => {
    stubGames(0);

    renderHistory();

    await screen.findByRole('heading', { name: 'Votre première partie vous attend' });
    expect(screen.queryByText(/^0/)).toBeNull();
    expect(screen.queryByRole('table')).toBeNull();
  });

  it('sends a visitor to the sign-in, which leads back here', () => {
    const fetchStub = stubAccountApi({});

    renderHistory();

    expect(readLocation()).toEqual({
      pathname: '/connexion',
      state: { returnPath: '/profil/historique' },
    });
    expect(fetchStub).not.toHaveBeenCalled();
  });

  it('sends a player whose session ended elsewhere to the sign-in', async () => {
    markSignedIn();
    stubAccountApi({ '/api/me': { status: 401, body: { code: 'UNAUTHORIZED' } } });

    renderHistory();

    await waitFor(() => expect(readLocation().pathname).toBe('/connexion'));
  });

  it('lets a player who signs out go home, without a detour by the sign-in', async () => {
    stubGames(1);
    renderHistory();
    await screen.findByRole('table');

    const button = screen.getByRole('button', { name: 'Se déconnecter' });
    fireEvent.click(button);

    await waitFor(() => expect(readLocation().pathname).toBe('/'));
    expect(button.dataset.visited).toBe('/profil/historique /');
  });

  it('shows the « Hors ligne » state without a network, and the games once it returns', async () => {
    stubGames(1);
    const onLine = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);

    renderHistory();
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Pas de connexion internet');

    onLine.mockReturnValue(true);
    act(() => void window.dispatchEvent(new Event('online')));
    expect(await screen.findByRole('table')).toBeDefined();
  });

  it('says that the server does not give the games, then reads them again', async () => {
    const { routes } = stubGames(1);
    const games = routes['/api/games'];
    routes['/api/games'] = SERVER_ERROR;
    renderHistory();
    const retry = await screen.findByRole('button', { name: 'Réessayer' });
    expect(screen.getByRole('alert').textContent).toContain('Le serveur ne répond pas');

    routes['/api/games'] = games;
    fireEvent.click(retry);

    expect(await screen.findByRole('table')).toBeDefined();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('says it too when the server does not give the account, then reads it again', async () => {
    vi.useFakeTimers();
    const { routes } = stubGames(1);
    routes['/api/me'] = SERVER_ERROR;
    renderHistory();
    const retriesMs = ACCOUNT_RETRY_DELAYS_MS.reduce((sum, delayMs) => sum + delayMs, 0);
    await act(() => vi.advanceTimersByTimeAsync(retriesMs + MARGIN_MS));
    const retry = screen.getByRole('button', { name: 'Réessayer' });

    routes['/api/me'] = ACCOUNT_ROUTE;
    fireEvent.click(retry);
    await act(() => vi.advanceTimersByTimeAsync(MARGIN_MS));

    expect(screen.getByRole('table')).toBeDefined();
  });

  it.each([
    { device: 'a computer', viewport: DESKTOP_VIEWPORT, shapes: '.game-table' },
    { device: 'a phone', viewport: PHONE_VIEWPORT, shapes: '.game-list' },
  ])(
    'holds the place of the number and of the games on $device while they are on their way',
    async ({ viewport, shapes }) => {
      window.happyDOM.setViewport(viewport);
      const { routes } = stubGames(1);
      routes['/api/games'] = () => new Promise(() => {});

      const { container } = renderHistory();

      expect((await screen.findByRole('status')).textContent).toBe('Chargement de vos parties…');
      expect(screen.getByRole('heading', { level: 1 })).toBeDefined();
      expect(container.querySelectorAll('.history__count .ec-skeleton')).toHaveLength(1);
      expect(container.querySelectorAll(`.history-skeleton ${shapes}`)).toHaveLength(1);
    }
  );

  it.each([
    { answer: 'the games', count: 1, countLines: ['1\u00a0partie'] },
    { answer: 'an empty account', count: 0, countLines: [] },
  ])('takes the whole skeleton away for $answer', async ({ count, countLines }) => {
    stubGames(count);

    const { container } = renderHistory();
    expect(container.querySelectorAll('.history__count')).toHaveLength(1);

    await waitFor(() => expect(container.querySelector('.history-skeleton')).toBeNull());
    const lines = [...container.querySelectorAll('.history__count')];
    expect(lines.map((line) => line.textContent)).toEqual(countLines);
  });
});
