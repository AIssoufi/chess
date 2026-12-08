import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { NotFound } from './NotFound.jsx';

describe('NotFound', () => {
  it('tells that the page does not exist, with a no-break space before the colon', () => {
    render(<NotFound />, { wrapper: MemoryRouter });

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Page introuvable');
    expect(screen.getByRole('main').querySelector('p').textContent).toBe(
      "Cette case n'existe pas sur l'échiquier\u00a0: l'adresse est peut-être mal écrite, ou la " +
        'page a été déplacée.'
    );
  });

  it('links back to the home screen', () => {
    render(<NotFound />, { wrapper: MemoryRouter });

    expect(screen.getByRole('link', { name: "Retour à l'accueil" }).getAttribute('href')).toBe('/');
  });

  it('shows the link back home as the primary button of the design system', () => {
    render(<NotFound />, { wrapper: MemoryRouter });

    const link = screen.getByRole('link', { name: "Retour à l'accueil" });
    expect([...link.classList]).toEqual(['ec-btn', 'ec-btn--primary']);
  });

  it('names the document after the screen', () => {
    render(<NotFound />, { wrapper: MemoryRouter });

    expect(document.title).toBe("Page introuvable · Jeu d'échecs");
  });
});
