/**
 * Loads the page again, which tries the network again: online, the page comes back as it should;
 * offline, the service worker serves it again from its cache.
 *
 * @param {Pick<Location, 'reload'> | null} [location] The address of the page.
 * @returns {boolean} Whether the page is loading again; `false` without a location that reloads.
 */
export function reloadPage(location = globalThis.location) {
  const canReload = typeof location?.reload === 'function';
  if (!canReload) return false;

  location.reload();
  return true;
}
