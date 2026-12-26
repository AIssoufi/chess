import { act, fireEvent, render, screen } from '@testing-library/react';
import { Route, Routes, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SIGNED_IN_STORAGE_KEY } from '../../../../../account/constants.js';
import { useAccount } from '../../../../../account/hooks/useAccount/useAccount.js';
import { useSettingsSync } from '../../../../../account/hooks/useSettingsSync/useSettingsSync.js';
import { syncRecordStore } from '../../../../../account/settings-sync/store.js';
import {
  AccountTestProviders,
  markSignedIn,
  resetAccountState,
  stubAccountApi,
  stubHeldAccountApi,
  stubSettingsApi,
} from '../../../../../account/test-utils.js';
import { DEFAULT_SETTINGS } from '../../../../../settings/constants.js';
import { settingsStore, updateSettings } from '../../../../../settings/store.js';
import { AccountMenu } from './AccountMenu.jsx';

/** The path of the sign-out of the API. */
const SIGN_OUT_PATH = '/api/auth/sign-out';

/** The account signed in. */
const ACCOUNT = Object.freeze({ pseudo: 'Issoufi', email: 'adam@exemple.fr' });

/** Shows the path of the screen, which the items of the menu change. */
function PathProbe() {
  return <p data-testid="path">{useLocation().pathname}</p>;
}

/**
 * Renders the menu on a screen of the app, with a button beside it.
 *
 * @param {object} [props] The props of the menu.
 */
function renderMenu(props = { account: ACCOUNT }) {
  return render(
    <AccountTestProviders initialEntries={['/partie/locale']}>
      <AccountMenu {...props} />
      <button type="button">Ailleurs</button>
      <Routes>
        <Route path="*" element={<PathProbe />} />
      </Routes>
    </AccountTestProviders>
  );
}

/** The button that opens the menu. */
function getMenuButton() {
  return screen.getByRole('button', { name: /menu du compte/i });
}

/** Opens the menu with a press on its button. */
function openMenu() {
  fireEvent.click(getMenuButton());
  return screen.getByRole('menu');
}

afterEach(() => {
  resetAccountState();
  vi.unstubAllGlobals();
});

