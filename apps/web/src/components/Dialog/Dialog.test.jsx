import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { Dialog } from './Dialog.jsx';

describe('Dialog', () => {
  it('renders a modal window without props', () => {
    render(<Dialog />);

    const dialog = screen.getByRole('dialog');
    expect(dialog.getAttribute('aria-modal')).toBe('true');
    expect(dialog.hasAttribute('aria-describedby')).toBe(false);
  });

  it('is named by its title, described by its sentence, and shows its icon and content', () => {
    render(
      <Dialog
        title="Mot de passe oublié"
        description="Indiquez l’adresse de votre compte."
        icon={<span data-testid="icon" />}
      >
        <button type="button">Envoyer le lien</button>
      </Dialog>
    );

    const dialog = screen.getByRole('dialog', { name: 'Mot de passe oublié' });
    expect(document.getElementById(dialog.getAttribute('aria-describedby')).textContent).toBe(
      'Indiquez l’adresse de votre compte.'
    );
    expect(screen.getByTestId('icon')).not.toBeNull();
    expect(screen.getByRole('button', { name: 'Envoyer le lien' })).not.toBeNull();
  });

  it('moves the focus to its first control', () => {
    render(
      <Dialog title="Mot de passe oublié">
        <input aria-label="Adresse e-mail" />
      </Dialog>
    );

    expect(document.activeElement).toBe(screen.getByRole('textbox', { name: 'Adresse e-mail' }));
  });

  it('closes with Escape and with a press on the scrim, not inside the window', () => {
    const onClose = vi.fn();
    const { container } = render(<Dialog title="Mot de passe oublié" onClose={onClose} />);
    const dialog = screen.getByRole('dialog');

    fireEvent.click(dialog);
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.click(container.querySelector('.dialog'));
    fireEvent.keyDown(dialog, { key: 'Escape' });
    expect(onClose).toHaveBeenCalledTimes(2);
  });

  it('takes a press on the scrim without a callback', () => {
    const { container } = render(<Dialog title="Mot de passe oublié" />);

    expect(() => fireEvent.click(container.querySelector('.dialog'))).not.toThrow();
  });

  it('opens as a sheet on a phone, with the same title, sentence and content', () => {
    const onClose = vi.fn();
    render(
      <Dialog
        title="Vérifiez vos e-mails"
        description="Un lien vous attend."
        isSheet
        onClose={onClose}
        icon={<span data-testid="icon" />}
      >
        <p>Rien reçu ?</p>
      </Dialog>
    );

    const sheet = screen.getByRole('dialog', { name: 'Vérifiez vos e-mails' });
    expect(document.getElementById(sheet.getAttribute('aria-describedby')).textContent).toBe(
      'Un lien vous attend.'
    );
    expect(screen.getByTestId('icon')).not.toBeNull();
    expect(screen.getByText('Rien reçu ?')).not.toBeNull();
    fireEvent.keyDown(sheet, { key: 'Escape' });
    expect(onClose).toHaveBeenCalled();
  });

  it('describes a sheet by nothing without a sentence', () => {
    render(<Dialog title="Choisir un nouveau mot de passe" isSheet />);

    expect(screen.getByRole('dialog').hasAttribute('aria-describedby')).toBe(false);
  });
});
