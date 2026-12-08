import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { QuickGame } from './QuickGame.jsx';

/** Renders the quick game inside a router, for its button. */
function renderQuickGame() {
  return render(
    <MemoryRouter>
      <QuickGame />
    </MemoryRouter>
  );
}

describe('QuickGame', () => {
  it('names the section after its heading', () => {
    renderQuickGame();

    expect(screen.getByRole('region', { name: 'Partie rapide en ligne' })).not.toBeNull();
  });

  it('chooses Blitz first, as the mockup does', () => {
    renderQuickGame();

    expect(screen.getByRole('radio', { checked: true }).textContent).toBe('3+2 Blitz');
  });

  it('keeps the time control that a click chooses', () => {
    renderQuickGame();

    fireEvent.click(screen.getByRole('radio', { name: '∞ Sans limite' }));

    expect(screen.getByRole('radio', { checked: true }).textContent).toBe('∞ Sans limite');
  });

  it('keeps "Trouver un adversaire" disabled until the lobby comes', () => {
    renderQuickGame();

    const button = screen.getByRole('button', { name: 'Trouver un adversaire (bientôt)' });
    expect(button.disabled).toBe(true);
    expect(button.className).toBe('ec-btn ec-btn--primary ec-btn--lg home-quick__action');
  });
});
