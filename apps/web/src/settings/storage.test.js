import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { THEME_STORAGE_KEY } from '../design-system/theme/constants.js';
import { blockLocalStorage, stubFailingStorage } from '../design-system/theme/test-utils.js';
import { DEFAULT_SETTINGS, SETTINGS_STORAGE_KEY, SETTINGS_VERSION } from './constants.js';
import { readStoredSettings, storeSettings } from './storage.js';

/** Settings where every switch is the other way round from a first visit, and the theme light. */
const FLIPPED_SETTINGS = Object.freeze({
  theme: 'light',
  showsCoordinates: false,
  showsLegalMoves: false,
  autoQueen: true,
  flipsBoardInLocalGame: true,
  reducesMotion: true,
});

let restoreLocalStorage = () => {};

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  restoreLocalStorage();
  restoreLocalStorage = () => {};
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe('readStoredSettings', () => {
  it('gives the settings of a first visit when nothing is kept', () => {
    expect(readStoredSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('reads what storeSettings kept', () => {
    storeSettings(FLIPPED_SETTINGS);

    expect(readStoredSettings()).toEqual(FLIPPED_SETTINGS);
  });

  it('reads the theme kept by the header before the settings existed', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark');

    expect(readStoredSettings()).toEqual({ ...DEFAULT_SETTINGS, theme: 'dark' });
  });

  it('follows the device when the kept theme is not a theme', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'system');
    localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ autoQueen: true }));

    expect(readStoredSettings()).toEqual({ ...DEFAULT_SETTINGS, autoQueen: true });
  });

  it('keeps the valid settings of a kept object of an older shape', () => {
    localStorage.setItem(
      SETTINGS_STORAGE_KEY,
      JSON.stringify({ showsCoordinates: false, sounds: true, autoQueen: 'yes' })
    );

    expect(readStoredSettings()).toEqual({ ...DEFAULT_SETTINGS, showsCoordinates: false });
  });

  it('gives the settings of a first visit for a kept text that is not JSON', () => {
    localStorage.setItem(SETTINGS_STORAGE_KEY, '{"showsCoordinates":');

    expect(readStoredSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('gives the settings of a first visit when the browser blocks the storage', () => {
    restoreLocalStorage = blockLocalStorage();

    expect(readStoredSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('gives the settings of a first visit when reading the storage fails', () => {
    storeSettings(FLIPPED_SETTINGS);
    stubFailingStorage();

    expect(readStoredSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('gives the settings of a first visit when the browser has no storage', () => {
    vi.stubGlobal('localStorage', undefined);

    expect(readStoredSettings()).toEqual(DEFAULT_SETTINGS);
  });
});

describe('storeSettings', () => {
  it('keeps the theme under its own key and the switches with their version', () => {
    expect(storeSettings(FLIPPED_SETTINGS)).toBe(true);

    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
    expect(JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY))).toEqual({
      version: SETTINGS_VERSION,
      showsCoordinates: false,
      showsLegalMoves: false,
      autoQueen: true,
      flipsBoardInLocalGame: true,
      reducesMotion: true,
    });
  });

  it('forgets the kept theme for the theme of the device', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'dark');

    expect(storeSettings({ ...FLIPPED_SETTINGS, theme: 'system' })).toBe(true);

    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
  });

  it('replaces the settings kept before', () => {
    storeSettings(FLIPPED_SETTINGS);

    storeSettings(DEFAULT_SETTINGS);

    expect(readStoredSettings()).toEqual(DEFAULT_SETTINGS);
  });

  it('tells that a full storage kept nothing', () => {
    stubFailingStorage();

    expect(storeSettings(FLIPPED_SETTINGS)).toBe(false);
  });

  it('tells that a blocked storage kept nothing', () => {
    restoreLocalStorage = blockLocalStorage();

    expect(storeSettings(DEFAULT_SETTINGS)).toBe(false);
  });

  it('tells that a missing storage kept nothing', () => {
    vi.stubGlobal('localStorage', undefined);

    expect(storeSettings(FLIPPED_SETTINGS)).toBe(false);
  });

  it('tells that the settings are not all kept when only the theme fails', () => {
    const kept = new Map();
    vi.stubGlobal('localStorage', {
      getItem: (key) => kept.get(key) ?? null,
      setItem: (key, value) => {
        if (key === THEME_STORAGE_KEY) throw new DOMException('Full.', 'QuotaExceededError');
        kept.set(key, value);
      },
      removeItem: (key) => kept.delete(key),
    });

    expect(storeSettings(FLIPPED_SETTINGS)).toBe(false);
    expect(kept.has(SETTINGS_STORAGE_KEY)).toBe(true);
  });
});
