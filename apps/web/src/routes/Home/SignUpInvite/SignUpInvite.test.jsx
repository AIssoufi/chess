import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { SignUpInvite } from './SignUpInvite.jsx';

/** Renders the section inside a router, for its button. */
function renderSignUpInvite() {
  return render(
    <MemoryRouter>
      <SignUpInvite />
    </MemoryRouter>
  );
}

describe('SignUpInvite', () => {
  it('names the section after its heading, and says what an account gives today', () => {
    renderSignUpInvite();

    const section = screen.getByRole('region', { name: 'Choisissez votre pseudo' });
    expect(section.querySelector('p').textContent).toBe(
      'Un compte gratuit vous réserve un pseudo.'
    );
  });

  it('leads "Créer un compte gratuit" to the sign-up', () => {
    renderSignUpInvite();

    expect(screen.getByRole('link', { name: 'Créer un compte gratuit' }).getAttribute('href')).toBe(
      '/connexion?onglet=inscription'
    );
  });
});
