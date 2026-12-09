import { SIGNED_IN_STORAGE_KEY } from './constants.js';
import { readSignedIn, storeSignedIn } from './storage.js';

/** The event of a window whose `localStorage` another tab of the site changed. */
const STORAGE_EVENT = 'storage';

/**
 * @typedef {object} SignedInStore
 * @property {() => boolean} getState Whether this browser is signed in, read from the storage on
 *   the first call.
 * @property {(listener: () => void) => () => void} subscribe Calls a listener after each change,
 *   from this tab or another one, until the function it returns is called.
 * @property {(isSignedIn: boolean) => void} set Remembers whether this browser is signed in. The
 *   page keeps the change even when the storage refuses it, until it is reloaded.
 */

/**
 * Creates the store that remembers whether this browser signed in: the app asks the API for the
 * account only then, and follows the sign-in and the sign-out of the other tabs.
 *
 * @returns {SignedInStore} The store.
 */
export function createSignedInStore() {
  /** @type {boolean | null} */
  let state = null;
  const listeners = new Set();

  const getState = () => {
    state ??= readSignedIn();
    return state;
  };

  const notify = () => {
    for (const listener of listeners) listener();
  };

  /** @param {StorageEvent} event */
  const followOtherTab = (event) => {
    const isClear = event.key === null;
    if (!isClear && event.key !== SIGNED_IN_STORAGE_KEY) return;
    state = readSignedIn();
    notify();
  };

  const subscribe = (listener) => {
    if (listeners.size === 0) window.addEventListener(STORAGE_EVENT, followOtherTab);
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
      if (listeners.size === 0) window.removeEventListener(STORAGE_EVENT, followOtherTab);
    };
  };

  const set = (isSignedIn) => {
    const nextState = isSignedIn === true;
    const previousState = getState();
    storeSignedIn(nextState);
    if (nextState === previousState) return;
    state = nextState;
    notify();
  };

  return { getState, subscribe, set };
}

/** The store of the session of this browser, which every screen shares. */
export const signedInStore = createSignedInStore();
