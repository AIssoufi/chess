import { useSyncExternalStore } from 'react';
import { readOnlineStatus, subscribeToOnlineStatus } from './utils.js';

/** Reads the network of the device with no argument, as `useSyncExternalStore` calls it. */
function getSnapshot() {
  return readOnlineStatus();
}

/**
 * Tells whether the device has a network, and renders again whenever it loses or finds it, such as
 * on a train going through a tunnel. The app renders in the browser alone, so it needs no snapshot
 * for a server.
 *
 * @returns {boolean} `false` while the browser says the device is offline, `true` otherwise.
 * @example
 * const isOnline = useOnlineStatus();
 */
export function useOnlineStatus() {
  return useSyncExternalStore(subscribeToOnlineStatus, getSnapshot);
}
