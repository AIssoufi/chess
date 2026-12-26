import { act, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ACCOUNT_API_PATHS, ACCOUNT_RETRY_DELAYS_MS } from '../../../account/constants.js';
import {
  AccountTestProviders,
  createAccountWrapper,
  markSignedIn,
  resetAccountState,
  stubAccountApi,
} from '../../../account/test-utils.js';
import { THEME_ATTRIBUTE } from '../../../design-system/theme/constants.js';
import {
  DEVICE_APPEARANCES,
  stubDeviceAppearance,
} from '../../../design-system/theme/test-utils.js';
import { AppHeader } from './AppHeader.jsx';

/** The window of a desktop and of a phone, as the tests of the game screens give them. */
const DESKTOP_VIEWPORT = Object.freeze({ width: 1024, height: 768 });
const PHONE_VIEWPORT = Object.freeze({ width: 390, height: 844 });

afterEach(() => {
  window.happyDOM.setViewport(DESKTOP_VIEWPORT);
  document.documentElement.removeAttribute(THEME_ATTRIBUTE);
  resetAccountState();
  vi.restoreAllMocks();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

/** The header, as the banner landmark of the page. */
function getHeader() {
  return screen.getByRole('banner');
}

describe('AppHeader', () => {
  it('renders without props, as the banner of the page', () => {
    stubDeviceAppearance(DEVICE_APPEARANCES.dark);

    render(<AppHeader />, { wrapper: createAccountWrapper() });

    expect(getHeader().className).toBe('app-header');
  });

  it('shows the logo, the navigation, the theme control, the settings, the code, then the sign-in', () => {
    stubDeviceAppearance(DEVICE_APPEARANCES.dark);

    render(<AppHeader />, { wrapper: createAccountWrapper() });

    const header = getHeader();
    const [logo, navigation, actions] = header.children;
    expect(header.childElementCount).toBe(3);
    expect(logo.getAttribute('aria-label')).toBe('Échecs, accueil');
    expect(navigation.getAttribute('aria-label')).toBe('Navigation principale');
    expect(actions.className).toBe('app-header__actions');
    expect(
      [...actions.children].map((action) => action.getAttribute('aria-label') ?? action.textContent)
    ).toEqual([
      'Passer au thème clair',
      'Paramètres',
      'Code source sur GitHub (nouvel onglet)',
      'Se connecter',
    ]);
  });

  it('leads home from its logo', () => {
    stubDeviceAppearance(DEVICE_APPEARANCES.dark);

    render(
      <AccountTestProviders initialEntries={['/partie/ordinateur']}>
        <AppHeader />
      </AccountTestProviders>
    );

    expect(
      within(getHeader()).getByRole('link', { name: 'Échecs, accueil' }).getAttribute('href')
    ).toBe('/');
  });

  it('names a sub-page on a phone, after an arrow, beside the code and the account only', async () => {
    window.happyDOM.setViewport(PHONE_VIEWPORT);
    stubAccountApi({ [ACCOUNT_API_PATHS.me]: { body: { pseudo: 'Issoufi' } } });
    markSignedIn();

    render(<AppHeader />, { wrapper: createAccountWrapper(['/profil/historique']) });

    const header = within(getHeader());
    expect(await header.findByRole('button', { name: 'Issoufi, menu du compte' })).toBeDefined();
    expect(header.getByText('Historique')).toBeDefined();
    expect(
      header.getAllByRole('link').map((link) => [link.getAttribute('aria-label'), link.pathname])
    ).toEqual([
      ['Retour', '/'],
      ['Code source sur GitHub (nouvel onglet)', '/AIssoufi/chess'],
    ]);
    expect(header.queryByRole('navigation')).toBeNull();
  });

  it.each([
    ['a sub-page on a computer', DESKTOP_VIEWPORT, '/profil/historique'],
    ['any other screen on a phone', PHONE_VIEWPORT, '/parametres'],
  ])('keeps its logo and its navigation on %s', (_case, viewport, path) => {
    window.happyDOM.setViewport(viewport);

    render(<AppHeader />, { wrapper: createAccountWrapper([path]) });

    const header = within(getHeader());
    expect(header.getByRole('link', { name: 'Échecs, accueil' })).toBeDefined();
    expect(header.getByRole('navigation')).toBeDefined();
    expect(header.queryByRole('link', { name: 'Retour' })).toBeNull();
  });

  it('shows the account menu in place of « Se connecter » once a session starts', async () => {
    stubDeviceAppearance(DEVICE_APPEARANCES.dark);
    stubAccountApi({
      [ACCOUNT_API_PATHS.me]: { body: { email: 'adam@exemple.fr', pseudo: 'Issoufi' } },
    });
    markSignedIn();

    render(<AppHeader />, { wrapper: createAccountWrapper() });

    const header = getHeader();
    expect(
      await within(header).findByRole('button', { name: 'Issoufi, menu du compte' })
    ).not.toBeNull();
    expect(within(header).queryByRole('link', { name: 'Se connecter' })).toBeNull();
  });

  it('leaves the settings to the account menu once a session starts', async () => {
    stubDeviceAppearance(DEVICE_APPEARANCES.dark);
    stubAccountApi({
      [ACCOUNT_API_PATHS.me]: { body: { email: 'adam@exemple.fr', pseudo: 'Issoufi' } },
    });
    markSignedIn();

    render(<AppHeader />, { wrapper: createAccountWrapper() });

    const header = getHeader();
    const menuButton = await within(header).findByRole('button', {
      name: 'Issoufi, menu du compte',
    });
    const actions = header.querySelector('.app-header__actions');
    expect(actions.childElementCount).toBe(3);
    expect(actions.lastElementChild.contains(menuButton)).toBe(true);
    expect(within(header).queryByRole('link', { name: 'Paramètres' })).toBeNull();
    expect(
      within(header).getByRole('link', { name: 'Code source sur GitHub (nouvel onglet)' })
    ).not.toBeNull();
  });

  it('keeps the link to the settings while the API has not named the player', () => {
    stubDeviceAppearance(DEVICE_APPEARANCES.dark);
    stubAccountApi({ [ACCOUNT_API_PATHS.me]: () => new Promise(() => {}) });
    markSignedIn();

    render(<AppHeader />, { wrapper: createAccountWrapper() });

    const header = getHeader();
    expect(within(header).getByRole('link', { name: 'Paramètres' })).not.toBeNull();
    expect(within(header).queryByRole('link', { name: 'Se connecter' })).toBeNull();
  });

  it('keeps the link to the settings when the API does not answer', async () => {
    stubDeviceAppearance(DEVICE_APPEARANCES.dark);
    stubAccountApi({ [ACCOUNT_API_PATHS.me]: () => Promise.reject(new TypeError('offline')) });
    markSignedIn();

    render(<AppHeader />, { wrapper: createAccountWrapper() });

    await vi.waitFor(() => expect(fetch).toHaveBeenCalled());
    const header = getHeader();
    expect(within(header).getByRole('link', { name: 'Paramètres' })).not.toBeNull();
    expect(within(header).queryByRole('button', { name: /menu du compte/ })).toBeNull();
  });

  describe('when the app reads the account later', () => {
    /** Expects what the header shows of a player whose account is not read yet. */
    const expectPendingHeader = () => {
      const header = getHeader();
      const actions = header.querySelector('.app-header__actions');
      expect(actions.childElementCount).toBe(3);
      expect(within(header).getByRole('link', { name: 'Paramètres' })).not.toBeNull();
      expect(within(header).queryByRole('link', { name: 'Se connecter' })).toBeNull();
      expect(within(header).queryByRole('button', { name: /menu du compte/ })).toBeNull();
    };

    /** Expects the menu of the account, which holds the link to the settings from then on. */
    const expectAccountHeader = () => {
      const header = getHeader();
      expect(
        within(header).getByRole('button', { name: 'Issoufi, menu du compte' })
      ).not.toBeNull();
      expect(within(header).queryByRole('link', { name: 'Paramètres' })).toBeNull();
    };

    /**
     * Opens the page of a player signed in, whose account the API gives.
     *
     * @returns {import('vitest').Mock} The stub of `fetch`.
     */
    const openSignedIn = () => {
      vi.useFakeTimers();
      stubDeviceAppearance(DEVICE_APPEARANCES.dark);
      const fetchStub = stubAccountApi({
        [ACCOUNT_API_PATHS.me]: { body: { email: 'adam@exemple.fr', pseudo: 'Issoufi' } },
      });
      markSignedIn();
      return fetchStub;
    };

    it('shows the menu at the next attempt after an error of the server', async () => {
      const fetchStub = openSignedIn();
      fetchStub.mockImplementationOnce(async () => Response.json({}, { status: 500 }));
      render(<AppHeader />, { wrapper: createAccountWrapper() });

      await act(() => vi.advanceTimersByTimeAsync(ACCOUNT_RETRY_DELAYS_MS[0] - 1));
      expectPendingHeader();
      await act(() => vi.advanceTimersByTimeAsync(ACCOUNT_RETRY_DELAYS_MS[0]));

      expectAccountHeader();
      expect(fetchStub).toHaveBeenCalledTimes(2);
    });

    it('shows the menu once the network is back, on a page opened without it', async () => {
      const fetchStub = openSignedIn();
      const onLine = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
      render(<AppHeader />, { wrapper: createAccountWrapper() });
      await act(() => vi.advanceTimersByTimeAsync(60_000));
      expectPendingHeader();
      expect(fetchStub).not.toHaveBeenCalled();

      onLine.mockReturnValue(true);
      act(() => window.dispatchEvent(new Event('online')));
      await act(() => vi.advanceTimersByTimeAsync(0));

      expectAccountHeader();
      expect(fetchStub).toHaveBeenCalledTimes(1);
    });
  });
});
