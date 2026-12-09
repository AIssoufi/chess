import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { THEME_STORAGE_KEY, THEMES } from './constants.js';
import { forgetTheme, readStoredTheme, storeTheme } from './storage.js';
import { blockLocalStorage, stubFailingStorage } from './test-utils.js';

/** A value that a former version, another app of the site or a player may have left in the key. */
const FOREIGN_VALUES = Object.freeze(['blue', 'Light', ' dark', '', 'null', '{"theme":"dark"}']);

let restoreLocalStorage = () => {};

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  restoreLocalStorage();
  restoreLocalStorage = () => {};
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe('readStoredTheme', () => {
  it.each([THEMES.dark, THEMES.light])('reads the theme %s', (theme) => {
    localStorage.setItem(THEME_STORAGE_KEY, theme);

    expect(readStoredTheme()).toBe(theme);
  });

  it('gives null when no theme is kept', () => {
    expect(readStoredTheme()).toBeNull();
  });

  it.each(FOREIGN_VALUES)('gives null for the kept value %j, which is not a theme', (value) => {
    localStorage.setItem(THEME_STORAGE_KEY, value);

    expect(readStoredTheme()).toBeNull();
  });

  it('gives null when the browser blocks the storage', () => {
    restoreLocalStorage = blockLocalStorage();

    expect(readStoredTheme()).toBeNull();
  });

  it('gives null when the browser has no storage', () => {
    vi.stubGlobal('localStorage', undefined);

    expect(readStoredTheme()).toBeNull();
  });

  it('gives null when reading the storage fails', () => {
    localStorage.setItem(THEME_STORAGE_KEY, THEMES.light);
    stubFailingStorage();

    expect(readStoredTheme()).toBeNull();
  });
});

describe('storeTheme', () => {
  it.each([THEMES.dark, THEMES.light])('keeps the theme %s', (theme) => {
    expect(storeTheme(theme)).toBe(true);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe(theme);
  });

  it('replaces the theme kept before', () => {
    storeTheme(THEMES.light);

    storeTheme(THEMES.dark);

    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe(THEMES.dark);
  });

  it.each([...FOREIGN_VALUES, null, undefined, 1, {}])(
    'keeps nothing for %j, which is not a theme',
    (value) => {
      localStorage.setItem(THEME_STORAGE_KEY, THEMES.light);

      expect(storeTheme(value)).toBe(false);
      expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe(THEMES.light);
    }
  );

  it('tells that a full storage kept nothing', () => {
    stubFailingStorage();

    expect(storeTheme(THEMES.light)).toBe(false);
  });

  it('tells that a blocked storage kept nothing', () => {
    restoreLocalStorage = blockLocalStorage();

    expect(storeTheme(THEMES.light)).toBe(false);
  });

  it('tells that a missing storage kept nothing', () => {
    vi.stubGlobal('localStorage', undefined);

    expect(storeTheme(THEMES.dark)).toBe(false);
  });
});

describe('forgetTheme', () => {
  it.each([THEMES.dark, THEMES.light])('forgets the theme %s', (theme) => {
    localStorage.setItem(THEME_STORAGE_KEY, theme);

    expect(forgetTheme()).toBe(true);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
    expect(readStoredTheme()).toBeNull();
  });

  it('succeeds when no theme is kept', () => {
    expect(forgetTheme()).toBe(true);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
  });

  it('leaves the other keys of the storage alone', () => {
    localStorage.setItem(THEME_STORAGE_KEY, THEMES.light);
    localStorage.setItem('ec-game', '[]');

    forgetTheme();

    expect(localStorage.getItem('ec-game')).toBe('[]');
  });

  it('tells that a failing storage may still hold the theme', () => {
    stubFailingStorage();

    expect(forgetTheme()).toBe(false);
  });

  it('tells that a blocked storage may still hold the theme', () => {
    restoreLocalStorage = blockLocalStorage();

    expect(forgetTheme()).toBe(false);
  });

  it('tells that a missing storage forgot nothing', () => {
    vi.stubGlobal('localStorage', undefined);

    expect(forgetTheme()).toBe(false);
  });
});
