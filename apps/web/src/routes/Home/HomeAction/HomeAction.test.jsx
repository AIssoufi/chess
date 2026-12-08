import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { HomeAction } from './HomeAction.jsx';

/**
 * Renders a home action on the home route, with a screen on the path it leads to.
 *
 * @param {import('./HomeAction.jsx').HomeActionProps} props The props of the action.
 */
function renderAction(props) {
  return render(
    <MemoryRouter initialEntries={['/']}>
      <Routes>
        <Route path="/" element={<HomeAction {...props} />} />
        <Route path="/partie/locale" element={<h1>Partie locale</h1>} />
      </Routes>
    </MemoryRouter>
  );
}

describe('HomeAction', () => {
  it('leads to its path, as a link styled as a button', () => {
    renderAction({ label: 'Jouer maintenant', to: '/partie/locale', variant: 'primary' });

    const link = screen.getByRole('link', { name: 'Jouer maintenant' });
    expect(link.getAttribute('href')).toBe('/partie/locale');
    expect(link.className).toBe('ec-btn ec-btn--primary');

    fireEvent.click(link);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Partie locale');
  });

  it('takes the large size of the design system', () => {
    renderAction({ label: 'Jouer maintenant', to: '/partie/locale', size: 'large' });

    expect(screen.getByRole('link').className).toBe('ec-btn ec-btn--secondary ec-btn--lg');
  });

  it.each([
    ['a missing path', undefined],
    ['an empty path', ''],
    ['a relative path', 'salon'],
    ['an address of another site', 'https://example.com/'],
    ['null', null],
  ])('renders nothing for %s, neither a link nor a disabled button', (_case, to) => {
    const { container } = renderAction({ label: 'Ouvrir le salon', to, variant: 'primary' });

    expect(container.childElementCount).toBe(0);
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('adds the classes of the caller', () => {
    renderAction({
      label: 'Défier l’ordinateur',
      to: '/ordinateur',
      className: 'home-mode__action',
    });

    expect(screen.getByRole('link').className).toBe('ec-btn ec-btn--secondary home-mode__action');
  });

  it('renders an empty secondary link when it has only its path', () => {
    renderAction({ to: '/partie/locale' });

    const link = screen.getByRole('link');
    expect(link.textContent).toBe('');
    expect(link.className).toBe('ec-btn ec-btn--secondary');
  });

  it('renders nothing without props', () => {
    const { container } = renderAction({});

    expect(container.childElementCount).toBe(0);
  });
});
