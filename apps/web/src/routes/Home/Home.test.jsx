import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Home } from './Home.jsx';

describe('Home', () => {
  it('shows the placeholder of the home screen', () => {
    render(<Home />);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Accueil');
  });

  it("gives the document the title of the site alone, which keeps « Jeu d'échecs »", () => {
    document.title = 'Partie locale';

    render(<Home />);

    expect(document.title).toBe("Jeu d'échecs");
  });
});
