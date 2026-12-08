import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { SettingsLink } from './SettingsLink.jsx';

/**
 * Renders the link at an address.
 *
 * @param {string} path The path of the address.
 */
function renderAt(path) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <SettingsLink />
    </MemoryRouter>
  );
}

/** The link, found by its label. */
function getLink() {
  return screen.getByRole('link', { name: 'Paramètres' });
}

describe('SettingsLink', () => {
  it('renders without props, as an icon button of the design system', () => {
    render(<SettingsLink />, { wrapper: MemoryRouter });

    expect([...getLink().classList]).toEqual(['ec-icon-btn']);
  });

  it('leads to the settings screen', () => {
    renderAt('/');

    expect(getLink().getAttribute('href')).toBe('/parametres');
  });

  it('holds the decorative gear', () => {
    renderAt('/');

    expect(getLink().querySelector('svg').getAttribute('aria-hidden')).toBe('true');
  });

  it.each(['/parametres', '/parametres/'])('marks itself as the current page on %s', (path) => {
    renderAt(path);

    expect(getLink().getAttribute('aria-current')).toBe('page');
  });

  it.each(['/', '/partie/locale', '/parametres/compte'])('marks nothing on %s', (path) => {
    renderAt(path);

    expect(getLink().getAttribute('aria-current')).toBeNull();
  });
});
