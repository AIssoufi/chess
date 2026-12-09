import { SIGN_IN_TABS, SIGN_IN_TAB_PARAM as TAB_PARAM } from '../../constants.js';

/**
 * Reads the tab that the address of the sign-in screen names.
 *
 * @param {URLSearchParams | null | undefined} searchParams The parameters of the address.
 * @returns {'connexion' | 'inscription'} The sign-up for `onglet=inscription`, the sign-in for any
 *   other value and without one.
 * @example
 * readTab(new URLSearchParams('onglet=inscription')); // 'inscription'
 */
export function readTab(searchParams) {
  const isSignUp = searchParams?.get(TAB_PARAM) === SIGN_IN_TABS.signUp;
  return isSignUp ? SIGN_IN_TABS.signUp : SIGN_IN_TABS.signIn;
}

/**
 * Gives the parameters of the address with a tab: the sign-up names itself, the sign-in leaves the
 * parameter out, as the address of the screen without it.
 *
 * @param {object} params
 * @param {URLSearchParams} params.searchParams The parameters of the address.
 * @param {string} params.tab One of `SIGN_IN_TABS`.
 * @returns {URLSearchParams} A copy with the tab, the other parameters kept.
 */
export function withTab({ searchParams, tab }) {
  const params = new URLSearchParams(searchParams);
  if (tab === SIGN_IN_TABS.signUp) params.set(TAB_PARAM, SIGN_IN_TABS.signUp);
  else params.delete(TAB_PARAM);
  return params;
}
