import { act, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MOTION_ATTRIBUTE } from './design-system/motion/constants.js';
import { THEME_ATTRIBUTE, THEME_STORAGE_KEY, THEMES } from './design-system/theme/constants.js';
import { DEVICE_APPEARANCES, stubDeviceAppearance } from './design-system/theme/test-utils.js';

/**
 * The time the test may take: it imports the whole app, with React Router and TanStack Query,
 * which takes about 3 seconds alone and more beside the other test files.
 */
const IMPORT_TIMEOUT_MS = 20_000;

describe('main', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="root"></div>';
  });

  afterEach(() => {
    document.body.innerHTML = '';
    window.history.replaceState(null, '', '/');
    document.documentElement.removeAttribute(THEME_ATTRIBUTE);
    document.documentElement.removeAttribute(MOTION_ATTRIBUTE);
    localStorage.clear();
    vi.unstubAllGlobals();
  });

  it(
    'shows the kept settings and renders the screen of the address into the root element, under the header',
    async () => {
      window.history.replaceState(null, '', '/ordinateur');
      stubDeviceAppearance(DEVICE_APPEARANCES.light);
      localStorage.setItem(THEME_STORAGE_KEY, THEMES.dark);

      await act(() => import('./main.jsx'));

      const root = document.getElementById('root');
      expect(document.documentElement.getAttribute(THEME_ATTRIBUTE)).toBe(THEMES.dark);
      expect(document.documentElement.getAttribute(MOTION_ATTRIBUTE)).toBe('full');
      expect(root.querySelector('h1').textContent).toBe('Contre l’ordinateur');
      expect(root.firstElementChild).toBe(screen.getByRole('banner'));
      expect(screen.getByRole('main').parentElement).toBe(root);
      expect(screen.getByRole('button', { name: 'Passer au thème clair' })).not.toBeNull();
      expect(document.title).toBe("Réglages contre l'ordinateur · Jeu d'échecs");
    },
    IMPORT_TIMEOUT_MS
  );
});
