import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LocalGame } from './LocalGame.jsx';

describe('LocalGame', () => {
  it('shows the placeholder of the local game', () => {
    render(<LocalGame />);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Partie locale');
  });

  it('names the document after the screen', () => {
    render(<LocalGame />);

    expect(document.title).toBe("Partie locale · Jeu d'échecs");
  });
});
