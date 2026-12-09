import { renderHook } from '@testing-library/react';
import { useLocation } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SIGNED_IN_STORAGE_KEY } from '../../../../account/constants.js';
import {
  createAccountWrapper,
  resetAccountState,
  stubAccountApi,
} from '../../../../account/test-utils.js';
import { useConfirmationLink } from './useConfirmationLink.js';

/** The result of the link and the address after it. */
function useResultAndSearch() {
  return { result: useConfirmationLink(), search: useLocation().search };
}

/**
 * Renders the hook at an address of the home.
 *
 * @param {string} route The address.
 */
function renderAt(route) {
  return renderHook(useResultAndSearch, { wrapper: createAccountWrapper([route]) });
}

afterEach(() => {
  resetAccountState();
  vi.unstubAllGlobals();
});

describe('useConfirmationLink', () => {
  it('starts the session of a confirmed address, and cleans the address', () => {
    stubAccountApi({ '/api/me': { body: { pseudo: 'Issoufi' } } });

    const { result } = renderAt('/?adresse=confirmee');

    expect(result.current).toEqual({ result: 'confirmed', search: '' });
    expect(localStorage.getItem(SIGNED_IN_STORAGE_KEY)).toBe('true');
  });

  it('keeps a failed link without a session, and cleans the address', () => {
    const { result } = renderAt('/?adresse=confirmee&error=INVALID_TOKEN');

    expect(result.current).toEqual({ result: 'failed', search: '' });
    expect(localStorage.getItem(SIGNED_IN_STORAGE_KEY)).toBeNull();
  });

  it('leaves an address without a link as it is', () => {
    const { result } = renderAt('/?error=INVALID_TOKEN');

    expect(result.current).toEqual({ result: 'none', search: '?error=INVALID_TOKEN' });
  });
});
