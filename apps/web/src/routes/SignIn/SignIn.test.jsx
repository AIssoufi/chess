import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { Route, Routes, useLocation } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SIGNED_IN_STORAGE_KEY } from '../../account/constants.js';
import { useAccount } from '../../account/hooks/useAccount/useAccount.js';
import { syncRecordStore } from '../../account/settings-sync/store.js';
import {
  AccountTestProviders,
  markSignedIn,
  readRequestBody,
  resetAccountState,
  stubAccountApi,
} from '../../account/test-utils.js';
import { SignIn } from './SignIn.jsx';

/** The window of a desktop and of a phone, as the tests of the game screens give them. */
const DESKTOP_VIEWPORT = Object.freeze({ width: 1024, height: 768 });
const PHONE_VIEWPORT = Object.freeze({ width: 390, height: 844 });

/** An account as `GET /api/me` gives it. */
const ACCOUNT = Object.freeze({ id: 'user-1', email: 'adam@exemple.fr', pseudo: 'Issoufi' });

/** The sign-in as the history opens it for a visitor. */
const SIGN_IN_FROM_HISTORY = Object.freeze({
  pathname: '/connexion',
  state: { returnPath: '/profil/historique' },
});

/** Shows the address of the screen, which the tabs and the links of the e-mails change. */
function LocationProbe() {
  const { pathname, search } = useLocation();
  return <p data-testid="location">{`${pathname}${search}`}</p>;
}

/** Shows what the app knows of the player, which the link of an e-mail does not show. */
function AccountProbe() {
  const { status } = useAccount();
  return <p data-testid="account">{status}</p>;
}

/**
 * Renders the sign-in screen at an address, with the home and the history behind it.
 *
 * @param {string | object} [route] The address of the screen, or its entry with a state.
 */
function renderSignIn(route = '/connexion') {
  return render(
    <AccountTestProviders initialEntries={[route]}>
      <Routes>
        <Route path="/" element={<h1>Accueil</h1>} />
        <Route path="/connexion" element={<SignIn />} />
        <Route path="/profil/historique" element={<h1>Historique</h1>} />
      </Routes>
      <LocationProbe />
      <AccountProbe />
    </AccountTestProviders>
  );
}

/** Reads the address of the screen. */
function readLocation() {
  return screen.getByTestId('location').textContent;
}

/** The panel of the tab shown. */
function getPanel() {
  return screen.getByRole('tabpanel');
}

/** Types an address and a password in the tab of the sign-in, then sends them. */
function signIn() {
  const panel = within(getPanel());
  fireEvent.change(panel.getByRole('textbox', { name: 'Adresse e-mail' }), {
    target: { value: 'adam@exemple.fr' },
  });
  fireEvent.change(panel.getByLabelText('Mot de passe'), { target: { value: 'echecs2026' } });
  fireEvent.click(panel.getByRole('button', { name: 'Se connecter' }));
}

/**
 * Types the new password twice in « Choisir un nouveau mot de passe », then saves it.
 */
function saveNewPassword() {
  fireEvent.change(screen.getByLabelText('Nouveau mot de passe'), {
    target: { value: 'nouveau2026' },
  });
  fireEvent.change(screen.getByLabelText('Confirmer'), { target: { value: 'nouveau2026' } });
  fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
}

