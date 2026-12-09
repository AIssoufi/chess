import { renderHook } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router';
import { describe, expect, it } from 'vitest';
import { useResetLink } from './useResetLink.js';

/** The link and the address after it, as the screen would read them. */
function useLinkAndSearch() {
  return { link: useResetLink(), search: useLocation().search };
}

/**
 * Renders the hook at an address.
 *
 * @param {string} route The address of the screen.
 */
function renderAt(route) {
  return renderHook(useLinkAndSearch, {
    wrapper: ({ children }) => <MemoryRouter initialEntries={[route]}>{children}</MemoryRouter>,
  });
}

describe('useResetLink', () => {
  it('keeps the token of the link, and takes it out of the address', () => {
    const { result } = renderAt('/connexion?token=abc&onglet=inscription');

    expect(result.current.link).toEqual({ token: 'abc', hasFailed: false });
    expect(result.current.search).toBe('?onglet=inscription');
  });

  it('keeps a failed link, and takes its error out of the address', () => {
    const { result } = renderAt('/connexion?error=INVALID_TOKEN');

    expect(result.current.link).toEqual({ token: null, hasFailed: true });
    expect(result.current.search).toBe('');
  });

  it('leaves an address without a link as it is', () => {
    const { result } = renderAt('/connexion?onglet=inscription');

    expect(result.current.link).toEqual({ token: null, hasFailed: false });
    expect(result.current.search).toBe('?onglet=inscription');
  });
});
