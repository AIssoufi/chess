import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PlaceholderScreen } from './PlaceholderScreen.jsx';

describe('PlaceholderScreen', () => {
  it('heads the main landmark with the name of the screen', () => {
    render(<PlaceholderScreen title="Partie locale" />);

    const heading = screen.getByRole('heading', { level: 1, name: 'Partie locale' });

    expect(screen.getByRole('main').contains(heading)).toBe(true);
  });

  it('shows its children under the heading', () => {
    render(
      <PlaceholderScreen title="Page introuvable">
        <p>Cette page n&apos;existe pas.</p>
      </PlaceholderScreen>
    );

    expect(screen.getByRole('main').textContent).toBe("Page introuvableCette page n'existe pas.");
  });

  it('renders an empty heading without props', () => {
    render(<PlaceholderScreen />);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('');
    expect(screen.getByRole('main').childElementCount).toBe(1);
  });

  it('renders an empty heading and nothing under it for null props', () => {
    render(<PlaceholderScreen title={null}>{null}</PlaceholderScreen>);

    expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('');
    expect(screen.getByRole('main').childElementCount).toBe(1);
  });
});
