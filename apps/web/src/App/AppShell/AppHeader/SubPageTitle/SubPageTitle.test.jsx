import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { SubPageTitle } from './SubPageTitle.jsx';

describe('SubPageTitle', () => {
  it('names the page after an arrow that leads back', () => {
    render(<SubPageTitle title="Historique" backPath="/parametres" />, { wrapper: MemoryRouter });

    const back = screen.getByRole('link', { name: 'Retour' });
    expect(back.getAttribute('href')).toBe('/parametres');
    expect(back.querySelector('svg')).not.toBeNull();
    expect(screen.getByText('Historique')).toBeDefined();
  });

  it('leaves the heading of the page to its main', () => {
    render(<SubPageTitle title="Historique" backPath="/" />, { wrapper: MemoryRouter });

    expect(screen.queryByRole('heading')).toBeNull();
  });
});
