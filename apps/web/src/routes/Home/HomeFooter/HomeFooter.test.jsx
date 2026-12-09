import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { HomeFooter } from './HomeFooter.jsx';

/** The name of the link to the code of the site, which says that it opens a new tab. */
const SOURCE_CODE_LINK_NAME = 'Code source sur GitHub (nouvel onglet)';

/** Renders the footer on the home, with the privacy policy on its path. */
function renderFooter() {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<HomeFooter />} />
        <Route path="/confidentialite" element={<h1>Politique de confidentialité</h1>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('HomeFooter', () => {
  it('renders without props, as the footer landmark of the page', () => {
    renderFooter();

    expect(screen.getByRole('contentinfo').classList.contains('home-footer')).toBe(true);
  });

  it('writes one line of the links, parted by a dot that screen readers skip', () => {
    renderFooter();

    const line = screen.getByRole('contentinfo').querySelector('p');
    const separator = line.querySelector('[aria-hidden="true"]');

    expect(line.textContent).toBe(
      'Politique de confidentialité\u00a0·Code source sur GitHub (nouvel onglet)'
    );
    expect(separator.textContent).toBe('\u00a0·');
    expect(screen.getAllByRole('link').map(({ textContent }) => textContent)).toEqual([
      'Politique de confidentialité',
      'Code source sur GitHub (nouvel onglet)',
    ]);
  });

  it('keeps the dot with the first link, so that the line wraps between the links', () => {
    renderFooter();

    const [privacyLink, sourceCodeLink] = screen.getAllByRole('link');

    expect(privacyLink.parentElement.textContent).toBe('Politique de confidentialité\u00a0·');
    expect(sourceCodeLink.parentElement.classList.contains('home-footer__links')).toBe(true);
  });

  it('leads to the privacy policy', () => {
    renderFooter();

    fireEvent.click(screen.getByRole('link', { name: 'Politique de confidentialité' }));

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      'Politique de confidentialité'
    );
  });

  it('opens the repository of the site in a new tab, which gets no hold on the page', () => {
    renderFooter();

    const link = screen.getByRole('link', { name: SOURCE_CODE_LINK_NAME });

    expect(link.getAttribute('href')).toBe('https://github.com/AIssoufi/chess');
    expect(link.getAttribute('target')).toBe('_blank');
    expect(link.getAttribute('rel').split(' ')).toEqual(['noopener', 'noreferrer']);
  });

  it('shows the name of the repository link, and hides the new tab from the screen only', () => {
    renderFooter();

    const hint = screen.getByText('(nouvel onglet)', { exact: false });

    expect(hint.classList.contains('visually-hidden')).toBe(true);
    expect(hint.textContent).toBe(' (nouvel onglet)');
  });

  it('styles both links as the brass links of the mockup', () => {
    renderFooter();

    for (const link of screen.getAllByRole('link')) {
      expect([...link.classList], link.textContent).toEqual(['home-footer__link']);
    }
  });
});
