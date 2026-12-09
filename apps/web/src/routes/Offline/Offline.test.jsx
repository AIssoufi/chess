import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Offline } from './Offline.jsx';

/** Reads the texts of the message of the screen: its pill, its heading and its sentence. */
function readMessage() {
  return [...screen.getByRole('main').querySelectorAll('.offline__message > *')].map(
    (element) => element.textContent
  );
}

describe('Offline', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('shows the « Hors ligne » pill, the heading and a sentence without an online game', () => {
    render(<Offline />, { wrapper: MemoryRouter });

    expect(readMessage()).toEqual([
      'Hors ligne',
      'Pas de connexion internet',
      'Impossible de joindre le serveur pour l’instant.',
    ]);
    expect(screen.getByRole('main').textContent).not.toMatch(/en ligne reprendra|pendule/);
  });

  it('heads the screen with one level 1 heading, and its ways to play with a level 2 one', () => {
    render(<Offline />, { wrapper: MemoryRouter });

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Pas de connexion internet');
    const caption = screen.getByRole('heading', { level: 2 });
    expect(caption.textContent).toBe('Disponible sans internet');
    expect(screen.getByRole('region', { name: 'Disponible sans internet' })).toBeDefined();
  });

  it('names its document « Hors ligne »', () => {
    render(<Offline />, { wrapper: MemoryRouter });

    expect(document.title).toBe("Pas de connexion · Jeu d'échecs");
  });

  it('draws the picture, then the tile of a phone, both hidden from assistive technologies', () => {
    render(<Offline />, { wrapper: MemoryRouter });

    const [picture, tile] = screen.getByRole('main').children;
    expect(picture.classList.contains('offline-picture')).toBe(true);
    expect(picture.getAttribute('aria-hidden')).toBe('true');
    expect(tile.classList.contains('offline__tile')).toBe(true);
    expect(tile.getAttribute('aria-hidden')).toBe('true');
    expect(tile.querySelector('svg.no-network-icon').getAttribute('width')).toBe('34');
  });

  it('offers « Réessayer » as the large primary button of the design system', () => {
    render(<Offline />, { wrapper: MemoryRouter });

    const retry = screen.getByRole('button', { name: 'Réessayer' });
    expect(retry.getAttribute('type')).toBe('button');
    expect(retry.className).toBe('ec-btn ec-btn--primary ec-btn--lg');
  });

  it('tries again with what it is given', () => {
    const onRetry = vi.fn();
    render(<Offline onRetry={onRetry} />, { wrapper: MemoryRouter });

    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }));

    expect(onRetry).toHaveBeenCalledOnce();
  });

  it('loads the page again by default', () => {
    const reload = vi.fn();
    vi.stubGlobal('location', { reload });
    render(<Offline />, { wrapper: MemoryRouter });

    fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }));

    expect(reload).toHaveBeenCalledOnce();
  });

  it.each([
    ['null', null],
    ['a string', 'reload'],
  ])('does nothing on « Réessayer » with an onRetry that is %s', (_, onRetry) => {
    render(<Offline onRetry={onRetry} />, { wrapper: MemoryRouter });

    expect(() => fireEvent.click(screen.getByRole('button', { name: 'Réessayer' }))).not.toThrow();
  });

  it('leads to the local game, then to the settings of the computer, as cards', () => {
    render(<Offline />, { wrapper: MemoryRouter });

    const links = screen.getAllByRole('link').map((link) => ({
      href: link.getAttribute('href'),
      texts: [...link.children].map((child) => child.textContent),
      isCard: link.classList.contains('ec-card'),
    }));
    expect(links).toEqual([
      {
        href: '/partie/locale',
        texts: [
          'Jouer à deux sur cet écran',
          'La partie locale fonctionne entièrement hors ligne.',
        ],
        isCard: true,
      },
      {
        href: '/ordinateur',
        texts: [
          'Jouer contre l’ordinateur',
          'Le moteur tourne dans votre navigateur, sans serveur.',
        ],
        isCard: true,
      },
    ]);
  });

  it('lists its two ways to play', () => {
    render(<Offline />, { wrapper: MemoryRouter });

    const region = screen.getByRole('region', { name: 'Disponible sans internet' });
    expect(region.querySelectorAll('ul > li > a')).toHaveLength(2);
  });
});
