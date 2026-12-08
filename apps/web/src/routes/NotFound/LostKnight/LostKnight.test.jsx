import { knight } from '@chess/rules';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { LostKnight } from './LostKnight.jsx';

/** U+FE0E, which keeps a glyph from turning into an emoji. */
const TEXT_PRESENTATION_SELECTOR = String.fromCodePoint(0xfe0e);

describe('LostKnight', () => {
  it('hides the picture from assistive technologies', () => {
    const { container } = render(<LostKnight />);

    expect(container.childElementCount).toBe(1);
    expect(container.firstElementChild.getAttribute('aria-hidden')).toBe('true');
  });

  it('draws two rows of four squares, which alternate from a light one', () => {
    const { container } = render(<LostKnight />);

    const shades = [...container.querySelectorAll('.lost-knight__square')].map((square) =>
      square.classList.contains('lost-knight__square--light') ? 'light' : 'dark'
    );
    expect(shades).toEqual(['light', 'dark', 'light', 'dark', 'dark', 'light', 'dark', 'light']);
  });

  it('draws the knight of @chess/rules with its filled glyph, in its text form', () => {
    const { container } = render(<LostKnight />);

    expect(container.querySelector('.lost-knight__glyph').textContent).toBe(
      `${knight.piece.black}${TEXT_PRESENTATION_SELECTOR}`
    );
  });

  it('puts the question mark in the badge', () => {
    const { container } = render(<LostKnight />);

    expect(container.querySelector('.lost-knight__badge').textContent).toBe('?');
  });

  it('draws the badge over the knight, over the squares', () => {
    const { container } = render(<LostKnight />);

    const layers = [...container.firstElementChild.children].map((child) => child.classList[0]);
    expect(layers.slice(-2)).toEqual(['lost-knight__piece', 'lost-knight__badge']);
    expect(new Set(layers.slice(0, -2))).toEqual(new Set(['lost-knight__square']));
  });
});
