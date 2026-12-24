import { NETWORK_EVENTS, NETWORK_RETURN_EVENT } from './constants.js';

/**
 * @typedef {object} ListenToWindowParams
 * @property {readonly string[]} types The events to listen to.
 * @property {() => void} onEvent What to call at each of them, with no argument.
 */

/**
 * Listens to events of the window of the page.
 *
 * @param {ListenToWindowParams} params
 * @returns {() => void} What stops the calls; it does nothing when the page has no window.
 */
function listenToWindow({ types, onEvent }) {
  const target = globalThis.window;
  const canListen = typeof target?.addEventListener === 'function';
  if (!canListen) return () => {};

  const listener = () => onEvent();
  for (const type of types) target.addEventListener(type, listener);
  return () => {
    for (const type of types) target.removeEventListener(type, listener);
  };
}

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
  return listenToWindow({ types: NETWORK_EVENTS, onEvent: onChange });
}

/**
 * Calls a function each time the device finds its network again, a page opened without network
 * included. The `onlineManager` of TanStack Query does not tell it then: it believes that every
 * page opens with a network.
 *
 * @param {() => void} onReturn What to call, with no argument.
 * @returns {() => void} What stops the calls; it does nothing when the page has no window.
 * @example
 * useEffect(() => subscribeToNetworkReturn(sendAgain), [sendAgain]);
 */
export function subscribeToNetworkReturn(onReturn) {
  return listenToWindow({ types: [NETWORK_RETURN_EVENT], onEvent: onReturn });
}
