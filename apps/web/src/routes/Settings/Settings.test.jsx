import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MOTION_ATTRIBUTE } from '../../design-system/motion/constants.js';
import { THEME_ATTRIBUTE, THEME_STORAGE_KEY } from '../../design-system/theme/constants.js';
import { stubFailingStorage } from '../../design-system/theme/test-utils.js';
import { SETTINGS_STORAGE_KEY } from '../../settings/constants.js';
import { settingsStore } from '../../settings/store.js';
import { stubDeviceMedia } from '../../settings/test-utils.js';
import { Settings } from './Settings.jsx';

/** The names of the switches, in the order of the screen. */
const SWITCH_NAMES = Object.freeze([
  'Afficher les coordonnées',
  'Montrer les coups possibles',
  'Promotion automatique en dame',
  'Retourner le plateau en partie locale',
  'Réduire les animations',
]);

/** The text of the toast when the browser keeps nothing. */
const NOT_SAVED_MESSAGE = 'Réglage appliqué, mais votre navigateur ne permet pas de l’enregistrer.';

afterEach(() => {
  // The stubs go first, so that the real storage is the one cleared.
  vi.unstubAllGlobals();
  localStorage.clear();
  settingsStore.reload();
  document.documentElement.removeAttribute(THEME_ATTRIBUTE);
  document.documentElement.removeAttribute(MOTION_ATTRIBUTE);
});

/**
 * Opens the screen on a device, with the settings kept by a former visit, as the page does when
 * it loads.
 *
 * @param {object} [params]
 * @param {boolean} [params.reducesMotion] Whether the device asks for reduced motion.
 * @param {object} [params.kept] The settings kept under their key, none without it.
 * @param {string} [params.path] The address of the screen.
 */
function openSettings({ reducesMotion = false, kept, path = '/parametres' } = {}) {
  stubDeviceMedia({ reducesMotion });
  if (kept) localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify({ version: 1, ...kept }));
  settingsStore.reload();
  render(
    <MemoryRouter initialEntries={[path]}>
      <Settings />
    </MemoryRouter>
  );
}

/**
 * The switch of a setting.
 *
 * @param {string} name Its name.
 */
function getSwitch(name) {
  return screen.getByRole('switch', { name });
}

/**
 * The hint of « Réduire les animations » while the device asks for reduced motion, a no-break
 * space before its colon.
 */
const FORCED_HINT_PATTERN =
  /^Votre système demande déjà moins d’animations\s: fondus simples, sans particules ni confettis\.$/;

/**
 * Reads the hint that describes the switch of a setting.
 *
 * @param {string} name The name of the setting.
 */
function readHint(name) {
  const hintId = getSwitch(name).getAttribute('aria-describedby');
  return document.getElementById(hintId).textContent;
}

/** The text of the toast, `''` while none shows. */
function readToast() {
  return screen.getByRole('status').textContent;
}

/** The settings kept in `localStorage`, parsed. */
function readKeptSettings() {
  return JSON.parse(localStorage.getItem(SETTINGS_STORAGE_KEY));
}

