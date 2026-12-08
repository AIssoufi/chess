import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { GameTitle } from './GameTitle.jsx';

describe('GameTitle', () => {
  it('heads the screen with the name of the mode, its time control after it', () => {
    const { container } = render(<GameTitle title="Partie locale" timeControl="Sans limite" />);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Partie locale');
    expect(container.firstChild.className).toBe('game-title');
    expect(container.firstChild.textContent).toBe('Partie locale · Sans limite');
  });

  it('links to the settings of the game after its time control, and only when it has some', () => {
    const { container, rerender } = render(
      <GameTitle title="Contre l’ordinateur" timeControl="niveau 4" />,
      { wrapper: MemoryRouter }
    );

    expect(screen.queryByRole('link')).toBeNull();

    rerender(
      <GameTitle title="Contre l’ordinateur" timeControl="niveau 4" settingsPath="/ordinateur" />
    );

    expect(screen.getByRole('link', { name: 'Changer' }).getAttribute('href')).toBe('/ordinateur');
    expect(container.firstChild.textContent).toBe('Contre l’ordinateur · niveau 4Changer');
  });

  it('opens the screen of a phone when prominent', () => {
    const { container } = render(<GameTitle title="Partie locale" isProminent />);

    expect(container.firstChild.className).toBe('game-title game-title--prominent');
  });

  it('renders an empty heading without its time control, without props', () => {
    const { container } = render(<GameTitle />);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('');
    expect(container.querySelector('.game-title__time-control')).toBeNull();
  });
});
