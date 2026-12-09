import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { PrivacySection } from './PrivacySection.jsx';

/**
 * Renders a section under a router, for its links.
 *
 * @param {import('./PrivacySection.jsx').PrivacySectionProps} [props] The props of the section.
 * @returns {HTMLElement} The section.
 */
function renderSection(props = {}) {
  const { container } = render(
    <MemoryRouter>
      <PrivacySection {...props} />
    </MemoryRouter>
  );
  return container.querySelector('section');
}

/**
 * Reads the texts of the paragraphs of a section.
 *
 * @param {HTMLElement} section The section.
 */
function readParagraphs(section) {
  return [...section.querySelectorAll('p')].map((paragraph) => paragraph.textContent);
}

describe('PrivacySection', () => {
  it('renders without props, as an empty section under an empty heading', () => {
    const section = renderSection();

    expect(section.className).toBe('privacy-section');
    expect(section.hasAttribute('id')).toBe(false);
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('');
    expect(readParagraphs(section)).toEqual([]);
  });

  it('is a region named by its heading, which an address reaches by its id', () => {
    renderSection({
      id: 'cookies',
      title: 'Cookies',
      paragraphs: [['Sans compte, aucun cookie.']],
    });

    const section = screen.getByRole('region', { name: 'Cookies' });
    expect(section.getAttribute('id')).toBe('cookies');
    expect(screen.getByRole('heading', { level: 2 }).className).toBe('privacy-section__title');
  });

  it('shows its paragraphs in order, a lone string as a paragraph too', () => {
    const section = renderSection({
      title: 'Sans compte',
      paragraphs: [['Rien ne quitte votre appareil.'], 'Le navigateur garde une copie du site.'],
    });

    expect(readParagraphs(section)).toEqual([
      'Rien ne quitte votre appareil.',
      'Le navigateur garde une copie du site.',
    ]);
    for (const paragraph of section.querySelectorAll('p')) {
      expect(paragraph.className).toBe('privacy-section__text');
    }
  });

  it('puts the links inside their sentence, with the class of the links of the policy', () => {
    const section = renderSection({
      title: 'Vos droits',
      paragraphs: [
        [
          'Depuis les ',
          { text: 'Paramètres', to: '/parametres' },
          ', ou à ',
          { text: 'contact@issoufi.fr', href: 'mailto:contact@issoufi.fr' },
          '.',
        ],
      ],
    });

    expect(readParagraphs(section)).toEqual(['Depuis les Paramètres, ou à contact@issoufi.fr.']);
    const links = screen.getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/parametres',
      'mailto:contact@issoufi.fr',
    ]);
    for (const link of links) expect(link.className).toBe('privacy-section__link');
  });

  it.each([
    ['undefined', undefined],
    ['null', null],
    ['a string', 'Rien ne quitte votre appareil.'],
    ['an object', { 0: ['Rien'] }],
  ])('shows no paragraph for a list of paragraphs that is %s', (_case, paragraphs) => {
    expect(readParagraphs(renderSection({ title: 'Sans compte', paragraphs }))).toEqual([]);
  });

  it('shows an empty paragraph for a paragraph of no known form, and skips the bad pieces', () => {
    const section = renderSection({
      title: 'Cookies',
      paragraphs: [null, ['Aucun cookie', 42, { to: '/parametres' }, '.']],
    });

    expect(readParagraphs(section)).toEqual(['', 'Aucun cookie.']);
    expect(screen.queryByRole('link')).toBeNull();
  });
});