describe('Settings', () => {
  it('shows the screen under its title, and names the document after it', () => {
    openSettings();

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Paramètres');
    expect(screen.getByRole('main').className).toBe('settings');
    expect(document.title).toBe("Paramètres · Jeu d'échecs");
  });

  it('shows the three sections, each reached from the navigation', () => {
    openSettings();

    const regions = screen.getAllByRole('region');
    expect(regions.map((region) => region.id)).toEqual(['apparence', 'jeu', 'animations']);
    const links = within(screen.getByRole('navigation', { name: 'Sections' })).getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '#apparence',
      '#jeu',
      '#animations',
    ]);
    expect(links.map((link) => link.textContent)).toEqual(
      regions.map((region) => within(region).getByRole('heading', { level: 2 }).textContent)
    );
  });

  it.each([
    ['Apparence', ['Afficher les coordonnées']],
    [
      'Plateau et jeu',
      [
        'Montrer les coups possibles',
        'Promotion automatique en dame',
        'Retourner le plateau en partie locale',
      ],
    ],
    ['Animations', ['Réduire les animations']],
  ])('puts in %s its switches, in order', (section, names) => {
    openSettings();

    const switches = within(screen.getByRole('region', { name: section })).getAllByRole('switch');

    expect(switches).toEqual(names.map((name) => getSwitch(name)));
  });

  it('puts the choice of the theme in Apparence, before its switch', () => {
    openSettings();

    const appearance = screen.getByRole('region', { name: 'Apparence' });
    const themeChoice = within(appearance).getByRole('radiogroup', { name: 'Thème' });
    const isBefore = Boolean(
      themeChoice.compareDocumentPosition(getSwitch('Afficher les coordonnées')) &
      Node.DOCUMENT_POSITION_FOLLOWING
    );
    expect(isBefore).toBe(true);
  });

  it('shows the defaults to a first visit: the theme of the device and the helps on', () => {
    openSettings();

    expect(screen.getByRole('radio', { name: 'Système' }).getAttribute('aria-checked')).toBe(
      'true'
    );
    expect(SWITCH_NAMES.map((name) => getSwitch(name).getAttribute('aria-checked'))).toEqual([
      'true',
      'true',
      'false',
      'false',
      'false',
    ]);
    expect(readToast()).toBe('');
  });

  it('shows the settings kept by a former visit', () => {
    openSettings({ kept: { showsCoordinates: false, autoQueen: true } });

    expect(getSwitch('Afficher les coordonnées').getAttribute('aria-checked')).toBe('false');
    expect(getSwitch('Promotion automatique en dame').getAttribute('aria-checked')).toBe('true');
  });

  it('applies a theme chosen at once, keeps it and says so', () => {
    openSettings();

    fireEvent.click(screen.getByRole('radio', { name: 'Clair' }));

    expect(screen.getByRole('radio', { name: 'Clair' }).getAttribute('aria-checked')).toBe('true');
    expect(document.documentElement.getAttribute(THEME_ATTRIBUTE)).toBe('light');
    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBe('light');
    expect(readToast()).toBe('Enregistré');
  });

  it('forgets the theme kept when the player goes back to the theme of the device', () => {
    localStorage.setItem(THEME_STORAGE_KEY, 'light');
    openSettings();

    fireEvent.click(screen.getByRole('radio', { name: 'Système' }));

    expect(localStorage.getItem(THEME_STORAGE_KEY)).toBeNull();
    expect(document.documentElement.getAttribute(THEME_ATTRIBUTE)).toBe('dark');
  });

  it.each([
    ['Afficher les coordonnées', 'showsCoordinates', false],
    ['Montrer les coups possibles', 'showsLegalMoves', false],
    ['Promotion automatique en dame', 'autoQueen', true],
    ['Retourner le plateau en partie locale', 'flipsBoardInLocalGame', true],
    ['Réduire les animations', 'reducesMotion', true],
  ])('turns « %s » over, keeps it and says so', (name, key, value) => {
    openSettings();

    fireEvent.click(getSwitch(name));

    expect(getSwitch(name).getAttribute('aria-checked')).toBe(String(value));
    expect(readKeptSettings()[key]).toBe(value);
    expect(readToast()).toBe('Enregistré');
  });

  it('reduces the motion of the page as soon as the switch is on', () => {
    openSettings();

    fireEvent.click(getSwitch('Réduire les animations'));

    expect(document.documentElement.getAttribute(MOTION_ATTRIBUTE)).toBe('reduced');
  });

  it('keeps the motion reduced, and its switch on and fixed, while the device asks for it', () => {
    openSettings({ reducesMotion: true });

    const toggle = getSwitch('Réduire les animations');
    expect(toggle.getAttribute('aria-checked')).toBe('true');
    expect(toggle.disabled).toBe(true);
    expect(getSwitch('Afficher les coordonnées').disabled).toBe(false);
  });

  it('says why the switch cannot change while the device asks for reduced motion', () => {
    openSettings({ reducesMotion: true });

    expect(readHint('Réduire les animations')).toMatch(FORCED_HINT_PATTERN);
  });

  it('describes the reduced motion as the mockup does while the device leaves it free', () => {
    openSettings();

    expect(readHint('Réduire les animations')).toBe(
      'Fondus simples, sans particules ni confettis. Activé d’office si votre système le demande.'
    );
  });

  it('frees the switch when the device stops asking for reduced motion', () => {
    const device = stubDeviceMedia({ reducesMotion: true });
    settingsStore.reload();
    const stop = settingsStore.start();
    render(<Settings />, { wrapper: MemoryRouter });

    act(() => device.change({ reducesMotion: false }));

    const toggle = getSwitch('Réduire les animations');
    expect(toggle.getAttribute('aria-checked')).toBe('false');
    expect(toggle.disabled).toBe(false);
    stop();
  });

  it('applies a setting but warns when the browser keeps nothing', () => {
    openSettings();
    stubFailingStorage();

    fireEvent.click(getSwitch('Promotion automatique en dame'));

    expect(getSwitch('Promotion automatique en dame').getAttribute('aria-checked')).toBe('true');
    expect(readToast()).toBe(NOT_SAVED_MESSAGE);
  });

  it('warns too when the theme chosen cannot be kept', () => {
    openSettings();
    stubFailingStorage();

    fireEvent.click(screen.getByRole('radio', { name: 'Sombre' }));

    expect(document.documentElement.getAttribute(THEME_ATTRIBUTE)).toBe('dark');
    expect(readToast()).toBe(NOT_SAVED_MESSAGE);
  });

  it('hides « Enregistré » after 4 seconds', () => {
    vi.useFakeTimers();
    try {
      openSettings();
      fireEvent.click(getSwitch('Promotion automatique en dame'));

      act(() => vi.advanceTimersByTime(3999));
      expect(readToast()).toBe('Enregistré');

      act(() => vi.advanceTimersByTime(1));
      expect(readToast()).toBe('');
    } finally {
      vi.useRealTimers();
    }
  });

  it('keeps the warning 6 seconds, the time to read it', () => {
    vi.useFakeTimers();
    try {
      openSettings();
      stubFailingStorage();
      fireEvent.click(getSwitch('Promotion automatique en dame'));

      act(() => vi.advanceTimersByTime(5999));
      expect(readToast()).toBe(NOT_SAVED_MESSAGE);

      act(() => vi.advanceTimersByTime(1));
      expect(readToast()).toBe('');
    } finally {
      vi.useRealTimers();
    }
  });

  it('says that each setting is kept as soon as it changes', () => {
    openSettings();

    expect(screen.getByText('Chaque réglage est enregistré dès qu’il change.').tagName).toBe('P');
  });

  it('leads to the privacy policy from under that note, the last link of the screen', () => {
    openSettings();

    const link = screen.getByRole('link', { name: 'Politique de confidentialité' });
    expect(link.getAttribute('href')).toBe('/confidentialite');
    expect(link.className).toBe('settings__privacy-link');
    expect(link.parentElement.previousElementSibling.textContent).toBe(
      'Chaque réglage est enregistré dès qu’il change.'
    );
    expect(screen.getAllByRole('link').at(-1)).toBe(link);
  });
});
