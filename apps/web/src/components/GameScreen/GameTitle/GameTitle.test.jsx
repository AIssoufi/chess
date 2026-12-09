import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GameTitle } from './GameTitle.jsx';

describe('GameTitle', () => {
  it('heads the screen with the name of the mode, its time control after it', () => {
    const { container } = render(<GameTitle title="Partie locale" timeControl="Sans limite" />);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Partie locale');
    expect(container.firstChild.className).toBe('game-title');
    expect(container.firstChild.textContent).toBe('Partie locale · Sans limite');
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
