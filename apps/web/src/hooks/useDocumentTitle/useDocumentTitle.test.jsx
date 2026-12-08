import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { useDocumentTitle } from './useDocumentTitle.js';

/** The title of the document before each test, which the tests put back. */
const INITIAL_TITLE = document.title;

afterEach(() => {
  document.title = INITIAL_TITLE;
});

describe('useDocumentTitle', () => {
  it('gives the document the title of the screen', () => {
    renderHook(() => useDocumentTitle('Partie locale'));

    expect(document.title).toBe("Partie locale · Jeu d'échecs");
  });

  it('gives the home screen the title of the site alone', () => {
    document.title = 'Partie locale';

    renderHook(() => useDocumentTitle());

    expect(document.title).toBe("Jeu d'échecs");
  });

  it('follows a change of the name of the screen', () => {
    const { rerender } = renderHook(({ name }) => useDocumentTitle(name), {
      initialProps: { name: 'Partie locale' },
    });

    rerender({ name: "Partie contre l'ordinateur" });

    expect(document.title).toBe("Partie contre l'ordinateur · Jeu d'échecs");
  });

  it('gives the title of the site alone for a name that is not a string', () => {
    renderHook(() => useDocumentTitle(null));

    expect(document.title).toBe("Jeu d'échecs");
  });

  it('leaves the title as it is once the screen is gone', () => {
    const { unmount } = renderHook(() => useDocumentTitle('Partie locale'));

    unmount();

    expect(document.title).toBe("Partie locale · Jeu d'échecs");
  });
});
