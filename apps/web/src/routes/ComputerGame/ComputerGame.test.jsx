import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ComputerGame } from './ComputerGame.jsx';

describe('ComputerGame', () => {
  it('shows the placeholder of the game against the computer', () => {
    render(<ComputerGame />);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      "Partie contre l'ordinateur"
    );
  });

  it('names the document after the screen', () => {
    render(<ComputerGame />);

    expect(document.title).toBe("Partie contre l'ordinateur · Jeu d'échecs");
  });
});
