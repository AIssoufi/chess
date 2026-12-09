import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { FormBanner } from './FormBanner.jsx';

describe('FormBanner', () => {
  it('renders nothing without a message', () => {
    const { container } = render(<FormBanner />);

    expect(container.firstChild).toBeNull();
  });

  it.each([[''], [null]])('renders nothing for a message %j', (message) => {
    const { container } = render(<FormBanner>{message}</FormBanner>);

    expect(container.firstChild).toBeNull();
  });

  it('announces an error at once, in coral', () => {
    render(<FormBanner>Adresse e-mail ou mot de passe incorrect.</FormBanner>);

    const banner = screen.getByRole('alert');
    expect(banner.textContent).toBe('Adresse e-mail ou mot de passe incorrect.');
    expect(banner.className).toBe('ec-banner ec-banner--error form-banner');
    expect(banner.querySelector('svg').getAttribute('class')).toBe('form-banner__icon');
  });

  it('announces a confirmation politely, in sage', () => {
    render(<FormBanner tone="ok">Mot de passe enregistré.</FormBanner>);

    const banner = screen.getByRole('status');
    expect(banner.textContent).toBe('Mot de passe enregistré.');
    expect(banner.className).toBe('ec-banner ec-banner--ok form-banner');
    expect(banner.querySelector('svg').getAttribute('class')).toBe(
      'form-banner__icon form-banner__icon--ok'
    );
  });

  it('shows an unknown tone as an error', () => {
    render(<FormBanner tone="info">Message.</FormBanner>);

    expect(screen.getByRole('alert')).not.toBeNull();
  });
});
