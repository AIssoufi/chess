import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { THEME_ATTRIBUTE, THEME_STORAGE_KEY, THEMES } from './constants.js';
import { blockLocalStorage, DEVICE_APPEARANCES, stubDeviceAppearance } from './test-utils.js';
import { chooseTheme, initTheme, resolveTheme } from './theme.js';

let restoreLocalStorage = () => {};

/** Reads the theme that `<html>` shows. */
const readShownTheme = () => document.documentElement.getAttribute(THEME_ATTRIBUTE);

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  restoreLocalStorage();
  restoreLocalStorage = () => {};
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  document.documentElement.removeAttribute(THEME_ATTRIBUTE);
});

describe('resolveTheme', () => {
  it.each([
    [DEVICE_APPEARANCES.light, THEMES.light],
    [DEVICE_APPEARANCES.dark, THEMES.dark],
    [DEVICE_APPEARANCES.none, THEMES.dark],
  ])('follows a %s device on the first visit, with %s', (appearance, theme) => {
    stubDeviceAppearance(appearance);

    expect(resolveTheme()).toBe(theme);
  });

  it.each([
    [THEMES.light, DEVICE_APPEARANCES.dark],
    [THEMES.dark, DEVICE_APPEARANCES.light],
    [THEMES.light, DEVICE_APPEARANCES.none],
  ])('prefers the kept choice %s to a %s device', (theme, appearance) => {
    stubDeviceAppearance(appearance);
    localStorage.setItem(THEME_STORAGE_KEY, theme);

    expect(resolveTheme()).toBe(theme);
  });

  it('follows the device when the kept value is not a theme', () => {
    stubDeviceAppearance(DEVICE_APPEARANCES.light);
    localStorage.setItem(THEME_STORAGE_KEY, 'sepia');

    expect(resolveTheme()).toBe(THEMES.light);
  });

  it('follows the device when the browser blocks the storage', () => {
    stubDeviceAppearance(DEVICE_APPEARANCES.light);
    restoreLocalStorage = blockLocalStorage();

    expect(resolveTheme()).toBe(THEMES.light);
  });
});

describe('initTheme', () => {
  it('shows the theme of the device on the first visit', () => {
    stubDeviceAppearance(DEVICE_APPEARANCES.light);

    expect(initTheme()).toBe(THEMES.light);
    expect(readShownTheme()).toBe(THEMES.light);
  });

  it('shows the dark theme when the device states nothing and nothing is kept', () => {
    stubDeviceAppearance(DEVICE_APPEARANCES.none);

    expect(initTheme()).toBe(THEMES.dark);
    expect(readShownTheme()).toBe(THEMES.dark);
  });

  it('shows the kept choice', () => {
    stubDeviceAppearance(DEVICE_APPEARANCES.light);
    localStorage.setItem(THEME_STORAGE_KEY, THEMES.dark);

    expect(initTheme()).toBe(THEMES.dark);
    expect(readShownTheme()).toBe(THEMES.dark);
  });

  it('keeps nothing on the first visit, so that the theme goes on following the device', () => {
    stubDeviceAppearance(DEVICE_APPEARANCES.light);

    initTheme();

    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
  });

  it('shows the dark theme without any storage nor matchMedia', () => {
    vi.stubGlobal('matchMedia', undefined);
    restoreLocalStorage = blockLocalStorage();

    expect(initTheme()).toBe(THEMES.dark);
    expect(readShownTheme()).toBe(THEMES.dark);
  });
});

describe('chooseTheme', () => {
  it.each([THEMES.light, THEMES.dark])('shows and keeps the choice %s', (theme) => {
    expect(chooseTheme(theme)).toBe(theme);
    expect(readShownTheme()).toBe(theme);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe(theme);
  });

  it('makes the next visit show the choice over the device', () => {
    stubDeviceAppearance(DEVICE_APPEARANCES.dark);

    chooseTheme(THEMES.light);
    document.documentElement.removeAttribute(THEME_ATTRIBUTE);

    expect(initTheme()).toBe(THEMES.light);
  });

  it('still shows the choice when the browser blocks the storage', () => {
    restoreLocalStorage = blockLocalStorage();

    expect(chooseTheme(THEMES.light)).toBe(THEMES.light);
    expect(readShownTheme()).toBe(THEMES.light);
  });

  it.each(['sepia', '', 'Dark', null, undefined, 0])(
    'changes nothing for %j, which is not a theme',
    (value) => {
      chooseTheme(THEMES.light);

      expect(chooseTheme(value)).toBeNull();
      expect(readShownTheme()).toBe(THEMES.light);
      expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe(THEMES.light);
    }
  );
});
