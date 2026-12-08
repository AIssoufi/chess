import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  THEME_ATTRIBUTE,
  THEME_STORAGE_KEY,
  THEMES,
} from '../../../../design-system/theme/constants.js';
import {
  blockLocalStorage,
  DEVICE_APPEARANCES,
  stubDeviceAppearance,
  stubFailingStorage,
} from '../../../../design-system/theme/test-utils.js';
import { settingsStore, updateSettings } from '../../../../settings/store.js';
import { ThemeToggle } from './ThemeToggle.jsx';

/** The label of the control while the dark theme shows. */
const TO_LIGHT_LABEL = 'Passer au thème clair';

/** The label of the control while the light theme shows. */
const TO_DARK_LABEL = 'Passer au thème sombre';

afterEach(() => {
  // The stubs go first, so that the real storage is the one cleared.
  vi.unstubAllGlobals();
  document.documentElement.removeAttribute(THEME_ATTRIBUTE);
  localStorage.clear();
  settingsStore.reload();
});

/**
 * Opens the page on a device of an appearance, with a theme kept by a former visit or none, as
 * the page does when it loads.
 *
 * @param {object} params
 * @param {string} params.appearance One of `DEVICE_APPEARANCES`.
 * @param {string} [params.kept] The theme kept under its key, none without it.
 */
function openPage({ appearance, kept }) {
  stubDeviceAppearance(appearance);
  if (kept) localStorage.setItem(THEME_STORAGE_KEY, kept);
  settingsStore.reload();
}

/** The theme that `<html>` shows. */
function readHtmlTheme() {
  return document.documentElement.getAttribute(THEME_ATTRIBUTE);
}

/** The control, found by its label, whichever theme shows. */
function getToggle() {
  return screen.getByRole('button', { name: /^Passer au thème / });
}

describe('ThemeToggle', () => {
  it('renders without props, as a button of the page', () => {
    openPage({ appearance: DEVICE_APPEARANCES.dark });

    render(<ThemeToggle />);

    expect(getToggle().getAttribute('type')).toBe('button');
    expect([...getToggle().classList]).toEqual(['ec-icon-btn']);
  });

  it('shows the moon and offers the light theme while the dark theme shows', () => {
    openPage({ appearance: DEVICE_APPEARANCES.light, kept: THEMES.dark });

    render(<ThemeToggle />);

    expect(getToggle().getAttribute('aria-label')).toBe(TO_LIGHT_LABEL);
    expect(getToggle().querySelector('circle')).toBeNull();
  });

  it('shows the sun and offers the dark theme while the light theme shows', () => {
    openPage({ appearance: DEVICE_APPEARANCES.dark, kept: THEMES.light });

    render(<ThemeToggle />);

    expect(getToggle().getAttribute('aria-label')).toBe(TO_DARK_LABEL);
    expect(getToggle().querySelector('circle')).not.toBeNull();
  });

  it('starts from the theme of the device when the player chose none', () => {
    openPage({ appearance: DEVICE_APPEARANCES.light });

    render(<ThemeToggle />);

    expect(getToggle().getAttribute('aria-label')).toBe(TO_DARK_LABEL);
  });

  it('switches from dark to light, and keeps the choice', () => {
    openPage({ appearance: DEVICE_APPEARANCES.dark });
    render(<ThemeToggle />);

    fireEvent.click(getToggle());

    expect(readHtmlTheme()).toBe(THEMES.light);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe(THEMES.light);
    expect(getToggle().getAttribute('aria-label')).toBe(TO_DARK_LABEL);
  });

  it('switches from light to dark, and keeps the choice', () => {
    openPage({ appearance: DEVICE_APPEARANCES.light });
    render(<ThemeToggle />);

    fireEvent.click(getToggle());

    expect(readHtmlTheme()).toBe(THEMES.dark);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe(THEMES.dark);
    expect(getToggle().getAttribute('aria-label')).toBe(TO_LIGHT_LABEL);
  });

  it('comes back to the first theme on a second press', () => {
    openPage({ appearance: DEVICE_APPEARANCES.dark });
    render(<ThemeToggle />);

    fireEvent.click(getToggle());
    fireEvent.click(getToggle());

    expect(readHtmlTheme()).toBe(THEMES.dark);
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe(THEMES.dark);
    expect(getToggle().getAttribute('aria-label')).toBe(TO_LIGHT_LABEL);
  });

  it('keeps the choice of a press for the next visit', () => {
    openPage({ appearance: DEVICE_APPEARANCES.dark });
    const { unmount } = render(<ThemeToggle />);
    fireEvent.click(getToggle());
    unmount();
    document.documentElement.removeAttribute(THEME_ATTRIBUTE);

    settingsStore.reload();
    render(<ThemeToggle />);

    expect(readHtmlTheme()).toBe(THEMES.light);
    expect(getToggle().getAttribute('aria-label')).toBe(TO_DARK_LABEL);
  });

  it('follows a theme chosen elsewhere, such as on the settings screen', () => {
    openPage({ appearance: DEVICE_APPEARANCES.dark });
    render(<ThemeToggle />);

    act(() => {
      updateSettings({ theme: THEMES.light });
    });

    expect(getToggle().getAttribute('aria-label')).toBe(TO_DARK_LABEL);
  });

  it('still switches the theme when the storage is full', () => {
    openPage({ appearance: DEVICE_APPEARANCES.dark });
    stubFailingStorage();
    render(<ThemeToggle />);

    fireEvent.click(getToggle());

    expect(readHtmlTheme()).toBe(THEMES.light);
    expect(getToggle().getAttribute('aria-label')).toBe(TO_DARK_LABEL);
  });

  it('still switches the theme when the browser blocks the storage', () => {
    openPage({ appearance: DEVICE_APPEARANCES.dark });
    const restoreLocalStorage = blockLocalStorage();
    try {
      render(<ThemeToggle />);

      fireEvent.click(getToggle());

      expect(readHtmlTheme()).toBe(THEMES.light);
    } finally {
      restoreLocalStorage();
    }
  });
});
