import { describe, expect, it } from 'vitest';
import { NETWORK_ONLY_NAVIGATIONS } from './constants.js';

/**
 * Tells whether the service worker leaves a navigation to the network, as Workbox tests its
 * `navigateFallbackDenylist`: against the path and the query of the address.
 *
 * @param {string} pathAndQuery The path of the address, with its query.
 * @returns {boolean} Whether a pattern matches it.
 */
function isLeftToNetwork(pathAndQuery) {
  return NETWORK_ONLY_NAVIGATIONS.some((pattern) => pattern.test(pathAndQuery));
}

describe('NETWORK_ONLY_NAVIGATIONS', () => {
  it.each([
    '/api/auth/verify-email?token=abc&callbackURL=%2F%3Fadresse%3Dconfirmee',
    '/api/auth/reset-password/abc?callbackURL=%2Fconnexion',
    '/api/me',
    '/api/',
  ])('leaves the navigation to %s to the Worker', (pathAndQuery) => {
    expect(isLeftToNetwork(pathAndQuery)).toBe(true);
  });

  it.each([
    '/',
    '/?adresse=confirmee',
    '/connexion?token=abc',
    '/api',
    '/apiculture',
    '/partie/api/',
    '/?next=/api/me',
    '',
  ])('answers the navigation to %j with the page of the app', (pathAndQuery) => {
    expect(isLeftToNetwork(pathAndQuery)).toBe(false);
  });

  it('cannot be changed', () => {
    expect(Object.isFrozen(NETWORK_ONLY_NAVIGATIONS)).toBe(true);
  });
});
