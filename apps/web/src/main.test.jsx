import { act, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

describe('main', () => {
  beforeEach(() => {
    document.body.innerHTML = '<div id="root"></div>';
  });

  afterEach(() => {
    document.body.innerHTML = '';
    window.history.replaceState(null, '', '/');
  });

  it('renders the screen of the address of the page into the root element', async () => {
    window.history.replaceState(null, '', '/partie/ordinateur');

    await act(() => import('./main.jsx'));

    const root = document.getElementById('root');
    expect(root.querySelector('h1').textContent).toBe("Partie contre l'ordinateur");
    expect(screen.getByRole('main').parentElement).toBe(root);
  });
});
