import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { SignInPitch } from './SignInPitch.jsx';

describe('SignInPitch', () => {
  it('heads the screen with « Votre pseudo vous attend. » and what an account gives today', () => {
    render(<SignInPitch />);

    const heading = screen.getByRole('heading', { level: 1 });
    expect(heading.textContent).toBe('Votre pseudo vous attend.');
    const pitch = screen.getByRole('region', { name: 'Votre pseudo vous attend.' });
    expect(pitch.querySelector('p').textContent).toBe('Un compte gratuit vous réserve un pseudo.');
    expect(screen.queryByRole('list')).toBeNull();
  });
});
