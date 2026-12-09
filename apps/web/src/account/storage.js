import { SIGNED_IN_STORAGE_KEY, SIGNED_IN_VALUE } from './constants.js';

/**
 * Tells whether this browser signed in, as `localStorage` remembers it.
 *
 * @returns {boolean} `true` once a sign-in, a sign-up or the link of a confirmation e-mail started
 *   a session, until the sign-out; `false` too when the storage is missing or refuses the access.
 */
export function readSignedIn() {
  try {
    return localStorage.getItem(SIGNED_IN_STORAGE_KEY) === SIGNED_IN_VALUE;
  } catch {
    return false;
  }
}

/**
 * Remembers whether this browser is signed in, or forgets it.
 *
 * @param {boolean} isSignedIn Whether a session started.
 * @returns {boolean} Whether the storage holds the change; `false` when it is missing or refuses
 *   the access, as with blocked cookies.
 */
export function storeSignedIn(isSignedIn) {
  try {
    if (isSignedIn === true) localStorage.setItem(SIGNED_IN_STORAGE_KEY, SIGNED_IN_VALUE);
    else localStorage.removeItem(SIGNED_IN_STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
