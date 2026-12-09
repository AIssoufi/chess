import { afterEach, describe, expect, it, vi } from 'vitest';
import { SIGNED_IN_STORAGE_KEY } from './constants.js';
import { createSignedInStore } from './store.js';

/**
 * Sends the event that another tab sends when it changes the storage.
 *
 * @param {string | null} key The key it changed, `null` when it cleared the storage.
 */
function dispatchStorageEvent(key) {
  window.dispatchEvent(new StorageEvent('storage', { key }));
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  localStorage.clear();
});

describe('createSignedInStore', () => {
  it('starts from the hint of the storage', () => {
    localStorage.setItem(SIGNED_IN_STORAGE_KEY, 'true');

    expect(createSignedInStore().getState()).toBe(true);
    localStorage.clear();
    expect(createSignedInStore().getState()).toBe(false);
  });

  it('keeps a sign-in in the storage and tells its listeners once', () => {
    const store = createSignedInStore();
    const listener = vi.fn();
    store.subscribe(listener);

    store.set(true);
    store.set(true);

    expect(store.getState()).toBe(true);
    expect(localStorage.getItem(SIGNED_IN_STORAGE_KEY)).toBe('true');
    expect(listener).toHaveBeenCalledTimes(1);
  });

  it('forgets the session at the sign-out, and takes any value other than true for one', () => {
    localStorage.setItem(SIGNED_IN_STORAGE_KEY, 'true');
    const store = createSignedInStore();

    store.set('true');

    expect(store.getState()).toBe(false);
    expect(localStorage.getItem(SIGNED_IN_STORAGE_KEY)).toBeNull();
  });

  it('keeps a session in the page when the storage refuses it', () => {
    vi.stubGlobal('localStorage', {
      getItem: () => null,
      setItem: () => {
        throw new DOMException('Full.', 'QuotaExceededError');
      },
      removeItem: () => {},
    });
    const store = createSignedInStore();

    store.set(true);

    expect(store.getState()).toBe(true);
  });

  it('follows a sign-in, a sign-out or a clear of the storage in another tab', () => {
    const store = createSignedInStore();
    const listener = vi.fn();
    store.subscribe(listener);

    localStorage.setItem(SIGNED_IN_STORAGE_KEY, 'true');
    dispatchStorageEvent(SIGNED_IN_STORAGE_KEY);
    expect(store.getState()).toBe(true);

    localStorage.clear();
    dispatchStorageEvent(null);
    expect(store.getState()).toBe(false);
    expect(listener).toHaveBeenCalledTimes(2);
  });

  it('ignores the change of another key of the storage', () => {
    const store = createSignedInStore();
    expect(store.getState()).toBe(false);
    const listener = vi.fn();
    store.subscribe(listener);
    localStorage.setItem(SIGNED_IN_STORAGE_KEY, 'true');

    dispatchStorageEvent('ec-settings');

    expect(listener).not.toHaveBeenCalled();
    expect(store.getState()).toBe(false);
  });

  it('listens to the other tabs while it has a listener only', () => {
    const addListener = vi.spyOn(window, 'addEventListener');
    const removeListener = vi.spyOn(window, 'removeEventListener');
    const store = createSignedInStore();

    const unsubscribeFirst = store.subscribe(() => {});
    const unsubscribeSecond = store.subscribe(() => {});
    unsubscribeFirst();
    expect(removeListener).not.toHaveBeenCalledWith('storage', expect.any(Function));
    unsubscribeSecond();

    expect(addListener.mock.calls.filter(([type]) => type === 'storage')).toHaveLength(1);
    expect(removeListener.mock.calls.filter(([type]) => type === 'storage')).toHaveLength(1);
  });
});
