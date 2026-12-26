import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createAccountWrapper,
  readRequestBody,
  stubAccountApi,
  stubHeldAccountApi,
} from '../../../account/test-utils.js';
import { EmailConfirmation } from './EmailConfirmation.jsx';

/** The path of the request that sends the confirmation e-mail again. */
const RESEND_PATH = '/api/auth/send-verification-email';

/** The space that French typography puts between a number and its unit. */
const NO_BREAK_SPACE = String.fromCodePoint(0xa0);

/**
 * Renders the banner with the providers it needs.
 *
 * @param {object} [props] The props of the banner.
 */
function renderBanner(props = { email: 'adam@exemple.fr' }) {
  return render(<EmailConfirmation {...props} />, { wrapper: createAccountWrapper() });
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe('EmailConfirmation', () => {
  it('renders nothing without props', () => {
    const { container } = renderBanner({});

    expect(container.firstChild).toBeNull();
  });

  it.each([[''], [null], [42]])('renders nothing for an address %j', (email) => {
    const { container } = renderBanner({ email });

    expect(container.firstChild).toBeNull();
  });

  it('asks for the confirmation of the address, in a warning banner', () => {
    renderBanner();

    const banner = screen.getByRole('region', { name: 'Confirmez votre adresse e-mail' });
    expect(banner.className).toBe('ec-banner ec-banner--warn email-confirmation');
    expect(banner.querySelector('.email-confirmation__text').textContent).toBe(
      'Un lien vous attend à adam@exemple.fr.'
    );
    expect(screen.getByRole('button', { name: 'Renvoyer' }).disabled).toBe(false);
    expect(screen.getByRole('status').textContent).toBe('');
  });

  it('sends the e-mail again, then waits the minute of the rate limit', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'Date'] });
    const fetchStub = stubAccountApi({ [RESEND_PATH]: { body: { status: true } } });
    renderBanner();

    fireEvent.click(screen.getByRole('button', { name: 'Renvoyer' }));

    await vi.waitFor(() =>
      expect(screen.getByRole('status').textContent).toBe(
        `Lien renvoyé. Nouvel envoi possible dans 60${NO_BREAK_SPACE}s.`
      )
    );
    expect(screen.getByRole('button', { name: 'Renvoyer' }).disabled).toBe(true);
    expect(readRequestBody({ fetchStub, path: RESEND_PATH })).toEqual({
      email: 'adam@exemple.fr',
      callbackURL: '/?adresse=confirmee',
    });

    act(() => vi.advanceTimersByTime(60_000));
    expect(screen.getByRole('status').textContent).toBe('Lien renvoyé.');
    expect(screen.getByRole('button', { name: 'Renvoyer' }).disabled).toBe(false);
  });

  it('waits for the server with « Envoi… », disabled', async () => {
    stubAccountApi({ [RESEND_PATH]: () => new Promise(() => {}) });
    renderBanner();

    fireEvent.click(screen.getByRole('button', { name: 'Renvoyer' }));

    expect((await screen.findByRole('button', { name: 'Envoi…' })).disabled).toBe(true);
  });

  it('says why the e-mail was not sent, and lets the player try again', async () => {
    stubAccountApi({
      [RESEND_PATH]: { status: 429, body: {}, headers: { 'X-Retry-After': '30' } },
    });
    renderBanner();

    fireEvent.click(screen.getByRole('button', { name: 'Renvoyer' }));

    expect((await screen.findByRole('alert')).textContent).toBe(
      `Trop d’essais. Réessayez dans 1${NO_BREAK_SPACE}minute.`
    );
    expect(screen.getByRole('status').textContent).toBe('');
    expect(screen.getByRole('button', { name: 'Renvoyer' }).disabled).toBe(false);
  });

  it('keeps the reason of a failure until the next answer, then puts it back in place', async () => {
    const api = stubHeldAccountApi(RESEND_PATH);
    renderBanner();
    fireEvent.click(screen.getByRole('button', { name: 'Renvoyer' }));
    await api.answer({ status: 500 });
    const alert = await screen.findByRole('alert');

    fireEvent.click(screen.getByRole('button', { name: 'Renvoyer' }));
    await screen.findByRole('button', { name: 'Envoi…' });
    expect(screen.getByRole('alert')).toBe(alert);

    await api.answer({ status: 500 });
    await screen.findByRole('button', { name: 'Renvoyer' });
    expect(screen.getByRole('alert')).not.toBe(alert);
    expect(screen.getByRole('alert').textContent).toBe(alert.textContent);
  });

  it('replaces the reason of a failure with that of the next one, then with the success', async () => {
    const api = stubHeldAccountApi(RESEND_PATH);
    renderBanner();
    fireEvent.click(screen.getByRole('button', { name: 'Renvoyer' }));
    await api.answer({ status: 500 });
    expect((await screen.findByRole('alert')).textContent).toBe(
      'Le serveur ne répond pas. Réessayez dans un instant.'
    );

    fireEvent.click(screen.getByRole('button', { name: 'Renvoyer' }));
    await api.answer({ status: 429, headers: { 'X-Retry-After': '30' } });
    await vi.waitFor(() =>
      expect(screen.getByRole('alert').textContent).toBe(
        `Trop d’essais. Réessayez dans 1${NO_BREAK_SPACE}minute.`
      )
    );

    fireEvent.click(screen.getByRole('button', { name: 'Renvoyer' }));
    await api.answer({ body: { status: true } });
    await vi.waitFor(() =>
      expect(screen.getByRole('status').textContent).toContain('Lien renvoyé.')
    );
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
