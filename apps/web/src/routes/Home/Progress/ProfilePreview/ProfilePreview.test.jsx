import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { ProfilePreview } from './ProfilePreview.jsx';

/** The space that groups the thousands of a figure in French. */
const THIN_SPACE = String.fromCodePoint(0x202f);

describe('ProfilePreview', () => {
  it('shows a sample profile as a named group', () => {
    render(<ProfilePreview />);

    const preview = screen.getByRole('group', { name: 'Aperçu du profil' });
    expect(preview.querySelector('.home-profile__name').textContent).toBe('Issoufi');
    expect(preview.querySelector('.ec-avatar').textContent).toBe('AI');
  });

  it('groups the thousands of the rating with a thin space', () => {
    const { container } = render(<ProfilePreview />);

    expect(container.querySelector('.home-profile__rating').textContent).toBe(`1${THIN_SPACE}254`);
  });

  it('writes the wins, draws and losses that the bar draws', () => {
    const { container } = render(<ProfilePreview />);

    expect(container.querySelector('.home-profile__counts').textContent).toBe(
      '118 victoires22 nulles74 défaites'
    );
    expect(container.querySelector('.home-profile__bar').getAttribute('aria-hidden')).toBe('true');
  });
});
