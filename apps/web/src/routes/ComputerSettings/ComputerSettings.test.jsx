import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ComputerSettings } from './ComputerSettings.jsx';

describe('ComputerSettings', () => {
  it('shows the placeholder of the settings of a game against the computer', () => {
    render(<ComputerSettings />);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
      "Réglages contre l'ordinateur"
    );
  });

  it('names the document after the screen', () => {
    render(<ComputerSettings />);

    expect(document.title).toBe("Réglages contre l'ordinateur · Jeu d'échecs");
  });
});
