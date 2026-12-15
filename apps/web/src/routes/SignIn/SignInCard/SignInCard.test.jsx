import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createAccountWrapper, stubAccountApi } from '../../../account/test-utils.js';
import { SignInCard } from './SignInCard.jsx';

/**
 * Renders the card with the providers it needs.
 *
 * @param {object} [props] The props of the card.
 */
function renderCard(props = {}) {
  return render(<SignInCard {...props} />, { wrapper: createAccountWrapper() });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('SignInCard', () => {
  it('shows the sign-in without props, and keeps the sign-up hidden', () => {
    renderCard();

    expect(screen.getByRole('region', { name: 'Connexion ou inscription' })).not.toBeNull();
    expect(screen.getByRole('tab', { selected: true }).textContent).toBe('Se connecter');
    const panel = screen.getByRole('tabpanel');
    expect(panel.getAttribute('aria-labelledby')).toBe(
      screen.getByRole('tab', { name: 'Se connecter' }).id
    );
    expect(screen.getByRole('button', { name: 'Se connecter' })).not.toBeNull();
    expect(screen.queryByRole('button', { name: 'Créer mon compte' })).toBeNull();
  });

  it('shows the sign-up on its tab', () => {
    renderCard({ tab: 'inscription' });

    expect(screen.getByRole('tab', { selected: true }).textContent).toBe('Créer un compte');
    expect(screen.getByRole('button', { name: 'Créer mon compte' })).not.toBeNull();
    expect(screen.queryByRole('button', { name: 'Se connecter' })).toBeNull();
  });

  it('shows the sign-in for an unknown tab', () => {
    renderCard({ tab: 'profil' });

    expect(screen.getByRole('tab', { selected: true }).textContent).toBe('Se connecter');
  });

  it('gives the tab that the player selects', () => {
    const onTabChange = vi.fn();
    renderCard({ onTabChange });

    fireEvent.click(screen.getByRole('tab', { name: 'Créer un compte' }));

    expect(onTabChange).toHaveBeenCalledWith('inscription');
  });

  it('keeps what was typed in a form while the other one shows', () => {
    const { rerender } = renderCard();
    fireEvent.change(screen.getByRole('textbox', { name: 'Adresse e-mail' }), {
      target: { value: 'adam@exemple.fr' },
    });

    rerender(<SignInCard tab="inscription" />);
    rerender(<SignInCard tab="connexion" />);

    expect(screen.getByRole('textbox', { name: 'Adresse e-mail' }).value).toBe('adam@exemple.fr');
  });

  it('starts the sign-in again with a new initial address', () => {
    const { rerender } = renderCard();
    const getSignIn = () => within(screen.getByRole('tabpanel'));
    fireEvent.change(getSignIn().getByLabelText('Mot de passe'), {
      target: { value: 'ancien2026' },
    });

    rerender(<SignInCard initialEmail="adam@exemple.fr" />);

    expect(getSignIn().getByRole('textbox', { name: 'Adresse e-mail' }).value).toBe(
      'adam@exemple.fr'
    );
    expect(getSignIn().getByLabelText('Mot de passe').value).toBe('');
  });

  it('shows its notice above the sign-in, and passes on « Mot de passe oublié »', () => {
    const onForgotPassword = vi.fn();
    renderCard({ notice: <p role="status">Mot de passe enregistré.</p>, onForgotPassword });

    fireEvent.click(screen.getByRole('button', { name: /Mot de passe oublié/ }));

    expect(screen.getByRole('status').textContent).toBe('Mot de passe enregistré.');
    expect(onForgotPassword).toHaveBeenCalledWith('');
  });

  it('says that a sign-up started a session, as a sign-in does', async () => {
    stubAccountApi({ '/api/auth/sign-up/email': { body: {} } });
    const onSignedIn = vi.fn();
    renderCard({ tab: 'inscription', onSignedIn });

    fireEvent.change(screen.getByRole('textbox', { name: 'Pseudo' }), {
      target: { value: 'Issoufi' },
    });
    fireEvent.change(screen.getByRole('textbox', { name: 'Adresse e-mail' }), {
      target: { value: 'adam@exemple.fr' },
    });
    fireEvent.change(within(screen.getByRole('tabpanel')).getByLabelText('Mot de passe'), {
      target: { value: 'echecs2026' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Créer mon compte' }));

    await vi.waitFor(() => expect(onSignedIn).toHaveBeenCalled());
  });

  it('leads home with « Continuer sans compte »', () => {
    renderCard();

    expect(screen.getByRole('link', { name: 'Continuer sans compte' }).getAttribute('href')).toBe(
      '/'
    );
  });

  it('shows neither Google nor GitHub, which come with their own step', () => {
    renderCard();

    expect(screen.queryByText(/Google|GitHub|ou avec votre e-mail/)).toBeNull();
  });
});