afterEach(() => {
  resetAccountState();
  window.happyDOM.setViewport(DESKTOP_VIEWPORT);
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

describe('SignIn', () => {
  it('heads the screen with its pitch, and names the document after it', () => {
    renderSignIn();

    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading.textContent).toBe('Votre pseudo vous attend.');
    expect(screen.getByRole('main').contains(heading)).toBe(true);
    expect(document.title).toBe("Connexion et inscription · Jeu d'échecs");
  });

  it('opens on the sign-in, and on the sign-up that its address names', () => {
    renderSignIn('/connexion?onglet=inscription');

    expect(screen.getByRole('tab', { selected: true }).textContent).toBe('Créer un compte');
  });

  it('keeps the tab selected in its address, without a new entry of the history', () => {
    renderSignIn();

    fireEvent.click(screen.getByRole('tab', { name: 'Créer un compte' }));
    expect(readLocation()).toBe('/connexion?onglet=inscription');

    fireEvent.click(screen.getByRole('tab', { name: 'Se connecter' }));
    expect(readLocation()).toBe('/connexion');
  });

  it('leads home, signed in, after a sign-in', async () => {
    stubAccountApi({
      '/api/auth/sign-in/email': { body: {} },
      '/api/me': { body: ACCOUNT },
    });
    renderSignIn();

    signIn();

    await vi.waitFor(() => expect(readLocation()).toBe('/'));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Accueil');
    expect(localStorage.getItem(SIGNED_IN_STORAGE_KEY)).toBe('true');
  });

  it('leads back to the screen that sent the visitor, even after a look at the other tab', async () => {
    stubAccountApi({
      '/api/auth/sign-in/email': { body: {} },
      '/api/me': { body: ACCOUNT },
    });
    renderSignIn(SIGN_IN_FROM_HISTORY);
    fireEvent.click(screen.getByRole('tab', { name: 'Créer un compte' }));
    expect(readLocation()).toBe('/connexion?onglet=inscription');
    fireEvent.click(screen.getByRole('tab', { name: 'Se connecter' }));

    signIn();

    await vi.waitFor(() => expect(readLocation()).toBe('/profil/historique'));
  });

  it('leads a player already signed in back to the screen that sent there', async () => {
    stubAccountApi({ '/api/me': { body: ACCOUNT } });
    markSignedIn();

    renderSignIn(SIGN_IN_FROM_HISTORY);

    await vi.waitFor(() => expect(readLocation()).toBe('/profil/historique'));
  });

  it('leads a player already signed in home', async () => {
    stubAccountApi({ '/api/me': { body: ACCOUNT } });
    markSignedIn();

    renderSignIn('/connexion?onglet=inscription');

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Votre pseudo vous attend.');
    await vi.waitFor(() => expect(readLocation()).toBe('/'));
  });

  it('opens « Mot de passe oublié » with the address typed, then closes it', () => {
    renderSignIn();
    fireEvent.change(within(getPanel()).getByRole('textbox', { name: 'Adresse e-mail' }), {
      target: { value: 'adam@exemple.fr' },
    });

    fireEvent.click(screen.getByRole('button', { name: /Mot de passe oublié/ }));

    const dialog = screen.getByRole('dialog', { name: 'Mot de passe oublié' });
    expect(within(dialog).getByRole('textbox', { name: 'Adresse e-mail' }).value).toBe(
      'adam@exemple.fr'
    );
    fireEvent.click(within(dialog).getByRole('button', { name: 'Annuler' }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('opens « Choisir un nouveau mot de passe » from the link of the e-mail, and hides its token', () => {
    renderSignIn('/connexion?token=abc');

    expect(screen.getByRole('dialog', { name: 'Choisir un nouveau mot de passe' })).not.toBeNull();
    expect(readLocation()).toBe('/connexion');
  });

  it('ends the sessions after a new password, then asks for a sign-in with it', async () => {
    const fetchStub = stubAccountApi({
      '/api/auth/reset-password': { body: { status: true } },
      '/api/me': { body: ACCOUNT },
    });
    markSignedIn();
    renderSignIn('/connexion?token=abc&onglet=inscription');

    saveNewPassword();

    expect((await screen.findByRole('status')).textContent).toBe(
      'Mot de passe enregistré. Connectez-vous avec le nouveau.'
    );
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByRole('tab', { selected: true }).textContent).toBe('Se connecter');
    expect(readLocation()).toBe('/connexion');
    expect(localStorage.getItem(SIGNED_IN_STORAGE_KEY)).toBeNull();
    expect(readRequestBody({ fetchStub, path: '/api/auth/reset-password' })).toEqual({
      token: 'abc',
      newPassword: 'nouveau2026',
    });
  });

  it('types the address of the account signed in on this page into the sign-in, after a new password', async () => {
    stubAccountApi({
      '/api/auth/reset-password': { body: { status: true } },
      '/api/me': { body: ACCOUNT },
    });
    markSignedIn();
    renderSignIn('/connexion?token=abc');
    await vi.waitFor(() => expect(screen.getByTestId('account').textContent).toBe('signedIn'));

    saveNewPassword();

    await screen.findByRole('status');
    expect(within(getPanel()).getByRole('textbox', { name: 'Adresse e-mail' }).value).toBe(
      'adam@exemple.fr'
    );
  });

  it('keeps the settings that the account has not received after a new password', async () => {
    const waiting = { accountId: ACCOUNT.id, changes: { theme: 'dark' } };
    syncRecordStore.follow(waiting.accountId);
    syncRecordStore.add(waiting.changes);
    stubAccountApi({ '/api/auth/reset-password': { body: { status: true } } });
    renderSignIn('/connexion?token=abc');

    saveNewPassword();

    await screen.findByRole('status');
    expect(syncRecordStore.read()).toEqual(waiting);
  });

  it('leaves the address of the sign-in empty after a new password from a visitor', async () => {
    stubAccountApi({ '/api/auth/reset-password': { body: { status: true } } });
    renderSignIn('/connexion?token=abc');

    saveNewPassword();

    await screen.findByRole('status');
    expect(within(getPanel()).getByRole('textbox', { name: 'Adresse e-mail' }).value).toBe('');
  });

  it('closes « Choisir un nouveau mot de passe » with Escape', () => {
    renderSignIn('/connexion?token=abc');

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('says above the sign-in that the link of the e-mail has expired', () => {
    renderSignIn('/connexion?error=INVALID_TOKEN');

    expect(within(getPanel()).getByRole('alert').textContent).toBe(
      'Ce lien a expiré ou a déjà servi. Demandez-en un nouveau.'
    );
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(readLocation()).toBe('/connexion');
  });

  it('opens its dialogs as sheets on a phone', () => {
    window.happyDOM.setViewport(PHONE_VIEWPORT);

    renderSignIn('/connexion?token=abc');

    expect(screen.getByRole('dialog').className).not.toContain('dialog__window');
  });

  it('shows the « Hors ligne » state offline, and the sign-in once the network returns', () => {
    const onLine = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    renderSignIn();

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Pas de connexion internet');

    onLine.mockReturnValue(true);
    act(() => window.dispatchEvent(new Event('online')));
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Votre pseudo vous attend.');
  });
});
