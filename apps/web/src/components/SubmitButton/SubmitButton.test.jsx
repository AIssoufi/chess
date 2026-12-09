import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SubmitButton } from './SubmitButton.jsx';

describe('SubmitButton', () => {
  it('renders an empty large submit button without props', () => {
    render(<SubmitButton />);

    const button = screen.getByRole('button');
    expect(button.type).toBe('submit');
    expect(button.textContent).toBe('');
    expect(button.className).toBe('ec-btn ec-btn--primary ec-btn--lg submit-button');
    expect(button.disabled).toBe(false);
  });

  it('says its action', () => {
    render(<SubmitButton label="Se connecter" pendingLabel="Connexion…" />);

    const button = screen.getByRole('button', { name: 'Se connecter' });
    expect(button.hasAttribute('aria-busy')).toBe(false);
    expect(button.querySelector('.submit-button__spinner')).toBeNull();
  });

  it('turns busy and disabled while the server answers, with its spinner', () => {
    render(<SubmitButton label="Se connecter" pendingLabel="Connexion…" isPending />);

    const button = screen.getByRole('button', { name: 'Connexion…' });
    expect(button.disabled).toBe(true);
    expect(button.getAttribute('aria-busy')).toBe('true');
    expect(button.querySelector('.submit-button__spinner').getAttribute('aria-hidden')).toBe(
      'true'
    );
  });

  it('keeps its label while pending without a label of its own', () => {
    render(<SubmitButton label="Enregistrer" isPending />);

    expect(screen.getByRole('button', { name: 'Enregistrer' }).disabled).toBe(true);
  });

  it('stays enabled for a pending value that is not true', () => {
    render(<SubmitButton label="Envoyer" isPending="yes" />);

    expect(screen.getByRole('button', { name: 'Envoyer' }).disabled).toBe(false);
  });

  it('takes the height of a dialog button when it is not large', () => {
    render(<SubmitButton label="Envoyer le lien" isLarge={false} />);

    expect(screen.getByRole('button').className).toBe('ec-btn ec-btn--primary submit-button');
  });
});
