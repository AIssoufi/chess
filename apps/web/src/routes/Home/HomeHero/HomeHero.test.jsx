import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { HomeHero } from './HomeHero.jsx';

/** The space that French typography puts before a colon, which no line break may split. */
const NO_BREAK_SPACE = String.fromCodePoint(0xa0);

/** Renders the hero on the home route, with a screen on the path of the local game. */
function renderHero() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<HomeHero />} />
        <Route path="/partie/locale" element={<h1>Partie locale</h1>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('HomeHero', () => {
  it('heads the page with the title of the mockup', () => {
    renderHero();

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      'Jouez aux échecs. Ici, à distance ou contre la machine.'
    );
  });

  it('opens the local game with "Jouer maintenant"', () => {
    renderHero();

    fireEvent.click(screen.getByRole('link', { name: 'Jouer maintenant' }));

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Partie locale');
  });

  it('keeps "Créer un compte" disabled until the accounts come', () => {
    renderHero();

    expect(screen.getByRole('button', { name: 'Créer un compte (bientôt)' }).disabled).toBe(true);
  });

  it('holds the lead of each width, for CSS to show one of them', () => {
    const { container } = renderHero();

    expect(container.querySelector('.home-hero__lead.home-wide-only').textContent).toMatch(
      /^Une partie à deux sur le même écran/
    );
    expect(container.querySelector('.home-hero__lead.home-narrow-only').textContent).toMatch(
      /^Sur le même écran, avec un ami par lien/
    );
  });

  it('puts a no-break space before the colon of the line on the rules', () => {
    const { container } = renderHero();

    const rules = container.querySelector('.home-hero__rules').textContent;

    expect(rules).toBe(
      `Roque, prise en passant, promotion, pat et nulles${NO_BREAK_SPACE}: ` +
        'toutes les règles officielles.'
    );
  });

  it('shows the board of the hero', () => {
    renderHero();

    expect(screen.getByRole('img', { name: /^Échiquier/ })).not.toBeNull();
  });
});
