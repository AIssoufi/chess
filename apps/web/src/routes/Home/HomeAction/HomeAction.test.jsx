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

  it('waits for its phase as a disabled button when it leads nowhere yet', () => {
    renderAction({ label: 'Ouvrir le salon', variant: 'primary', size: 'large' });

    const button = screen.getByRole('button', { name: 'Ouvrir le salon (bientôt)' });
    expect(button.disabled).toBe(true);
    expect(button.getAttribute('type')).toBe('button');
    expect(button.className).toBe('ec-btn ec-btn--primary ec-btn--lg');
    expect(screen.queryByRole('link')).toBeNull();
  });

  it.each([
    ['an empty path', ''],
    ['a relative path', 'salon'],
    ['null', null],
  ])('treats %s as an action that waits for its phase', (_case, to) => {
    renderAction({ label: 'Créer un compte', to });

    expect(screen.getByRole('button', { name: 'Créer un compte (bientôt)' }).disabled).toBe(true);
  });

  it('adds the classes of the caller', () => {
    renderAction({
      label: 'Défier l’ordinateur',
      to: '/ordinateur',
      className: 'home-mode__action',
    });

    expect(screen.getByRole('link').className).toBe('ec-btn ec-btn--secondary home-mode__action');
  });

  it('renders a disabled secondary button without props', () => {
    renderAction({});

    const button = screen.getByRole('button');
    expect(button.textContent).toBe('(bientôt)');
    expect(button.disabled).toBe(true);
    expect(button.className).toBe('ec-btn ec-btn--secondary');
  });
});
