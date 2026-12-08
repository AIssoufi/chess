import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Home } from './Home.jsx';

describe('Home', () => {
  it('shows the placeholder of the home screen', () => {
    render(<Home />);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Accueil');
  });
});
