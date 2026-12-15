import { CONFIRMATION_PARAM, LINK_PARAMS } from '../../../../account/constants.js';
import { CONFIRMATION_RESULTS } from './constants.js';

/**
 * Reads the parameters that the link of a confirmation e-mail leaves on the address of the home:
 * Better Auth leads it to `/?adresse=confirmee`, with `error` when the link has expired or was
 * used.
 *
 * @param {URLSearchParams | null | undefined} searchParams The parameters of the address.
 * @returns {'none' | 'confirmed' | 'failed'} One of `CONFIRMATION_RESULTS`: none for an address
 *   that no confirmation link opened.
 * @example
 * readConfirmationResult(new URLSearchParams('adresse=confirmee')); // 'confirmed'
 */
export function readConfirmationResult(searchParams) {
  const isConfirmationLink =
    searchParams?.get(CONFIRMATION_PARAM.name) === CONFIRMATION_PARAM.value;
  if (!isConfirmationLink) return CONFIRMATION_RESULTS.none;
  return searchParams.has(LINK_PARAMS.error)
    ? CONFIRMATION_RESULTS.failed
    : CONFIRMATION_RESULTS.confirmed;
}

/**
 * Gives the parameters of an address without those of the confirmation link.
 *
 * @param {URLSearchParams} searchParams The parameters of the address.
 * @returns {URLSearchParams} A copy without `adresse` and `error`, the others kept.
 */
export function withoutConfirmationParams(searchParams) {
  const params = new URLSearchParams(searchParams);
  params.delete(CONFIRMATION_PARAM.name);
  params.delete(LINK_PARAMS.error);
  return params;
}
