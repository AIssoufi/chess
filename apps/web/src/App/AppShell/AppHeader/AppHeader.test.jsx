import { render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ACCOUNT_API_PATHS } from '../../../account/constants.js';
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

afterEach(() => {
  document.documentElement.removeAttribute(THEME_ATTRIBUTE);
  resetAccountState();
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
});
