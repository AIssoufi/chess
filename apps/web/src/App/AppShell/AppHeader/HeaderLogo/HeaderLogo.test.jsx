import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { HeaderLogo } from './HeaderLogo.jsx';

/** The link of the logo, found by its label. */
function getLogoLink() {
  return screen.getByRole('link', { name: 'Échecs, accueil' });
}

describe('HeaderLogo', () => {
  it('renders without props, as a link to the home screen', () => {
    render(<HeaderLogo />, { wrapper: MemoryRouter });

    expect(getLogoLink().getAttribute('href')).toBe('/');
  });

  it('leads home from a screen below the root too', () => {
    render(
      <MemoryRouter initialEntries={['/partie/locale']}>
        <HeaderLogo />
      </MemoryRouter>
    );

    expect(getLogoLink().getAttribute('href')).toBe('/');
  });

  it('shows the word of the logo after its mark', () => {
    render(<HeaderLogo />, { wrapper: MemoryRouter });

    expect(getLogoLink().textContent).toBe('Échecs');
    expect(getLogoLink().lastElementChild.className).toBe('header-logo__word');
  });

  it('draws the mark in ivory, sage, sage and brass, hidden from screen readers', () => {
    render(<HeaderLogo />, { wrapper: MemoryRouter });

    const mark = getLogoLink().firstElementChild;
    expect(mark.getAttribute('aria-hidden')).toBe('true');
    expect(mark.className).toBe('logo-mark');
    expect([...mark.children].map((square) => square.className)).toEqual([
      'logo-mark__square logo-mark__square--ivory',
      'logo-mark__square logo-mark__square--sage',
      'logo-mark__square logo-mark__square--sage',
      'logo-mark__square logo-mark__square--brass',
    ]);
  });
});
