import { NETWORK_EVENTS } from './constants.js';

/**
 * Tells whether the device has a network, as the browser knows it: `navigator.onLine` turns
 * `false` when the device has no network at all, and stays `true` on a network that reaches no
 * server, which only a failed request reveals.
 *
 * @param {{ onLine?: unknown } | null} [navigator] The navigator of the page.
 * @returns {boolean} `false` only when the browser says the device is offline; `true` when it says
 *   nothing, as without a navigator.
 */
export function readOnlineStatus(navigator = globalThis.navigator) {
  return navigator?.onLine !== false;
}

/**
 * Calls a function each time the device loses or finds its network.
 *
 * @param {() => void} onChange What to call, with no argument.
 * @returns {() => void} What stops the calls; it does nothing when the page has no window.
 */
export function subscribeToOnlineStatus(onChange) {
  const target = globalThis.window;
  const canListen = typeof target?.addEventListener === 'function';
  if (!canListen) return () => {};

  for (const type of NETWORK_EVENTS) target.addEventListener(type, onChange);
  return () => {
    for (const type of NETWORK_EVENTS) target.removeEventListener(type, onChange);
  };
}
