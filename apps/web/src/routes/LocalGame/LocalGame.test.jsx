import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { SAVED_GAME_KEY } from '../../game/saved-game/constants.js';
import { LocalGame } from './LocalGame.jsx';

describe('LocalGame', () => {
  afterEach(() => {
    localStorage.clear();
  });

  it('shows the game screen of the local game', () => {
    render(<LocalGame />);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Partie locale');
    expect(screen.getByRole('grid', { name: 'Échiquier' })).toBeDefined();
    expect(screen.getByText('Sans limite', { exact: false })).toBeDefined();
  });

  it('keeps each move, so that a reload finds the game', () => {
    const { unmount } = render(<LocalGame />);
    fireEvent.click(document.querySelector('[data-square="e2"]'));
    fireEvent.click(document.querySelector('[data-square="e4"]'));
    unmount();

    expect(localStorage.getItem(SAVED_GAME_KEY)).toBe('{"version":1,"moves":["e2e4"]}');

    render(<LocalGame />);

    expect(screen.getByRole('list', { name: 'Coups' }).textContent).toBe('1.e4');
  });

  it('names the document after the screen', () => {
    render(<LocalGame />);

    expect(document.title).toBe("Partie locale · Jeu d'échecs");
  });
});
