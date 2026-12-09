import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createAccountWrapper,
  markSignedIn,
  resetAccountState,
  stubAccountApi,
} from '../../../../account/test-utils.js';
import { AccountEntry } from './AccountEntry.jsx';

/** The window of a desktop and of a phone, as the tests of the game screens give them. */
const DESKTOP_VIEWPORT = Object.freeze({ width: 1024, height: 768 });
const PHONE_VIEWPORT = Object.freeze({ width: 390, height: 844 });

/**
 * Renders the entry at an address.
 *
 * @param {string} [route] The address of the screen.
 */
function renderEntry(route = '/') {
  return render(<AccountEntry />, { wrapper: createAccountWrapper([route]) });
}

afterEach(() => {
  resetAccountState();
  window.happyDOM.setViewport(DESKTOP_VIEWPORT);
  vi.unstubAllGlobals();
});

describe('AccountEntry', () => {
  it('offers « Se connecter » to a visitor, which leads to the sign-in screen', () => {
    renderEntry();

    const link = screen.getByRole('link', { name: 'Se connecter' });
    expect(link.getAttribute('href')).toBe('/connexion');
    expect(link.className).toBe('account-entry__sign-in');
    expect(link.hasAttribute('aria-current')).toBe(false);
  });

  it('says « Connexion » on a phone', () => {
    window.happyDOM.setViewport(PHONE_VIEWPORT);

    renderEntry();

    expect(screen.getByRole('link', { name: 'Connexion' })).not.toBeNull();
  });

  it('marks its link as the current page on the sign-in screen', () => {
    renderEntry('/connexion');

    expect(screen.getByRole('link', { name: 'Se connecter' }).getAttribute('aria-current')).toBe(
      'page'
    );
  });

  it('shows nothing while the API says who is signed in, then the account menu', async () => {
    stubAccountApi({ '/api/me': { body: { pseudo: 'Issoufi', email: 'adam@exemple.fr' } } });
    markSignedIn();

    const { container } = renderEntry();

    expect(container.firstChild).toBeNull();
    expect(await screen.findByRole('button', { name: 'Issoufi, menu du compte' })).not.toBeNull();
  });
});
