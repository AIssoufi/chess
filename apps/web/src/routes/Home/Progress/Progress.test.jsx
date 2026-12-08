import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { Progress } from './Progress.jsx';

/** Renders the section inside a router, for its button. */
function renderProgress() {
  return render(
    <MemoryRouter>
      <Progress />
    </MemoryRouter>
  );
}

describe('Progress', () => {
  it('names the section after its heading', () => {
    renderProgress();

    expect(screen.getByRole('region', { name: 'Suivez votre progression' })).not.toBeNull();
  });

  it('lists what a free account keeps', () => {
    renderProgress();

    expect(screen.getAllByRole('listitem').map(({ textContent }) => textContent)).toEqual([
      'Victoires, défaites et nulles par cadence',
      'Classement Elo et rang parmi les joueurs',
      'Revoir et partager chaque partie, coup par coup',
    ]);
  });

  it('keeps "Créer un compte gratuit" disabled until the accounts come', () => {
    renderProgress();

    expect(screen.getByRole('button', { name: 'Créer un compte gratuit (bientôt)' }).disabled).toBe(
      true
    );
  });

  it('shows a sample profile beside the text', () => {
    renderProgress();

    expect(screen.getByRole('group', { name: 'Aperçu du profil' })).not.toBeNull();
  });
});
