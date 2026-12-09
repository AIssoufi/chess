import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { THEME_ATTRIBUTE } from '../../../design-system/theme/constants.js';
import {
  DEVICE_APPEARANCES,
  stubDeviceAppearance,
} from '../../../design-system/theme/test-utils.js';
import { AppHeader } from './AppHeader.jsx';

afterEach(() => {
  document.documentElement.removeAttribute(THEME_ATTRIBUTE);
  vi.unstubAllGlobals();
});

/** The header, as the banner landmark of the page. */
function getHeader() {
  return screen.getByRole('banner');
}

describe('AppHeader', () => {
  it('renders without props, as the banner of the page', () => {
    stubDeviceAppearance(DEVICE_APPEARANCES.dark);

    render(<AppHeader />, { wrapper: MemoryRouter });

    expect(getHeader().className).toBe('app-header');
  });

  it('shows the logo, the navigation, the theme control, then the settings and the code', () => {
    stubDeviceAppearance(DEVICE_APPEARANCES.dark);

    render(<AppHeader />, { wrapper: MemoryRouter });

    const header = getHeader();
    const [logo, navigation, actions] = header.children;
    expect(header.childElementCount).toBe(3);
    expect(logo.getAttribute('aria-label')).toBe('Échecs, accueil');
    expect(navigation.getAttribute('aria-label')).toBe('Navigation principale');
    expect(actions.className).toBe('app-header__actions');
    expect([...actions.children].map((action) => action.getAttribute('aria-label'))).toEqual([
      'Passer au thème clair',
      'Paramètres',
      'Code source sur GitHub (nouvel onglet)',
    ]);
  });

  it('leads home from its logo', () => {
    stubDeviceAppearance(DEVICE_APPEARANCES.dark);

    render(
      <MemoryRouter initialEntries={['/partie/ordinateur']}>
        <AppHeader />
      </MemoryRouter>
    );

    expect(
      within(getHeader()).getByRole('link', { name: 'Échecs, accueil' }).getAttribute('href')
    ).toBe('/');
  });

  it('offers no sign-in, which needs the accounts of phase 3', () => {
    stubDeviceAppearance(DEVICE_APPEARANCES.dark);

    render(<AppHeader />, { wrapper: MemoryRouter });

    expect(within(getHeader()).queryByText(/connect|connexion/i)).toBeNull();
  });
});
