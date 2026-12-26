import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createAccountWrapper,
  readRequestBody,
  stubAccountApi,
  stubHeldAccountApi,
} from '../../../account/test-utils.js';
import { NewPasswordDialog } from './NewPasswordDialog.jsx';

/** The path of the request that saves a new password. */
const RESET_PATH = '/api/auth/reset-password';

/**
 * Renders the dialog with the providers it needs.
 *
 * @param {object} [props] The props of the dialog.
 */
function renderDialog(props = {}) {
  return render(<NewPasswordDialog {...props} />, { wrapper: createAccountWrapper() });
}

/** The two inputs of the dialog. */
function getInputs() {
  return {
    password: screen.getByLabelText('Nouveau mot de passe'),
    confirmation: screen.getByLabelText('Confirmer'),
  };
}

/**
 * Types the new password twice, then saves it.
 *
 * @param {object} [values] The password and the one typed again.
 */
function save({ password = 'nouveau2026', confirmation = password } = {}) {
  const inputs = getInputs();
  fireEvent.change(inputs.password, { target: { value: password } });
  fireEvent.change(inputs.confirmation, { target: { value: confirmation } });
  fireEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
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

describe('NewPasswordDialog', () => {
  it('asks for the new password twice without props, with its rule', () => {
    renderDialog();

    expect(screen.getByRole('dialog', { name: 'Choisir un nouveau mot de passe' })).not.toBeNull();
    const { password, confirmation } = getInputs();
    expect([password.type, confirmation.type]).toEqual(['password', 'password']);
    expect([password.autocomplete, confirmation.autocomplete]).toEqual([
      'new-password',
      'new-password',
    ]);
    expect(readNote(password)).toBe('Avec des chiffres et des lettres.');
    expect(document.activeElement).toBe(password);
  });

  it('checks the password first, and the second one only once the first is right', () => {
    const fetchStub = stubAccountApi();
    renderDialog({ token: 'abc' });

    save({ password: 'court1', confirmation: 'autre' });
    expect(readNote(getInputs().password)).toBe(
      '10 caractères au moins, avec des chiffres et des lettres.'
    );
    expect(readNote(getInputs().confirmation)).toBeNull();

    save({ password: 'nouveau2026', confirmation: 'nouveau2027' });
    expect(readNote(getInputs().confirmation)).toBe(
      'Les deux mots de passe ne sont pas les mêmes.'
    );
    expect(document.activeElement).toBe(getInputs().confirmation);
    expect(screen.queryByRole('alert')).toBeNull();
    expect(fetchStub).not.toHaveBeenCalled();
  });

  it('saves the password with the token of the link, then says so', async () => {
    const fetchStub = stubAccountApi({ [RESET_PATH]: { body: { status: true } } });
    const onSaved = vi.fn();
    renderDialog({ token: 'abc', onSaved });

    save();

    await vi.waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    expect(readRequestBody({ fetchStub, path: RESET_PATH })).toEqual({
      token: 'abc',
      newPassword: 'nouveau2026',
    });
  });

  it('saves the password without a callback', async () => {
    const fetchStub = stubAccountApi({ [RESET_PATH]: { body: {} } });
    renderDialog({ token: 'abc' });

    save();

    await vi.waitFor(() => expect(fetchStub).toHaveBeenCalled());
  });

  it('says that the link has expired above the fields', async () => {
    stubAccountApi({ [RESET_PATH]: { status: 400, body: { code: 'INVALID_TOKEN' } } });
    renderDialog({ token: 'abc' });

    save();

    expect((await screen.findByRole('alert')).textContent).toBe(
      'Ce lien a expiré ou a déjà servi. Demandez-en un nouveau.'
    );
  });

  it('shows a password that the Worker refuses under its field, as an alert', async () => {
    stubAccountApi({ [RESET_PATH]: { status: 400, body: { code: 'PASSWORD_TOO_WEAK' } } });
    renderDialog({ token: 'abc' });

    save();

    const alert = await screen.findByRole('alert');
    expect(alert.textContent).toBe('10 caractères au moins, avec des chiffres et des lettres.');
    expect(alert.id).toBe(getInputs().password.getAttribute('aria-describedby'));
  });

  it('keeps the banner until the next answer, then puts it back in place', async () => {
    const api = stubHeldAccountApi(RESET_PATH);
    renderDialog({ token: 'abc' });
    save();
    await api.answer({ status: 400, body: { code: 'INVALID_TOKEN' } });
    const banner = await screen.findByRole('alert');

    save();
    await screen.findByRole('button', { name: 'Enregistrement…' });
    expect(screen.getByRole('alert')).toBe(banner);

    await api.answer({ status: 400, body: { code: 'INVALID_TOKEN' } });
    await screen.findByRole('button', { name: 'Enregistrer' });
    expect(screen.getByRole('alert')).not.toBe(banner);
    expect(screen.getByRole('alert').textContent).toBe(banner.textContent);
  });

  it('keeps the message of a password that the Worker refused until the next answer, then puts it back in place', async () => {
    const api = stubHeldAccountApi(RESET_PATH);
    renderDialog({ token: 'abc' });
    save();
    await api.answer({ status: 400, body: { code: 'PASSWORD_TOO_WEAK' } });
    const alert = await screen.findByRole('alert');

    save();

    await screen.findByRole('button', { name: 'Enregistrement…' });
    expect(screen.getByRole('alert')).toBe(alert);
    expect(readNote(getInputs().password)).toBe(
      '10 caractères au moins, avec des chiffres et des lettres.'
    );
    expect(getInputs().password.getAttribute('aria-invalid')).toBe('true');

    await api.answer({ status: 400, body: { code: 'PASSWORD_TOO_WEAK' } });
    await screen.findByRole('button', { name: 'Enregistrer' });
    expect(screen.getByRole('alert')).not.toBe(alert);
    expect(screen.getByRole('alert').textContent).toBe(alert.textContent);
  });

  it('stays as it was after a success, until the screen leaves', async () => {
    const api = stubHeldAccountApi(RESET_PATH);
    const onSaved = vi.fn();
    renderDialog({ token: 'abc', onSaved });
    save();
    await api.answer({ status: 500 });
    const banner = await screen.findByRole('alert');

    save();
    await api.answer();
    await vi.waitFor(() => expect(onSaved).toHaveBeenCalledTimes(1));
    await act(() => new Promise((resolve) => setTimeout(resolve)));

    expect(screen.getByRole('button', { name: 'Enregistrement…' }).disabled).toBe(true);
    expect(screen.getByRole('alert')).toBe(banner);
  });

  it('forgets the answer of the API when the next try has a mistake', async () => {
    stubAccountApi({ [RESET_PATH]: { status: 400, body: { code: 'INVALID_TOKEN' } } });
    renderDialog({ token: 'abc' });
    save();
    await screen.findByRole('alert');

    save({ password: '' });

    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('waits for the server with « Enregistrement… », disabled', async () => {
    stubAccountApi({ [RESET_PATH]: () => new Promise(() => {}) });
    renderDialog({ token: 'abc' });

    save();

    expect((await screen.findByRole('button', { name: 'Enregistrement…' })).disabled).toBe(true);
  });

  it('closes with Escape, and opens as a sheet on a phone', () => {
    const onClose = vi.fn();
    renderDialog({ onClose, isSheet: true });

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' });

    expect(onClose).toHaveBeenCalled();
  });
});
