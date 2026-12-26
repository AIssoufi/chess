import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { HistoryEmpty } from './HistoryEmpty.jsx';

describe('HistoryEmpty', () => {
  it('invites to play, from the home', () => {
    render(<HistoryEmpty />, { wrapper: MemoryRouter });

    const region = screen.getByRole('region', { name: 'Votre première partie vous attend' });
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe(
      'Votre première partie vous attend'
    );
    expect(region.textContent).toContain('Les parties que vous terminez');
    expect(screen.getByRole('link', { name: 'Jouer maintenant' }).getAttribute('href')).toBe('/');
  });

  it('says nothing of what does not exist yet', () => {
    const { container } = render(<HistoryEmpty />, { wrapper: MemoryRouter });

    expect(container.textContent).not.toMatch(/elo|class/i);
  });
});
