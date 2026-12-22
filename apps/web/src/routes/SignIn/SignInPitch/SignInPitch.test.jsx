import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SignInPitch } from './SignInPitch.jsx';

describe('SignInPitch', () => {
  it('heads the screen with « Chaque partie compte. » and what an account gives today', () => {
    render(<SignInPitch />);

    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading.textContent).toBe('Chaque partie compte.');
    const pitch = screen.getByRole('region', { name: 'Chaque partie compte.' });
    expect(pitch.querySelector('p').textContent).toBe('Un compte gratuit vous réserve un pseudo.');
    expect(screen.queryByRole('list')).toBeNull();
  });
});
