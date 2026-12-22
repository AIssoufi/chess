import { render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ACCOUNT_API_PATHS } from '../account/constants.js';
import { AccountTestProviders, resetAccountState, stubAccountApi } from '../account/test-utils.js';
import { ROUTE_PATHS, SCREEN_NAMES, SIGN_UP_PATH } from './constants.js';
import { Home } from './Home/Home.jsx';
import { Privacy } from './Privacy/Privacy.jsx';
import { SignIn } from './SignIn/SignIn.jsx';

/**
 * The words of the functions of an account that do not exist yet (#492). The ticket that builds one
 * takes its words out of this pattern, and brings its texts back.
 */
const ACCOUNT_PROMISES =
  /historique|classement|classée|\belo\b|progression|statistique|victoires|\bamis?\b|défis?\b|défiez|commentaire|partage|salon|partie compte/i;

/** The words of the privacy policy on functions that do not exist yet (#492). */
const PRIVACY_PROMISES = /historique|google|github|paramètres/i;

/**
 * Renders a screen for a visitor and reads all its text, that of both layouts included, since the
 * styles alone hide the one that does not fit the window.
 *
 * @param {object} params
 * @param {import('react').ReactNode} params.element The screen.
 * @param {string} params.path Its address.
 * @returns {string} The text of its main landmark.
 */
function readScreen({ element, path }) {
  render(<AccountTestProviders initialEntries={[path]}>{element}</AccountTestProviders>);
  return screen.getByRole('main').textContent;
}

beforeEach(() => {
  stubAccountApi({ [ACCOUNT_API_PATHS.me]: { status: 401, body: { code: 'UNAUTHORIZED' } } });
});

afterEach(() => {
  resetAccountState();
  vi.unstubAllGlobals();
});

describe('the promises of the screens', () => {
  it.each([
    { name: 'the home', path: ROUTE_PATHS.home, element: <Home /> },
    { name: 'the sign-in', path: ROUTE_PATHS.signIn, element: <SignIn /> },
    { name: 'the sign-up', path: SIGN_UP_PATH, element: <SignIn /> },
  ])('promises no history, ranking, friend nor sharing on $name', ({ path, element }) => {
    expect(readScreen({ path, element })).not.toMatch(ACCOUNT_PROMISES);
  });

  it('mentions neither the settings nor a function to come in the privacy policy', () => {
    const text = readScreen({ path: ROUTE_PATHS.privacy, element: <Privacy /> });

    expect(text).not.toMatch(PRIVACY_PROMISES);
    expect(screen.queryByRole('link', { name: SCREEN_NAMES.settings })).toBeNull();
  });

  it.each([
    'Revoyez l’historique',
    'gagner des points Elo',
    'grimper au classement',
    'Ajoutez des amis',
    'partagez-la',
    'Chaque partie compte.',
  ])('recognizes the former promise « %s »', (text) => {
    expect(text).toMatch(ACCOUNT_PROMISES);
  });
});
