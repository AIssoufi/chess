import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_THEME, THEME_ATTRIBUTE, THEMES } from './constants.js';
import { DEVICE_APPEARANCES, stubDeviceAppearance } from './test-utils.js';
import { applyTheme, getOtherTheme, isTheme, readDeviceTheme, readShownTheme } from './utils.js';

afterEach(() => {
  vi.unstubAllGlobals();
  document.documentElement.removeAttribute(THEME_ATTRIBUTE);
});

describe('isTheme', () => {
  it.each([THEMES.dark, THEMES.light])('accepts %s', (value) => {
    expect(isTheme(value)).toBe(true);
  });

  it.each(['Dark', 'LIGHT', ' light', 'dark ', '', 'blue', 'auto', 'system'])(
    'refuses the text %j',
    (value) => {
      expect(isTheme(value)).toBe(false);
    }
  );

  it.each([null, undefined, 0, 1, true, {}, [], ['dark']])('refuses %j', (value) => {
    expect(isTheme(value)).toBe(false);
  });
});

describe('readDeviceTheme', () => {
  it('follows a device set to a light appearance', () => {
    stubDeviceAppearance(DEVICE_APPEARANCES.light);

    expect(readDeviceTheme()).toBe(THEMES.light);
  });

  it('follows a device set to a dark appearance', () => {
    stubDeviceAppearance(DEVICE_APPEARANCES.dark);

    expect(readDeviceTheme()).toBe(THEMES.dark);
  });

  it('is dark when the device states nothing', () => {
    stubDeviceAppearance(DEVICE_APPEARANCES.none);

    expect(readDeviceTheme()).toBe(THEMES.dark);
  });

  it('is dark when the browser has no matchMedia', () => {
    vi.stubGlobal('matchMedia', undefined);

    expect(readDeviceTheme()).toBe(THEMES.dark);
  });
});

describe('readShownTheme', () => {
  it.each([
    [THEMES.dark, DEVICE_APPEARANCES.light],
    [THEMES.light, DEVICE_APPEARANCES.dark],
  ])('reads %s from data-theme, over a device of the %s appearance', (theme, appearance) => {
    stubDeviceAppearance(appearance);
    document.documentElement.setAttribute(THEME_ATTRIBUTE, theme);

    expect(readShownTheme()).toBe(theme);
  });

  it('follows a light device before the app sets data-theme', () => {
    stubDeviceAppearance(DEVICE_APPEARANCES.light);

    expect(readShownTheme()).toBe(THEMES.light);
  });

  it('is dark before the app sets data-theme on a device that states nothing', () => {
    stubDeviceAppearance(DEVICE_APPEARANCES.none);

    expect(readShownTheme()).toBe(THEMES.dark);
  });

  it.each(['', 'sepia', 'Light'])('follows the device when data-theme is %j', (value) => {
    stubDeviceAppearance(DEVICE_APPEARANCES.light);
    document.documentElement.setAttribute(THEME_ATTRIBUTE, value);

    expect(readShownTheme()).toBe(THEMES.light);
  });
});

describe('getOtherTheme', () => {
  it('leads from dark to light', () => {
    expect(getOtherTheme(THEMES.dark)).toBe(THEMES.light);
  });

  it('leads from light to dark', () => {
    expect(getOtherTheme(THEMES.light)).toBe(THEMES.dark);
  });

  it.each(['blue', '', 'Light', null, undefined, 42])(
    'leads from %j, shown as the default theme, to light',
    (value) => {
      expect(getOtherTheme(value)).toBe(THEMES.light);
    }
  );
});

describe('applyTheme', () => {
  it.each([THEMES.dark, THEMES.light])('sets data-theme to %s on <html>', (theme) => {
    expect(applyTheme(theme)).toBe(theme);
    expect(document.documentElement.getAttribute(THEME_ATTRIBUTE)).toBe(theme);
  });

  it('replaces the theme shown before', () => {
    applyTheme(THEMES.light);

    applyTheme(THEMES.dark);

    expect(document.documentElement.getAttribute(THEME_ATTRIBUTE)).toBe(THEMES.dark);
  });

  it.each(['blue', '', 'Light', null, undefined, 42])('shows the default theme for %j', (value) => {
    expect(applyTheme(value)).toBe(DEFAULT_THEME);
    expect(document.documentElement.getAttribute(THEME_ATTRIBUTE)).toBe(DEFAULT_THEME);
  });
});
