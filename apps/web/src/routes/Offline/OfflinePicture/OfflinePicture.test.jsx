import { king } from '@chess/rules';
import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { BADGE_ICON_SIZE_PX } from '../constants.js';
import { OfflinePicture } from './OfflinePicture.jsx';

/** U+FE0E, which keeps a glyph from turning into an emoji. */
const TEXT_PRESENTATION_SELECTOR = String.fromCodePoint(0xfe0e);

describe('OfflinePicture', () => {
  it('hides the picture from assistive technologies', () => {
    const { container } = render(<OfflinePicture />);

    expect(container.childElementCount).toBe(1);
    expect(container.firstElementChild.getAttribute('aria-hidden')).toBe('true');
  });

  it('draws two rows of four squares, which alternate from a light one', () => {
    const { container } = render(<OfflinePicture />);

    const shades = [...container.querySelectorAll('.offline-picture__square')].map((square) =>
      square.classList.contains('offline-picture__square--light') ? 'light' : 'dark'
    );
    expect(shades).toEqual(['light', 'dark', 'light', 'dark', 'dark', 'light', 'dark', 'light']);
  });

  it('draws the king of @chess/rules with its filled glyph, in its text form', () => {
    const { container } = render(<OfflinePicture />);

    expect(container.querySelector('.offline-picture__glyph').textContent).toBe(
      `${king.piece.black}${TEXT_PRESENTATION_SELECTOR}`
    );
  });

  it('puts the icon of a lost network in the badge', () => {
    const { container } = render(<OfflinePicture />);

    const icon = container.querySelector('.offline-picture__badge svg');
    expect(icon.classList.contains('no-network-icon')).toBe(true);
    expect(icon.getAttribute('width')).toBe(String(BADGE_ICON_SIZE_PX));
  });

  it('draws the badge over the king, over the squares', () => {
    const { container } = render(<OfflinePicture />);

    const layers = [...container.firstElementChild.children].map((child) => child.classList[0]);
    expect(layers.slice(-2)).toEqual(['offline-picture__piece', 'offline-picture__badge']);
    expect(new Set(layers.slice(0, -2))).toEqual(new Set(['offline-picture__square']));
  });
});
