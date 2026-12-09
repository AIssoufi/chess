import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SignInPitch } from './SignInPitch.jsx';

describe('SignInPitch', () => {
  it('heads the screen with « Chaque partie compte. » and its lead', () => {
    render(<SignInPitch />);

    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading.textContent).toBe('Chaque partie compte.');
    expect(screen.getByRole('region', { name: 'Chaque partie compte.' })).not.toBeNull();
    expect(screen.getByText(/^Un compte gratuit pour garder votre historique/).textContent).toBe(
      'Un compte gratuit pour garder votre historique, gagner des points Elo et grimper au classement.'
    );
  });

  it('lists the four advantages of an account, each with its hidden icon', () => {
    render(<SignInPitch />);

    const list = screen.getByRole('list', { name: 'Ce que garde un compte' });
    const items = within(list).getAllByRole('listitem');
    expect(
      items.map((item) => item.querySelector('.sign-in-pitch__perk-title').textContent)
    ).toEqual(['Historique complet', 'Classement Elo', 'Amis et défis', 'Pseudo réservé']);
    expect(items[1].querySelector('.sign-in-pitch__perk-detail').textContent).toBe(
      'Un classement par cadence\u00a0: bullet, blitz, rapide, classique.'
    );
    for (const item of items) {
      expect(item.querySelector('.sign-in-pitch__icon').getAttribute('aria-hidden')).toBe('true');
      expect(item.querySelector('svg path').getAttribute('d')).not.toBe('');
    }
  });
});
