import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { PlayModes } from './PlayModes.jsx';

/** Renders the section on the home route, with a screen on each path of its cards. */
function renderModes() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<PlayModes />} />
        <Route path="/partie/locale" element={<h1>Partie locale</h1>} />
        <Route path="/ordinateur" element={<h1>Réglages contre l&apos;ordinateur</h1>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('PlayModes', () => {
  it('names the section after its heading', () => {
    renderModes();

    expect(screen.getByRole('region', { name: 'Choisissez votre façon de jouer' })).not.toBeNull();
  });

  it('shows the three ways to play, in the order of the mockup', () => {
    renderModes();

    expect(
      screen.getAllByRole('heading', { level: 3 }).map(({ textContent }) => textContent)
    ).toEqual(['Même écran', 'En ligne', 'Contre l’ordinateur']);
  });

  it.each([
    ['Lancer une partie locale', 'Partie locale'],
    ['Défier l’ordinateur', "Réglages contre l'ordinateur"],
  ])('opens the screen of its mode with "%s"', (name, title) => {
    renderModes();

    fireEvent.click(screen.getByRole('link', { name }));

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(title);
  });

  it('keeps the lobby disabled until online play comes', () => {
    renderModes();

    expect(screen.getByRole('button', { name: 'Ouvrir le salon (bientôt)' }).disabled).toBe(true);
  });
});
