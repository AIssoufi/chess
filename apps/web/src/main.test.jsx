import { act, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { THEME_ATTRIBUTE, THEME_STORAGE_KEY, THEMES } from './design-system/theme/constants.js';
import { DEVICE_APPEARANCES, stubDeviceAppearance } from './design-system/theme/test-utils.js';

describe('main', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="root"></div>';
  });

  afterEach(() => {
    document.body.innerHTML = '';
    window.history.replaceState(null, '', '/');
    document.documentElement.removeAttribute(THEME_ATTRIBUTE);
    localStorage.clear();
    vi.unstubAllGlobals();
  });

  it('shows the kept theme and renders the screen of the address into the root element', async () => {
    window.history.replaceState(null, '', '/partie/ordinateur');
    stubDeviceAppearance(DEVICE_APPEARANCES.light);
    localStorage.setItem(THEME_STORAGE_KEY, THEMES.dark);

    await act(() => import('./main.jsx'));

    const root = document.getElementById('root');
    expect(document.documentElement.getAttribute(THEME_ATTRIBUTE)).toBe(THEMES.dark);
    expect(root.querySelector('h1').textContent).toBe("Partie contre l'ordinateur");
    expect(screen.getByRole('main').parentElement).toBe(root);
  });
});
