import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createAccountWrapper,
  readRequestBody,
  stubAccountApi,
  stubHeldAccountApi,
} from '../../../../account/test-utils.js';
import { SignInForm } from './SignInForm.jsx';

/** The path of the sign-in of the API. */
const SIGN_IN_PATH = '/api/auth/sign-in/email';

/** The answer of the API to a wrong password. */
const WRONG_PASSWORD = Object.freeze({
  status: 401,
  body: { code: 'INVALID_EMAIL_OR_PASSWORD' },
});

/**
 * Renders the form with the providers it needs.
 *
 * @param {object} [props] The props of the form.
 */
function renderForm(props = {}) {
  return render(<SignInForm {...props} />, { wrapper: createAccountWrapper() });
}

/**
 * Types an address and a password, then sends the form.
 *
 * @param {object} [values]
 * @param {string} [values.email] The address typed.
 * @param {string} [values.password] The password typed.
 */
function submit({ email = 'adam@exemple.fr', password = 'echecs2026' } = {}) {
  fireEvent.change(screen.getByRole('textbox', { name: 'Adresse e-mail' }), {
    target: { value: email },
  });
  fireEvent.change(screen.getByLabelText('Mot de passe'), { target: { value: password } });
  fireEvent.click(screen.getByRole('button', { name: 'Se connecter' }));
}

/**
 * Reads the message under a field, which its input gives as its description.
 *
 * @param {HTMLElement} input The input.
 * @returns {string | null} The message, `null` without one.
 */
