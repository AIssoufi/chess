import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  createAccountWrapper,
  markSignedIn,
  readRequestBody,
  resetAccountState,
  stubAccountApi,
} from '../../account/test-utils.js';
import { readSavedGame, saveGame } from '../../game/saved-game/storage.js';
import { FOOLS_MATE } from '../../game/test-utils.js';
import { LocalGame } from './LocalGame.jsx';

describe('LocalGame', () => {
  afterEach(() => {
    resetAccountState();
    vi.unstubAllGlobals();
  });

  it('shows the game screen of the local game', () => {
    render(<LocalGame />, { wrapper: createAccountWrapper(null) });

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Partie locale');
    expect(screen.getByRole('grid', { name: 'Échiquier' })).toBeDefined();
    expect(screen.getByText('Sans limite', { exact: false })).toBeDefined();
  });

  it('keeps each move, so that a reload finds the game', () => {
    const { unmount } = render(<LocalGame />, { wrapper: createAccountWrapper(null) });
    fireEvent.click(document.querySelector('[data-square="e2"]'));
    fireEvent.click(document.querySelector('[data-square="e4"]'));
    unmount();

    expect(readSavedGame()).toMatchObject({ moves: ['e2e4'] });

    render(<LocalGame />, { wrapper: createAccountWrapper(null) });

    expect(screen.getByRole('list', { name: 'Coups' }).textContent).toBe('1.e4');
  });

  it('gives the game that ends to the account of the player', async () => {
    saveGame({ moves: FOOLS_MATE.slice(0, 3) });
    const fetchStub = stubAccountApi({
      '/api/me': { body: { id: 'user-1' } },
      '/api/games': { body: {} },
    });
    markSignedIn();
    render(<LocalGame />, { wrapper: createAccountWrapper(null) });

    fireEvent.click(document.querySelector('[data-square="d8"]'));
    fireEvent.click(document.querySelector('[data-square="h4"]'));

    await waitFor(() => expect(fetchStub).toHaveBeenCalledWith('/api/games', expect.anything()));
    expect(readRequestBody({ fetchStub, path: '/api/games' })).toEqual({
      accountId: 'user-1',
      id: readSavedGame().id,
      mode: 'local',
      moves: [...FOOLS_MATE],
      ending: null,
      level: null,
      playerColor: null,
    });
  });

  it('names the document after the screen', () => {
    render(<LocalGame />, { wrapper: createAccountWrapper(null) });

    expect(document.title).toBe("Partie locale · Jeu d'échecs");
  });
});
