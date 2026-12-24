import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { HomeHero } from './HomeHero.jsx';

/** The space that French typography puts before a colon, which no line break may split. */
const NO_BREAK_SPACE = String.fromCodePoint(0xa0);

/**
 * Renders the hero on the home route, with a screen on the path of the local game.
 *
 * @param {object} [props] The props of the hero.
 */
function renderHero(props = {}) {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<HomeHero {...props} />} />
        <Route path="/partie/locale" element={<h1>Partie locale</h1>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('HomeHero', () => {
  it('heads the page with the title of a site without online play', () => {
    renderHero();

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      'Jouez aux échecs. Ici ou contre la machine.'
    );
  });

  it('says in its pill that the site is free and without ads, not that it is open source', () => {
    const { container } = renderHero();

    const pills = [...container.querySelectorAll('.home-hero__pill')];

    expect(pills.map(({ textContent }) => textContent)).toEqual(['Gratuit et sans publicité']);
    expect(container.textContent).not.toMatch(/open[\s-]?source/i);
  });

  it('opens the local game with "Jouer maintenant"', () => {
    renderHero();

    fireEvent.click(screen.getByRole('link', { name: 'Jouer maintenant' }));

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Partie locale');
  });

  it('offers only the local game without props, as to a player signed in', () => {
    renderHero();

    expect(screen.getAllByRole('link').map(({ textContent }) => textContent)).toEqual([
      'Jouer maintenant',
    ]);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.queryByText(/compte/i)).toBeNull();
  });

  it('offers « Créer un compte », which leads to the sign-up, to a visitor', () => {
    renderHero({ showsSignUp: true });

    const links = screen.getAllByRole('link');
    expect(links.map(({ textContent }) => textContent)).toEqual([
      'Jouer maintenant',
      'Créer un compte',
    ]);
    expect(links[1].getAttribute('href')).toBe('/connexion?onglet=inscription');
    expect(links[1].className).toBe('ec-btn ec-btn--secondary ec-btn--lg');
  });

  it('leads with the two ways to play that exist, at every width', () => {
    const { container } = renderHero();

    const leads = [...container.querySelectorAll('.home-hero__lead')];

    expect(leads.map(({ textContent }) => textContent)).toEqual([
      "Une partie à deux sur le même écran, ou l'ordinateur réglé à votre niveau.",
    ]);
    expect(leads[0].classList.contains('home-wide-only')).toBe(false);
    expect(leads[0].classList.contains('home-narrow-only')).toBe(false);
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
