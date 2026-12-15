import { LINK_PARAMS } from '../../../../account/constants.js';

/**
 * @typedef {object} ResetLink
 * @property {string | null} token The token of a valid link, `null` without one.
 * @property {boolean} hasFailed Whether Better Auth refused the link: expired, used or wrong.
 */

/**
 * Reads the parameters that Better Auth adds to the address of the sign-in screen when it opens
 * the link of a reset e-mail.
 *
 * @param {URLSearchParams | null | undefined} searchParams The parameters of the address.
 * @returns {ResetLink} The token, or whether the link failed; neither for an address without them.
 * @example
 * readResetLink(new URLSearchParams('token=abc')); // { token: 'abc', hasFailed: false }
 */
export function readResetLink(searchParams) {
  const token = searchParams?.get(LINK_PARAMS.token) ?? '';
  const hasFailed = searchParams?.has(LINK_PARAMS.error) === true;
  const hasToken = token !== '' && !hasFailed;
  return { token: hasToken ? token : null, hasFailed };
}

/**
 * Gives the parameters of an address without those of the link of an e-mail.
 *
 * @param {URLSearchParams} searchParams The parameters of the address.
 * @returns {URLSearchParams} A copy without `token` and `error`, the others kept, such as the tab.
 */
export function withoutLinkParams(searchParams) {
  const params = new URLSearchParams(searchParams);
  params.delete(LINK_PARAMS.token);
  params.delete(LINK_PARAMS.error);
  return params;
}