describe('AccountMenu', () => {
  it('renders a closed menu button without props', () => {
    renderMenu({});

    const button = screen.getByRole('button', { name: 'Menu du compte' });
    expect(button.getAttribute('aria-haspopup')).toBe('menu');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(button.textContent).toBe('?');
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('shows the letter and the pseudo of the account in its button', () => {
    renderMenu();

    const button = screen.getByRole('button', { name: 'Issoufi, menu du compte' });
    expect(button.querySelector('.ec-avatar').textContent).toBe('I');
    expect(button.querySelector('.ec-avatar').getAttribute('aria-hidden')).toBe('true');
    expect(button.querySelector('.account-menu__name').textContent).toBe('Issoufi');
  });

  it('opens the menu of the account at a press, with the focus on its first item', () => {
    renderMenu();

    const menu = openMenu();

    expect(getMenuButton().getAttribute('aria-expanded')).toBe('true');
    expect(getMenuButton().getAttribute('aria-controls')).toBe(menu.id);
    expect(menu.getAttribute('aria-labelledby')).toBe(getMenuButton().id);
    expect(menu.querySelector('.account-menu__pseudo').textContent).toBe('Issoufi');
    expect(menu.querySelector('.account-menu__email').textContent).toBe('adam@exemple.fr');
    expect(screen.getAllByRole('menuitem').map(({ textContent }) => textContent)).toEqual([
      'Historique des parties',
      'Paramètres',
      'Se déconnecter',
    ]);
    expect(screen.getByRole('separator')).not.toBeNull();
    expect(document.activeElement.textContent).toBe('Historique des parties');
  });

  it('shows no address for an account without one', () => {
    renderMenu({ account: { pseudo: 'Issoufi' } });

    expect(openMenu().querySelector('.account-menu__email')).toBeNull();
  });

  it('closes at a second press on its button', () => {
    renderMenu();
    openMenu();

    fireEvent.click(getMenuButton());

    expect(screen.queryByRole('menu')).toBeNull();
  });

  it.each([
    ['ArrowDown', 'Historique des parties'],
    ['ArrowUp', 'Se déconnecter'],
  ])('opens from the keyboard with %s, on the item %s', (key, item) => {
    renderMenu();

    fireEvent.keyDown(getMenuButton(), { key });

    expect(screen.getByRole('menu')).not.toBeNull();
    expect(document.activeElement.textContent).toBe(item);
  });

  it('lets the other keys of its button through', () => {
    renderMenu();

    const isNotPrevented = fireEvent.keyDown(getMenuButton(), { key: 'Tab' });

    expect(isNotPrevented).toBe(true);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('moves along its items with the arrows, Home and End', () => {
    renderMenu();
    const menu = openMenu();

    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    expect(document.activeElement.textContent).toBe('Paramètres');
    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    expect(document.activeElement.textContent).toBe('Se déconnecter');
    fireEvent.keyDown(menu, { key: 'ArrowDown' });
    expect(document.activeElement.textContent).toBe('Historique des parties');
    fireEvent.keyDown(menu, { key: 'End' });
    expect(document.activeElement.textContent).toBe('Se déconnecter');
    fireEvent.keyDown(menu, { key: 'Home' });
    expect(document.activeElement.textContent).toBe('Historique des parties');
    expect(fireEvent.keyDown(menu, { key: 'a' })).toBe(true);
  });

  it('closes with Escape and gives the focus back to its button', () => {
    renderMenu();
    const menu = openMenu();

    fireEvent.keyDown(menu, { key: 'Escape' });

    expect(screen.queryByRole('menu')).toBeNull();
    expect(document.activeElement).toBe(getMenuButton());
  });

  it('closes at a press outside it', () => {
    renderMenu();
    openMenu();

    fireEvent.pointerDown(screen.getByRole('button', { name: 'Ailleurs' }));

    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('closes when the focus leaves it, not when it moves inside it', () => {
    renderMenu();
    const menu = openMenu();
    const [, settings, signOut] = screen.getAllByRole('menuitem');

    fireEvent.blur(settings, { relatedTarget: signOut });
    fireEvent.blur(settings, { relatedTarget: null });
    expect(screen.getByRole('menu')).toBe(menu);

    fireEvent.blur(settings, { relatedTarget: screen.getByRole('button', { name: 'Ailleurs' }) });
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it.each([
    ['history', 'Historique des parties', '/profil/historique'],
    ['settings', 'Paramètres', '/parametres'],
  ])('leads to the %s and closes', (_case, name, path) => {
    renderMenu();
    openMenu();

    fireEvent.click(screen.getByRole('menuitem', { name }));

    expect(screen.getByTestId('path').textContent).toBe(path);
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('signs out, ends the session and leads home', async () => {
    const fetchStub = stubAccountApi({ [SIGN_OUT_PATH]: { body: { success: true } } });
    markSignedIn();
    renderMenu();
    openMenu();

    fireEvent.click(screen.getByRole('menuitem', { name: 'Se déconnecter' }));

    await vi.waitFor(() => expect(screen.getByTestId('path').textContent).toBe('/'));
    expect(localStorage.getItem(SIGNED_IN_STORAGE_KEY)).toBeNull();
    expect(fetchStub).toHaveBeenCalledWith(
      SIGN_OUT_PATH,
      expect.objectContaining({ method: 'POST' })
    );
  });

  it('ends the session of a sign-out that the API no longer knows', async () => {
    stubAccountApi({ [SIGN_OUT_PATH]: { status: 401, body: { code: 'UNAUTHORIZED' } } });
    markSignedIn();
    renderMenu();
    openMenu();

    fireEvent.click(screen.getByRole('menuitem', { name: 'Se déconnecter' }));

    await vi.waitFor(() => expect(localStorage.getItem(SIGNED_IN_STORAGE_KEY)).toBeNull());
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('waits for the server once, with « Déconnexion… »', async () => {
    const fetchStub = stubAccountApi({ [SIGN_OUT_PATH]: () => new Promise(() => {}) });
    renderMenu();
    openMenu();

    fireEvent.click(screen.getByRole('menuitem', { name: 'Se déconnecter' }));
    const item = await screen.findByRole('menuitem', { name: 'Déconnexion…' });
    fireEvent.click(item);

    expect(item.getAttribute('aria-disabled')).toBe('true');
    expect(fetchStub).toHaveBeenCalledTimes(1);
  });

  it('keeps the session when the sign-out fails, says why, and forgets it at the next opening', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    markSignedIn();
    renderMenu();
    openMenu();

    fireEvent.click(screen.getByRole('menuitem', { name: 'Se déconnecter' }));

    expect((await screen.findByRole('alert')).textContent).toBe(
      'Pas de connexion internet. Vérifiez le réseau, puis réessayez.'
    );
    expect(localStorage.getItem(SIGNED_IN_STORAGE_KEY)).toBe('true');
    expect(screen.getByTestId('path').textContent).toBe('/partie/locale');

    fireEvent.click(getMenuButton());
    openMenu();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  describe('after a sign-out that failed', () => {
    /**
     * Opens the menu, then has the server fail a sign-out.
     *
     * @returns {Promise<{ api: import('../../../../../account/test-utils.js').HeldApi,
     *   alert: HTMLElement }>} The API, which holds the next sign-out, and the reason shown.
     */
    async function failSignOut() {
      const api = stubHeldAccountApi(SIGN_OUT_PATH);
      markSignedIn();
      renderMenu();
      openMenu();
      fireEvent.click(screen.getByRole('menuitem', { name: 'Se déconnecter' }));
      await api.answer({ status: 500 });
      return { api, alert: await screen.findByRole('alert') };
    }

    /** Signs out again, and waits for the request to leave. */
    async function signOutAgain() {
      fireEvent.click(screen.getByRole('menuitem', { name: 'Se déconnecter' }));
      await screen.findByRole('menuitem', { name: 'Déconnexion…' });
    }

    it('keeps the reason until the next answer, then puts it back in place', async () => {
      const { api, alert } = await failSignOut();

      await signOutAgain();
      expect(screen.getByRole('alert')).toBe(alert);

      await api.answer({ status: 500 });
      await screen.findByRole('menuitem', { name: 'Se déconnecter' });
      expect(screen.getByRole('alert')).not.toBe(alert);
      expect(screen.getByRole('alert').textContent).toBe(alert.textContent);
      expect(localStorage.getItem(SIGNED_IN_STORAGE_KEY)).toBe('true');
    });

    it.each([
      ['a success', { body: { success: true } }],
      ['a session already ended', { status: 401, body: { code: 'UNAUTHORIZED' } }],
    ])('forgets the reason at %s, and leads home', async (_case, response) => {
      const { api } = await failSignOut();

      await signOutAgain();
      await api.answer(response);

      await vi.waitFor(() => expect(screen.getByTestId('path').textContent).toBe('/'));
      expect(screen.queryByRole('alert')).toBeNull();
      expect(localStorage.getItem(SIGNED_IN_STORAGE_KEY)).toBeNull();
    });

    it('forgets the reason when the menu closes during the next try', async () => {
      await failSignOut();
      await signOutAgain();

      fireEvent.click(getMenuButton());
      openMenu();

      expect(screen.getByRole('menu')).not.toBeNull();
      expect(screen.queryByRole('alert')).toBeNull();
    });
  });

  describe('with settings that the account has not received', () => {
    const SYNCED_ACCOUNT = Object.freeze({ ...ACCOUNT, id: 'a1', settings: DEFAULT_SETTINGS });

    /** The menu of the account that the API gives, with the settings that follow it. */
    function SyncedMenu() {
      useSettingsSync();
      return <AccountMenu account={useAccount().account} />;
    }

    /** Opens the menu of the header of an app whose player is signed in. */
    const openSyncedMenu = async () => {
      markSignedIn();
      render(
        <AccountTestProviders initialEntries={['/parametres']}>
          <SyncedMenu />
          <PathProbe />
        </AccountTestProviders>
      );
      await vi.waitFor(() => expect(getMenuButton().textContent).toContain(ACCOUNT.pseudo));
      openMenu();
    };

    /** Presses « Se déconnecter ». */
    const pressSignOut = () =>
      fireEvent.click(screen.getByRole('menuitem', { name: 'Se déconnecter' }));

    /**
     * Reads the requests that the API received.
     *
     * @param {import('vitest').Mock} fetchStub The stub of `fetch`.
     */
    const readRequests = (fetchStub) =>
      fetchStub.mock.calls.map(([path, init]) => `${init.method} ${path}`);

    beforeEach(() => settingsStore.reload());

    it('gives them to the account before it signs out', async () => {
      const api = stubSettingsApi(SYNCED_ACCOUNT);
      await openSyncedMenu();
      api.failure = { status: 503 };
      await act(async () => updateSettings({ autoQueen: true }));
      api.failure = null;
      api.fetchStub.mockClear();

      pressSignOut();

      await vi.waitFor(() => expect(screen.getByTestId('path').textContent).toBe('/'));
      expect(api.account.settings.autoQueen).toBe(true);
      expect(readRequests(api.fetchStub)).toEqual(['PATCH /api/me', 'POST /api/auth/sign-out']);
      expect(localStorage.getItem(SIGNED_IN_STORAGE_KEY)).toBeNull();
      expect(settingsStore.getState().settings.autoQueen).toBe(true);
    });

    it('waits for the change on its way with « Déconnexion… »', async () => {
      const api = stubSettingsApi(SYNCED_ACCOUNT);
      await openSyncedMenu();
      const answer = api.fetchStub.getMockImplementation();
      let release;
      api.fetchStub.mockImplementationOnce(async (path, init) => {
        await new Promise((resolve) => (release = resolve));
        return answer(path, init);
      });
      act(() => updateSettings({ autoQueen: true }));

      pressSignOut();
      await screen.findByRole('menuitem', { name: 'Déconnexion…' });
      expect(readRequests(api.fetchStub)).toEqual(['GET /api/me', 'PATCH /api/me']);
      release();

      await vi.waitFor(() => expect(screen.getByTestId('path').textContent).toBe('/'));
      expect(readRequests(api.fetchStub).at(-1)).toBe('POST /api/auth/sign-out');
      expect(api.account.settings.autoQueen).toBe(true);
    });

    it('sends no setting when nothing waits', async () => {
      const api = stubSettingsApi(SYNCED_ACCOUNT);
      await openSyncedMenu();

      pressSignOut();

      await vi.waitFor(() => expect(screen.getByTestId('path').textContent).toBe('/'));
      expect(readRequests(api.fetchStub)).toEqual(['GET /api/me', 'POST /api/auth/sign-out']);
    });

    it('keeps them for the account when the sign-out fails', async () => {
      const api = stubSettingsApi(SYNCED_ACCOUNT);
      await openSyncedMenu();
      api.failure = { status: 503 };
      await act(async () => updateSettings({ autoQueen: true }));

      pressSignOut();

      expect(await screen.findByRole('alert')).not.toBeNull();
      expect(localStorage.getItem(SIGNED_IN_STORAGE_KEY)).toBe('true');
      expect(syncRecordStore.read()).toEqual({ accountId: 'a1', changes: { autoQueen: true } });
    });
  });
});
