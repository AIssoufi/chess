import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { NotFound } from './NotFound.jsx';

/** Reads the texts of the main landmark, its paragraphs and its heading, in document order. */
function readMessage() {
  return [...screen.getByRole('main').querySelectorAll('p, h1')].map(
    (element) => element.textContent
  );
}

describe('NotFound', () => {
  it('shows the « Erreur 404 » label above the heading', () => {
    render(<NotFound />, { wrapper: MemoryRouter });

    expect(readMessage().slice(0, 2)).toEqual(['Erreur 404', 'Cette page est introuvable']);
  });

  it('heads the screen with the only heading of the page', () => {
    render(<NotFound />, { wrapper: MemoryRouter });

    expect(screen.getAllByRole('heading')).toHaveLength(1);
    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      'Cette page est introuvable'
    );
  });

  it('tells that the page does not exist, with a no-break space before the colon', () => {
    render(<NotFound />, { wrapper: MemoryRouter });

    expect(readMessage()).toHaveLength(3);
    expect(readMessage()[2]).toBe(
      "Cette case n'existe pas sur l'échiquier\u00a0: l'adresse est peut-être mal écrite, ou la " +
        'page a été déplacée.'
    );
  });

  it('draws the lost knight first, hidden from assistive technologies', () => {
    render(<NotFound />, { wrapper: MemoryRouter });

    const picture = screen.getByRole('main').firstElementChild;
    expect(picture.classList.contains('lost-knight')).toBe(true);
    expect(picture.getAttribute('aria-hidden')).toBe('true');
  });

  it('offers two links, back to the home screen, then to a game on one screen', () => {
    render(<NotFound />, { wrapper: MemoryRouter });

    const links = screen
      .getAllByRole('link')
      .map((link) => [link.textContent, link.getAttribute('href')]);
    expect(links).toEqual([
      ["Retour à l'accueil", '/'],
      ['Nouvelle partie', '/partie/locale'],
    ]);
  });

  it('shows the links as the large primary and secondary buttons of the design system', () => {
    render(<NotFound />, { wrapper: MemoryRouter });

    const backHome = screen.getByRole('link', { name: "Retour à l'accueil" });
    const newGame = screen.getByRole('link', { name: 'Nouvelle partie' });
    expect([...backHome.classList]).toEqual(['ec-btn', 'ec-btn--primary', 'ec-btn--lg']);
    expect([...newGame.classList]).toEqual(['ec-btn', 'ec-btn--secondary', 'ec-btn--lg']);
  });

  it('names the document after the screen', () => {
    render(<NotFound />, { wrapper: MemoryRouter });

    expect(document.title).toBe("Page introuvable · Jeu d'échecs");
  });
});
