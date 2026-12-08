import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { MainNav } from './MainNav.jsx';

/**
 * Renders the navigation at a path, as on the screen of that address.
 *
 * @param {string} route The path the router starts on.
 */
function renderAt(route) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <MainNav />
    </MemoryRouter>
  );
}

/** The link « Jouer ». */
function getPlayLink() {
  return screen.getByRole('link', { name: 'Jouer' });
}

describe('MainNav', () => {
  it('renders without props, as the main navigation', () => {
    render(<MainNav />, { wrapper: MemoryRouter });

    expect(screen.getByRole('navigation', { name: 'Navigation principale' })).not.toBeNull();
  });

  it('holds the entries that need no server: « Jouer », which leads home', () => {
    renderAt('/');

    expect(screen.getAllByRole('link').map((link) => link.textContent)).toEqual(['Jouer']);
    expect(getPlayLink().getAttribute('href')).toBe('/');
    expect(getPlayLink().className).toBe('main-nav__link');
  });

  it('marks « Jouer » as the current page on the home screen', () => {
    renderAt('/');

    expect(getPlayLink().getAttribute('aria-current')).toBe('page');
  });

  it.each(['/ordinateur', '/partie/locale', '/partie/ordinateur'])(
    'marks « Jouer » as the current section on %s',
    (route) => {
      renderAt(route);

      expect(getPlayLink().getAttribute('aria-current')).toBe('true');
    }
  );

  it.each(['/salon', '/partie'])(
    'leaves « Jouer » unmarked on %s, which shows no screen of it',
    (route) => {
      renderAt(route);

      expect(getPlayLink().hasAttribute('aria-current')).toBe(false);
    }
  );
});
