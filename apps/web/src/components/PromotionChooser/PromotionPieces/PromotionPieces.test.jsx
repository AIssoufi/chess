import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { PromotionPieces } from './PromotionPieces.jsx';

describe('PromotionPieces', () => {
  it('offers the queen, the rook, the bishop and the knight, in squares of white', () => {
    render(<PromotionPieces />);

    const buttons = screen.getAllByRole('button');
    expect(buttons.map((button) => button.getAttribute('aria-label'))).toEqual([
      'Dame',
      'Tour',
      'Fou',
      'Cavalier',
    ]);
    expect(buttons.map((button) => button.textContent)).toEqual(['♛︎', '♜︎', '♝︎', '♞︎']);
    expect(document.querySelectorAll('.promotion-pieces__glyph--white')).toHaveLength(4);
    expect(document.querySelector('.promotion-pieces').className).toBe('promotion-pieces');
  });

  it('draws the pieces of black, across the whole width', () => {
    render(<PromotionPieces color="black" isWide />);

    expect(document.querySelectorAll('.promotion-pieces__glyph--black')).toHaveLength(4);
    expect(document.querySelector('.promotion-pieces').className).toBe(
      'promotion-pieces promotion-pieces--wide'
    );
  });

  it('calls onChoose with the type of the piece, and lets a press happen without it', () => {
    const onChoose = vi.fn();
    const { unmount } = render(<PromotionPieces onChoose={onChoose} />);

    fireEvent.click(screen.getByRole('button', { name: 'Cavalier' }));
    expect(onChoose).toHaveBeenCalledWith('knight');
    unmount();

    render(<PromotionPieces />);
    expect(() => fireEvent.click(screen.getByRole('button', { name: 'Dame' }))).not.toThrow();
  });
});
