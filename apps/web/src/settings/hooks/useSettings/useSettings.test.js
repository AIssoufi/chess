import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_SETTINGS } from '../../constants.js';
import { settingsStore, updateSettings } from '../../store.js';
import { stubDeviceMedia } from '../../test-utils.js';
import { useSettings } from './useSettings.js';

beforeEach(() => {
  localStorage.clear();
  stubDeviceMedia({ isLight: true });
  settingsStore.reload();
});

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
  settingsStore.reload();
});

describe('useSettings', () => {
  it('reads the settings and the wishes of the device', () => {
    const { result } = renderHook(() => useSettings());

    expect(result.current).toEqual({
      settings: DEFAULT_SETTINGS,
      device: { theme: 'light', reducesMotion: false },
    });
  });

  it('renders again with the settings changed elsewhere', () => {
    const { result } = renderHook(() => useSettings());

    act(() => {
      updateSettings({ showsCoordinates: false });
    });

    expect(result.current.settings.showsCoordinates).toBe(false);
  });

  it('gives two components the same settings', () => {
    const first = renderHook(() => useSettings());
    const second = renderHook(() => useSettings());

    act(() => {
      updateSettings({ theme: 'dark' });
    });

    expect(first.result.current).toBe(second.result.current);
    expect(first.result.current.settings.theme).toBe('dark');
  });

  it('stops listening once unmounted', () => {
    const { result, unmount } = renderHook(() => useSettings());
    const shown = result.current;

    unmount();
    updateSettings({ autoQueen: true });

    expect(result.current).toBe(shown);
  });
});
