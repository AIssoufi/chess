import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createAccountWrapper,
  readRequestBody,
  stubAccountApi,
  stubHeldAccountApi,
} from '../../../account/test-utils.js';
import { ForgotPasswordDialog } from './ForgotPasswordDialog.jsx';

/** The path of the request of a reset link. */
const RESET_REQUEST_PATH = '/api/auth/request-password-reset';

/** The space that French typography puts between a number and its unit. */
const NO_BREAK_SPACE = String.fromCodePoint(0xa0);

/**
 * Renders the dialog with the providers it needs.
 *
 * @param {object} [props] The props of the dialog.
 */
function renderDialog(props = {}) {
  return render(<ForgotPasswordDialog {...props} />, { wrapper: createAccountWrapper() });
}

/**
 * Types an address, then sends the link.
 *
 * @param {string} [email] The address typed.
 */
function send(email = 'adam@exemple.fr') {
  fireEvent.change(screen.getByRole('textbox', { name: 'Adresse e-mail' }), {
    target: { value: email },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Envoyer le lien' }));
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('ForgotPasswordDialog', () => {
  it('asks for the address of the account without props', () => {
    renderDialog();

    const dialog = screen.getByRole('dialog', { name: 'Mot de passe oublié' });
    expect(document.getElementById(dialog.getAttribute('aria-describedby')).textContent).toBe(
      'Indiquez l’adresse de votre compte, nous vous envoyons un lien pour choisir un nouveau mot de passe.'
    );
    expect(screen.getByRole('textbox', { name: 'Adresse e-mail' }).value).toBe('');
    expect(screen.getByRole('button', { name: 'Annuler' })).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Envoyer le lien' }).className).toBe(
      'ec-btn ec-btn--primary submit-button'
    );
  });

  it('starts with the address of the sign-in form', () => {
    renderDialog({ initialEmail: 'adam@exemple.fr' });

    expect(screen.getByRole('textbox', { name: 'Adresse e-mail' }).value).toBe('adam@exemple.fr');
  });

  it('checks the address before it sends anything', () => {
    const fetchStub = stubAccountApi();
    renderDialog();

    send('adam');

    const input = screen.getByRole('textbox', { name: 'Adresse e-mail' });
    expect(document.getElementById(input.getAttribute('aria-describedby')).textContent).toBe(
      'Cette adresse e-mail n’est pas valide.'
    );
    expect(document.activeElement).toBe(input);
    expect(fetchStub).not.toHaveBeenCalled();
  });

  it('sends the link, then says where it went and how long it works', async () => {
    const fetchStub = stubAccountApi({ [RESET_REQUEST_PATH]: { body: { status: true } } });
    renderDialog();

    send(' adam@exemple.fr ');

    const dialog = await screen.findByRole('dialog', { name: 'Vérifiez vos e-mails' });
    expect(document.getElementById(dialog.getAttribute('aria-describedby')).textContent).toBe(
      'Si un compte existe pour adam@exemple.fr, un lien vous attend. Il est valable 1\u00a0heure.'
    );
    expect(readRequestBody({ fetchStub, path: RESET_REQUEST_PATH })).toEqual({
      email: 'adam@exemple.fr',
      redirectTo: '/connexion',
    });
    expect(dialog.querySelector('.forgot-password__icon svg')).not.toBeNull();
  });

  it('waits the minute of the rate limit before the link can be sent again', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    const fetchStub = stubAccountApi({ [RESET_REQUEST_PATH]: { body: {} } });
    renderDialog();
    send();
    const resend = await screen.findByRole('button', { name: 'renvoyez le lien' });

    expect(resend.disabled).toBe(true);
    expect(resend.parentElement.textContent).toBe(
      `Rien reçu${NO_BREAK_SPACE}? Regardez dans les indésirables ou renvoyez le lien (possible dans 60${NO_BREAK_SPACE}s).`
    );

    act(() => vi.advanceTimersByTime(60_000));
    expect(resend.disabled).toBe(false);
    expect(resend.parentElement.textContent).toBe(
      `Rien reçu${NO_BREAK_SPACE}? Regardez dans les indésirables ou renvoyez le lien.`
    );

    fireEvent.click(resend);
    await vi.waitFor(() => expect(fetchStub).toHaveBeenCalledTimes(2));
    await vi.waitFor(() => expect(resend.disabled).toBe(true));
    expect(resend.parentElement.textContent).toContain(`(possible dans 60${NO_BREAK_SPACE}s)`);
  });

  it('says why the link was not sent again', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    const fetchStub = stubAccountApi({ [RESET_REQUEST_PATH]: { body: {} } });
    renderDialog();
    send();
    const resend = await screen.findByRole('button', { name: 'renvoyez le lien' });
    act(() => vi.advanceTimersByTime(60_000));
    fetchStub.mockRejectedValue(new TypeError('Failed to fetch'));

    fireEvent.click(resend);

    expect((await screen.findByRole('alert')).textContent).toBe(
      'Pas de connexion internet. Vérifiez le réseau, puis réessayez.'
    );
    expect(screen.getByRole('dialog', { name: 'Vérifiez vos e-mails' })).not.toBeNull();
  });

  it('says the rate limit above the field', async () => {
    stubAccountApi({
      [RESET_REQUEST_PATH]: { status: 429, body: {}, headers: { 'X-Retry-After': '45' } },
    });
    renderDialog();

    send();

    expect((await screen.findByRole('alert')).textContent).toBe(
      'Trop d’essais. Réessayez dans 1\u00a0minute.'
    );
    expect(screen.getByRole('dialog', { name: 'Mot de passe oublié' })).not.toBeNull();
  });

  it('keeps the error until the next answer, then puts it back in place', async () => {
    const api = stubHeldAccountApi(RESET_REQUEST_PATH);
    renderDialog();
    send();
    await api.answer({ status: 500 });
    const banner = await screen.findByRole('alert');

    send();
    await screen.findByRole('button', { name: 'Envoi…' });
    expect(screen.getByRole('alert')).toBe(banner);

    await api.answer({ status: 500 });
    await screen.findByRole('button', { name: 'Envoyer le lien' });
    expect(screen.getByRole('alert')).not.toBe(banner);
    expect(screen.getByRole('alert').textContent).toBe(banner.textContent);
  });

  it('leaves the error of a first try out of « Vérifiez vos e-mails »', async () => {
    const api = stubHeldAccountApi(RESET_REQUEST_PATH);
    renderDialog();
    send();
    await api.answer({ status: 500 });
    await screen.findByRole('alert');

    send();
    await api.answer();

    expect(await screen.findByRole('dialog', { name: 'Vérifiez vos e-mails' })).not.toBeNull();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('keeps the error of a link sent again until the next answer', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    const api = stubHeldAccountApi(RESET_REQUEST_PATH);
    renderDialog();
    send();
    await api.answer();
    const resend = await screen.findByRole('button', { name: 'renvoyez le lien' });
    act(() => vi.advanceTimersByTime(60_000));
    fireEvent.click(resend);
    await api.answer({ status: 500 });
    const banner = await screen.findByRole('alert');

    fireEvent.click(resend);
    await vi.waitFor(() => expect(resend.disabled).toBe(true));
    expect(screen.getByRole('alert')).toBe(banner);

    await api.answer({ status: 500 });
    await vi.waitFor(() => expect(resend.disabled).toBe(false));
    expect(screen.getByRole('alert')).not.toBe(banner);

    fireEvent.click(resend);
    await api.answer();
    await vi.waitFor(() => expect(screen.queryByRole('alert')).toBeNull());
    expect(resend.parentElement.textContent).toContain(`(possible dans 60${NO_BREAK_SPACE}s)`);
  });

  it('forgets the error when the next address has a mistake', async () => {
    stubAccountApi({ [RESET_REQUEST_PATH]: { status: 500, body: {} } });
    renderDialog();
    send();
    await screen.findByRole('alert');

    send('');

    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('waits for the server with « Envoi… », disabled', async () => {
    stubAccountApi({ [RESET_REQUEST_PATH]: () => new Promise(() => {}) });
    renderDialog();

    send();

    expect((await screen.findByRole('button', { name: 'Envoi…' })).disabled).toBe(true);
  });

  it('closes with « Annuler » and with « Retour à la connexion »', async () => {
    stubAccountApi({ [RESET_REQUEST_PATH]: { body: {} } });
    const onClose = vi.fn();
    renderDialog({ onClose });

    fireEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    send();
    fireEvent.click(await screen.findByRole('button', { name: 'Retour à la connexion' }));

    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('takes its buttons without a callback', async () => {
    stubAccountApi({ [RESET_REQUEST_PATH]: { body: {} } });
    renderDialog();

    fireEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    send();
    const back = await screen.findByRole('button', { name: 'Retour à la connexion' });

    expect(() => fireEvent.click(back)).not.toThrow();
  });

  it('opens as a sheet on a phone', () => {
    renderDialog({ isSheet: true });

    expect(screen.getByRole('dialog', { name: 'Mot de passe oublié' }).className).not.toContain(
      'dialog__window'
    );
  });
});
