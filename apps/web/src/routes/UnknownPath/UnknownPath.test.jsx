import { act, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { UnknownPath } from './UnknownPath.jsx';

/**
 * Makes the device of the page go offline or online, as a browser does: `navigator.onLine` turns,
 * then the window fires the event of the change.
 *
 * @param {boolean} isOnline Whether the device has a network now.
 */
function setNetwork(isOnline) {
  vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(isOnline);
  window.dispatchEvent(new Event(isOnline ? 'online' : 'offline'));
}

/** Reads the heading of the screen. */
function readHeading() {
  return screen.getByRole('heading', { level: 1 }).textContent;
}

describe('UnknownPath', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows the not-found screen online', () => {
    render(<UnknownPath />, { wrapper: MemoryRouter });

    expect(readHeading()).toBe('Cette page est introuvable');
  });

  it('shows the « Hors ligne » state offline', () => {
    vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);

    render(<UnknownPath />, { wrapper: MemoryRouter });

    expect(readHeading()).toBe('Pas de connexion internet');
    expect(document.title).toBe("Pas de connexion · Jeu d'échecs");
  });

  it('follows the network as it goes and comes back', () => {
    render(<UnknownPath />, { wrapper: MemoryRouter });

    act(() => setNetwork(false));
    expect(readHeading()).toBe('Pas de connexion internet');

    act(() => setNetwork(true));
    expect(readHeading()).toBe('Cette page est introuvable');
    expect(document.title).toBe("Page introuvable · Jeu d'échecs");
  });
});
