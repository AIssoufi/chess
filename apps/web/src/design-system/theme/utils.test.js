import { afterEach, describe, expect, it, vi } from 'vitest';
import { DEFAULT_THEME, THEME_ATTRIBUTE, THEME_COLORS, THEMES } from './constants.js';
import {
  addThemeColorElements,
  DEVICE_APPEARANCES,
  readThemeColors,
  removeThemeColorElements,
  stubDeviceAppearance,
} from './test-utils.js';
import { applyTheme, applyThemeColor, getOtherTheme, isTheme, readDeviceTheme } from './utils.js';

afterEach(() => {
  vi.unstubAllGlobals();
  document.documentElement.removeAttribute(THEME_ATTRIBUTE);
  removeThemeColorElements();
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

describe('THEME_COLORS', () => {
  it('gives each theme a color written as six hexadecimal digits', () => {
    expect(Object.keys(THEME_COLORS).toSorted()).toEqual(Object.values(THEMES).toSorted());
    for (const color of Object.values(THEME_COLORS)) expect(color).toMatch(/^#[0-9a-f]{6}$/);
  });
});

describe('applyThemeColor', () => {
  it.each([THEMES.dark, THEMES.light])(
    'gives both theme-color elements the color of the %s theme',
    (theme) => {
      addThemeColorElements();

      expect(applyThemeColor(theme)).toBe(THEME_COLORS[theme]);
      expect(readThemeColors()).toEqual([THEME_COLORS[theme], THEME_COLORS[theme]]);
    }
  );

  it('goes back from one theme to the other', () => {
    addThemeColorElements();
    applyThemeColor(THEMES.light);

    applyThemeColor(THEMES.dark);

    expect(readThemeColors()).toEqual([THEME_COLORS.dark, THEME_COLORS.dark]);
  });

  it('leaves the media query of each element as it is', () => {
    const elements = addThemeColorElements();
    const queries = elements.map((element) => element.getAttribute('media'));

    applyThemeColor(THEMES.light);

    expect(elements.map((element) => element.getAttribute('media'))).toEqual(queries);
  });

  it.each(['blue', '', 'Light', null, undefined, 42])(
    'gives the color of the default theme for %j',
    (value) => {
      addThemeColorElements();

      expect(applyThemeColor(value)).toBe(THEME_COLORS[DEFAULT_THEME]);
      expect(readThemeColors()).toEqual([THEME_COLORS[DEFAULT_THEME], THEME_COLORS[DEFAULT_THEME]]);
    }
  );

  it('does nothing to a page without theme-color, and still gives the color', () => {
    expect(applyThemeColor(THEMES.light)).toBe(THEME_COLORS.light);
    expect(readThemeColors()).toEqual([]);
  });

  it('leaves the other meta elements alone', () => {
    const description = document.createElement('meta');
    description.setAttribute('name', 'description');
    description.setAttribute('content', 'Jouer aux échecs');
    document.head.append(description);

    applyThemeColor(THEMES.light);

    expect(description.getAttribute('content')).toBe('Jouer aux échecs');
    description.remove();
  });
});

describe('applyTheme', () => {
  it.each([THEMES.dark, THEMES.light])('sets data-theme to %s on <html>', (theme) => {
    expect(applyTheme(theme)).toBe(theme);
    expect(document.documentElement.getAttribute(THEME_ATTRIBUTE)).toBe(theme);
  });

  it.each([THEMES.dark, THEMES.light])('gives the browser the color of the %s theme', (theme) => {
    addThemeColorElements();

    applyTheme(theme);

    expect(readThemeColors()).toEqual([THEME_COLORS[theme], THEME_COLORS[theme]]);
  });

  it('replaces the theme shown before', () => {
    applyTheme(THEMES.light);

    applyTheme(THEMES.dark);

    expect(document.documentElement.getAttribute(THEME_ATTRIBUTE)).toBe(THEMES.dark);
  });

  it.each(['blue', '', 'Light', null, undefined, 42])('shows the default theme for %j', (value) => {
    addThemeColorElements();

    expect(applyTheme(value)).toBe(DEFAULT_THEME);
    expect(document.documentElement.getAttribute(THEME_ATTRIBUTE)).toBe(DEFAULT_THEME);
    expect(readThemeColors()).toEqual([THEME_COLORS[DEFAULT_THEME], THEME_COLORS[DEFAULT_THEME]]);
  });
});
