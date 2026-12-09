import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { SettingsNav } from './SettingsNav.jsx';

/** Sections of a screen. */
const SECTIONS = Object.freeze([
  { id: 'apparence', title: 'Apparence' },
  { id: 'jeu', title: 'Plateau et jeu' },
]);

/**
 * Renders the navigation at an address.
 *
 * @param {object} params
 * @param {string} [params.path] The address, fragment included.
 * @param {object[]} [params.sections] The sections given to the navigation.
 */
function renderAt({ path = '/parametres', sections = SECTIONS } = {}) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <SettingsNav sections={sections} />
    </MemoryRouter>
  );
}

/** The names of the links marked as current. */
function getCurrentNames() {
  return screen
    .getAllByRole('link')
    .filter((link) => link.getAttribute('aria-current') === 'true')
    .map((link) => link.textContent);
}

describe('SettingsNav', () => {
  it('renders without props, as an empty navigation of the sections', () => {
    render(<SettingsNav />, { wrapper: MemoryRouter });

    const navigation = screen.getByRole('navigation', { name: 'Sections' });
    expect(navigation.className).toBe('settings-nav');
    expect(navigation.childElementCount).toBe(0);
  });

  it('links to each section by its id, in order', () => {
    renderAt();

    const links = screen.getAllByRole('link');
    expect(links.map((link) => link.textContent)).toEqual(['Apparence', 'Plateau et jeu']);
    expect(links.map((link) => link.getAttribute('href'))).toEqual(['#apparence', '#jeu']);
  });

  it('marks the first section as current without a fragment', () => {
    renderAt();

    expect(getCurrentNames()).toEqual(['Apparence']);
  });

  it('marks the section of the fragment as current', () => {
    renderAt({ path: '/parametres#jeu' });

    expect(getCurrentNames()).toEqual(['Plateau et jeu']);
  });

  it('marks the first section for a fragment that names none', () => {
    renderAt({ path: '/parametres#compte' });

    expect(getCurrentNames()).toEqual(['Apparence']);
  });
});