function readNote(input) {
  const noteId = input.getAttribute('aria-describedby');
  return noteId === null ? null : document.getElementById(noteId).textContent;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('SignInForm', () => {
  it('renders the address, the password and its link without props', () => {
    renderForm();

    expect(screen.getByRole('textbox', { name: 'Adresse e-mail' }).placeholder).toBe(
      'vous@exemple.fr'
    );
    expect(screen.getByLabelText('Mot de passe').autocomplete).toBe('current-password');
    expect(screen.getByRole('button', { name: 'Mot de passe oublié\u00a0?' })).not.toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('starts with the address it is given, and sends it', async () => {
    const fetchStub = stubAccountApi({ [SIGN_IN_PATH]: { body: { user: {} } } });
    renderForm({ initialEmail: 'adam@exemple.fr' });

    expect(screen.getByRole('textbox', { name: 'Adresse e-mail' }).value).toBe('adam@exemple.fr');
    fireEvent.change(screen.getByLabelText('Mot de passe'), { target: { value: 'echecs2026' } });
    fireEvent.click(screen.getByRole('button', { name: 'Se connecter' }));

    await vi.waitFor(() =>
      expect(readRequestBody({ fetchStub, path: SIGN_IN_PATH })).toEqual({
        email: 'adam@exemple.fr',
        password: 'echecs2026',
      })
    );
  });

  it.each([[''], [null], [undefined], [42], [{ email: 'adam@exemple.fr' }]])(
    'starts with an empty address for an initial address %j',
    (initialEmail) => {
      renderForm({ initialEmail });

      expect(screen.getByRole('textbox', { name: 'Adresse e-mail' }).value).toBe('');
    }
  );

  it('asks for the missing fields before it sends anything, and focuses the first one', () => {
    const fetchStub = stubAccountApi();
    renderForm();

    submit({ email: '  ', password: '' });

    const email = screen.getByRole('textbox', { name: 'Adresse e-mail' });
    expect(readNote(email)).toBe('Indiquez votre adresse e-mail.');
    expect(readNote(screen.getByLabelText('Mot de passe'))).toBe('Indiquez votre mot de passe.');
    expect(document.activeElement).toBe(email);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(fetchStub).not.toHaveBeenCalled();
  });

  it('refuses an address of the wrong shape, and focuses the password when only it is missing', () => {
    renderForm();

    submit({ email: 'adam@exemple', password: 'x' });
    expect(readNote(screen.getByRole('textbox', { name: 'Adresse e-mail' }))).toBe(
      'Cette adresse e-mail n’est pas valide.'
    );

    submit({ email: 'adam@exemple.fr', password: '' });
    expect(document.activeElement).toBe(screen.getByLabelText('Mot de passe'));
  });

  it('signs in with the address without its spaces, then says so', async () => {
    const fetchStub = stubAccountApi({ [SIGN_IN_PATH]: { body: { token: 't' } } });
    const onSignedIn = vi.fn();
    renderForm({ onSignedIn });

    submit({ email: ' adam@exemple.fr ', password: ' echecs2026' });

    await vi.waitFor(() => expect(onSignedIn).toHaveBeenCalledTimes(1));
    expect(readRequestBody({ fetchStub, path: SIGN_IN_PATH })).toEqual({
      email: 'adam@exemple.fr',
      password: ' echecs2026',
    });
  });

  it('signs in without a callback', async () => {
    const fetchStub = stubAccountApi({ [SIGN_IN_PATH]: { body: {} } });
    renderForm();

    submit();

    await vi.waitFor(() => expect(fetchStub).toHaveBeenCalled());
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('waits for the server with « Connexion… », disabled, until a refusal', async () => {
    const api = stubHeldAccountApi(SIGN_IN_PATH);
    renderForm();

    submit();

    expect((await screen.findByRole('button', { name: 'Connexion…' })).disabled).toBe(true);
    await api.answer(WRONG_PASSWORD);
    expect((await screen.findByRole('button', { name: 'Se connecter' })).disabled).toBe(false);
  });

  it('marks both fields after a wrong password, without a message under them', async () => {
    stubAccountApi({ [SIGN_IN_PATH]: WRONG_PASSWORD });
    renderForm();

    submit();

    expect((await screen.findByRole('alert')).textContent).toBe(
      'Adresse e-mail ou mot de passe incorrect.'
    );
    const email = screen.getByRole('textbox', { name: 'Adresse e-mail' });
    const password = screen.getByLabelText('Mot de passe');
    expect([email.getAttribute('aria-invalid'), password.getAttribute('aria-invalid')]).toEqual([
      'true',
      'true',
    ]);
    expect([readNote(email), readNote(password)]).toEqual([null, null]);
  });

  it('keeps the banner and the marks of a wrong password until the next answer', async () => {
    const api = stubHeldAccountApi(SIGN_IN_PATH);
    renderForm();
    submit();
    await api.answer(WRONG_PASSWORD);
    const banner = await screen.findByRole('alert');

    submit();

    const button = await screen.findByRole('button', { name: 'Connexion…' });
    expect(button.disabled).toBe(true);
    expect(screen.getByRole('alert')).toBe(banner);
    expect(screen.getByLabelText('Mot de passe').getAttribute('aria-invalid')).toBe('true');
    fireEvent.click(button);
    expect(api.fetchStub).toHaveBeenCalledTimes(2);
  });

  it('puts the banner back in place at a second wrong password, to be read again', async () => {
    const api = stubHeldAccountApi(SIGN_IN_PATH);
    renderForm();
    submit();
    await api.answer(WRONG_PASSWORD);
    const banner = await screen.findByRole('alert');

    submit();
    await api.answer(WRONG_PASSWORD);
    await screen.findByRole('button', { name: 'Se connecter' });

    const nextBanner = screen.getByRole('alert');
    expect(nextBanner).not.toBe(banner);
    expect(nextBanner.textContent).toBe('Adresse e-mail ou mot de passe incorrect.');
  });

  it('replaces the banner and the marks with those of another refusal', async () => {
    const api = stubHeldAccountApi(SIGN_IN_PATH);
    renderForm();
    submit();
    await api.answer(WRONG_PASSWORD);
    await screen.findByRole('alert');

    submit();
    await api.answer({ status: 503, body: { code: 'ACCOUNTS_UNAVAILABLE' } });
    await screen.findByRole('button', { name: 'Se connecter' });

    expect(screen.getByRole('alert').textContent).toBe(
      'Le serveur ne répond pas. Réessayez dans un instant.'
    );
    expect(screen.getByLabelText('Mot de passe').hasAttribute('aria-invalid')).toBe(false);
  });

  it('stays as it was after a success, until the screen leaves', async () => {
    const api = stubHeldAccountApi(SIGN_IN_PATH);
    const onSignedIn = vi.fn();
    renderForm({ onSignedIn });
    submit();
    await api.answer({ status: 500 });
    const banner = await screen.findByRole('alert');

    submit();
    await api.answer();
    await vi.waitFor(() => expect(onSignedIn).toHaveBeenCalledTimes(1));
    await act(() => new Promise((resolve) => setTimeout(resolve)));

    expect(screen.getByRole('button', { name: 'Connexion…' }).disabled).toBe(true);
    expect(screen.getByRole('alert')).toBe(banner);
  });

  it('shows an address that the Worker refuses under its field, as an alert put back at each answer', async () => {
    const refusal = { status: 400, body: { code: 'INVALID_EMAIL' } };
    const api = stubHeldAccountApi(SIGN_IN_PATH);
    renderForm();
    submit();
    await api.answer(refusal);
    const alert = await screen.findByRole('alert');
    const email = screen.getByRole('textbox', { name: 'Adresse e-mail' });
    expect(alert.textContent).toBe('Cette adresse e-mail n’est pas valide.');
    expect(alert.id).toBe(email.getAttribute('aria-describedby'));

    submit();
    await screen.findByRole('button', { name: 'Connexion…' });
    expect(screen.getByRole('alert')).toBe(alert);

    await api.answer(refusal);
    await screen.findByRole('button', { name: 'Se connecter' });
    expect(screen.getByRole('alert')).not.toBe(alert);
    expect(screen.getByRole('alert').textContent).toBe(alert.textContent);
  });

  it('forgets the answer of the API when the next try has a mistake', async () => {
    stubAccountApi({ [SIGN_IN_PATH]: WRONG_PASSWORD });
    renderForm();
    submit();
    await screen.findByRole('alert');

    submit({ password: '' });

    expect(screen.queryByRole('alert')).toBeNull();
    expect(readNote(screen.getByLabelText('Mot de passe'))).toBe('Indiquez votre mot de passe.');
  });

  it.each([
    [
      'the rate limit',
      { status: 429, body: { message: 'Too many.' }, headers: { 'X-Retry-After': '840' } },
      'Trop d’essais. Réessayez dans 14\u00a0minutes.',
    ],
    [
      'a server without accounts',
      { status: 503, body: { code: 'ACCOUNTS_UNAVAILABLE' } },
      'Le serveur ne répond pas. Réessayez dans un instant.',
    ],
  ])('says %s above the form', async (_case, response, message) => {
    stubAccountApi({ [SIGN_IN_PATH]: response });
    renderForm();

    submit();

    expect((await screen.findByRole('alert')).textContent).toBe(message);
    expect(screen.getByLabelText('Mot de passe').hasAttribute('aria-invalid')).toBe(false);
  });

  it('says that the network is lost', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    renderForm();

    submit();

    expect((await screen.findByRole('alert')).textContent).toBe(
      'Pas de connexion internet. Vérifiez le réseau, puis réessayez.'
    );
  });

  it('opens « Mot de passe oublié » with the address typed', () => {
    const onForgotPassword = vi.fn();
    renderForm({ onForgotPassword });
    fireEvent.change(screen.getByRole('textbox', { name: 'Adresse e-mail' }), {
      target: { value: ' adam@exemple.fr ' },
    });

    fireEvent.click(screen.getByRole('button', { name: 'Mot de passe oublié\u00a0?' }));

    expect(onForgotPassword).toHaveBeenCalledWith('adam@exemple.fr');
  });

  it('takes « Mot de passe oublié » without a callback, and shows its notice', () => {
    renderForm({ notice: <p role="status">Mot de passe enregistré.</p> });

    expect(() =>
      fireEvent.click(screen.getByRole('button', { name: 'Mot de passe oublié\u00a0?' }))
    ).not.toThrow();
    expect(screen.getByRole('status').textContent).toBe('Mot de passe enregistré.');
  });
});
