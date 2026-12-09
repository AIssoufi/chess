import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useOnlineStatus } from './useOnlineStatus.js';

/**
 * Makes the device of the page go offline or online, as a browser does: `navigator.onLine` turns,
 * then the window fires the event of the change.
 *
 * @param {boolean} isOnline Whether the device has a network now.
 */
function setNetwork(isOnline) {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(isOnline);
  window.dispatchEvent(new Event(isOnline ? 'online' : 'offline'));
}

describe('useOnlineStatus', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('reads a device with a network as online', () => {
    const { result } = renderHook(() => useOnlineStatus());

    expect(result.current).toBe(true);
  });

  it('reads a device that starts without a network as offline', () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);

    const { result } = renderHook(() => useOnlineStatus());

    expect(result.current).toBe(false);
  });

  it('renders again when the device loses, then finds, its network', () => {
    const { result } = renderHook(() => useOnlineStatus());

    act(() => setNetwork(false));
    expect(result.current).toBe(false);

    act(() => setNetwork(true));
    expect(result.current).toBe(true);
  });

  it('stops listening once unmounted', () => {
    const removeEventListener = vi.spyOn(window, 'removeEventListener');
    const { unmount } = renderHook(() => useOnlineStatus());

    unmount();

    expect(removeEventListener).toHaveBeenCalledWith('online', expect.any(Function));
    expect(removeEventListener).toHaveBeenCalledWith('offline', expect.any(Function));
  });
});
