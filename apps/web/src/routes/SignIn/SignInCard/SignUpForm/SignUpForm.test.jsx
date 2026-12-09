import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createAccountWrapper,
  readRequestBody,
  stubAccountApi,
} from '../../../../account/test-utils.js';
import { SignUpForm } from './SignUpForm.jsx';

/** The path of the sign-up of the API. */
const SIGN_UP_PATH = '/api/auth/sign-up/email';

/** The message of a password that breaks the rule. */
const PASSWORD_RULE = '10 caractères au moins, avec des chiffres et des lettres.';

/**
 * Renders the form with the providers it needs.
 *
 * @param {object} [props] The props of the form.
 */
function renderForm(props = {}) {
  return render(<SignUpForm {...props} />, { wrapper: createAccountWrapper() });
}

/** The three inputs of the form. */
function getInputs() {
  return {
    pseudo: screen.getByRole('textbox', { name: 'Pseudo' }),
    email: screen.getByRole('textbox', { name: 'Adresse e-mail' }),
    password: screen.getByLabelText('Mot de passe'),
  };
}

/**
 * Fills the form, then sends it.
 *
 * @param {object} [values] The pseudo, the address and the password typed.
 */
function submit({ pseudo = 'Issoufi', email = 'adam@exemple.fr', password = 'echecs2026' } = {}) {
  const inputs = getInputs();
  fireEvent.change(inputs.pseudo, { target: { value: pseudo } });
  fireEvent.change(inputs.email, { target: { value: email } });
  fireEvent.change(inputs.password, { target: { value: password } });
  fireEvent.click(screen.getByRole('button', { name: 'Créer mon compte' }));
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

describe('SignUpForm', () => {
  it('renders the pseudo, the address and the password with their help, without props', () => {
    renderForm();

    const { pseudo, email, password } = getInputs();
    expect(readNote(pseudo)).toBe('3 à 20 caractères\u00a0: lettres, chiffres, _ ou -');
    expect(readNote(email)).toBeNull();
    expect(readNote(password)).toBe('Avec des chiffres et des lettres.');
    expect(password.placeholder).toBe('10 caractères minimum');
    expect([pseudo.autocomplete, email.autocomplete, password.autocomplete]).toEqual([
      'username',
      'email',
      'new-password',
    ]);
  });

  it('leads to the privacy policy under its button', () => {
    renderForm();

    const link = screen.getByRole('link', { name: 'Politique de confidentialité' });
    expect(link.getAttribute('href')).toBe('/confidentialite');
    expect(link.parentElement.textContent).toBe(
      'Ce que le site garde de votre compte\u00a0: Politique de confidentialité.'
    );
  });

  it('checks every field before it sends anything, and focuses the first mistake', () => {
    const fetchStub = stubAccountApi();
    renderForm();

    submit({ pseudo: 'is', email: '', password: 'echecs' });

    const { pseudo, email, password } = getInputs();
    expect(readNote(pseudo)).toBe(
      'De 3 à 20 caractères\u00a0: lettres, chiffres, _ ou -, sans espace.'
    );
    expect(pseudo.getAttribute('aria-invalid')).toBe('true');
    expect(readNote(email)).toBe('Indiquez votre adresse e-mail.');
    expect(readNote(password)).toBe(PASSWORD_RULE);
    expect(document.activeElement).toBe(pseudo);
    expect(fetchStub).not.toHaveBeenCalled();
  });

  it('focuses the password when only it has a mistake', () => {
    renderForm();

    submit({ password: `${'a'.repeat(128)}1` });

    expect(readNote(getInputs().password)).toBe('128 caractères au plus.');
    expect(document.activeElement).toBe(getInputs().password);
  });

  it('creates the account with the pseudo as the Worker keeps it, then says so', async () => {
    const fetchStub = stubAccountApi({ [SIGN_UP_PATH]: { body: { token: 't' } } });
    const onSignedUp = vi.fn();
    renderForm({ onSignedUp });

    submit({ pseudo: ' Ｉｓｓｏｕｆｉ ', email: ' adam@exemple.fr ' });

    await vi.waitFor(() => expect(onSignedUp).toHaveBeenCalledTimes(1));
    expect(readRequestBody({ fetchStub, path: SIGN_UP_PATH })).toEqual({
      pseudo: 'Issoufi',
      email: 'adam@exemple.fr',
      password: 'echecs2026',
      callbackURL: '/?adresse=confirmee',
    });
  });

  it('creates the account without a callback', async () => {
    const fetchStub = stubAccountApi({ [SIGN_UP_PATH]: { body: {} } });
    renderForm();

    submit();

    await vi.waitFor(() => expect(fetchStub).toHaveBeenCalled());
  });

  it('waits for the server with « Création… », disabled', async () => {
    stubAccountApi({ [SIGN_UP_PATH]: () => new Promise(() => {}) });
    renderForm();

    submit();

    expect((await screen.findByRole('button', { name: 'Création…' })).disabled).toBe(true);
  });

  it.each([
    [
      'a pseudo taken',
      409,
      'PSEUDO_TAKEN',
      'pseudo',
      'Ce pseudo est déjà pris. Essayez-en un autre.',
    ],
    [
      'an address taken',
      422,
      'USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL',
      'email',
      'Un compte existe déjà avec cette adresse. Connectez-vous plutôt.',
    ],
    ['a weak password', 400, 'PASSWORD_TOO_WEAK', 'password', PASSWORD_RULE],
  ])('shows %s under its field', async (_case, status, code, field, message) => {
    stubAccountApi({ [SIGN_UP_PATH]: { status, body: { code } } });
    renderForm();

    submit();

    await vi.waitFor(() => expect(readNote(getInputs()[field])).toBe(message));
    expect(getInputs()[field].getAttribute('aria-invalid')).toBe('true');
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it.each([
    [
      'the rate limit',
      { status: 429, body: {}, headers: { 'X-Retry-After': '60' } },
      'Trop d’essais. Réessayez dans 1\u00a0minute.',
    ],
    [
      'a server error',
      { status: 500, body: {} },
      'Le serveur ne répond pas. Réessayez dans un instant.',
    ],
  ])('says %s above the form', async (_case, response, message) => {
    stubAccountApi({ [SIGN_UP_PATH]: response });
    renderForm();

    submit();

    expect((await screen.findByRole('alert')).textContent).toBe(message);
  });

  it('says that the network is lost', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));
    renderForm();

    submit();

    expect((await screen.findByRole('alert')).textContent).toBe(
      'Pas de connexion internet. Vérifiez le réseau, puis réessayez.'
    );
  });

  it('forgets the answer of the API when the next try has a mistake', async () => {
    stubAccountApi({ [SIGN_UP_PATH]: { status: 409, body: { code: 'PSEUDO_TAKEN' } } });
    renderForm();
    submit();
    await vi.waitFor(() =>
      expect(readNote(getInputs().pseudo)).toBe('Ce pseudo est déjà pris. Essayez-en un autre.')
    );

    submit({ email: 'adam' });

    expect(readNote(getInputs().pseudo)).toBe('3 à 20 caractères\u00a0: lettres, chiffres, _ ou -');
    expect(readNote(getInputs().email)).toBe('Cette adresse e-mail n’est pas valide.');
  });
});
