import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PIECES_FONT_URL } from '../../../../design-system/pieces-font/constants.js';
import { HeroBoard } from './HeroBoard.jsx';

/** The number of squares of a board. */
const SQUARE_COUNT = 64;

describe('HeroBoard', () => {
  it('shows the board as a picture, named after its position', () => {
    render(<HeroBoard />);

    const board = screen.getByRole('img', { name: 'Échiquier, position après 1. e4 e5 2. Cf3' });

    expect(board.children).toHaveLength(SQUARE_COUNT);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('draws the 32 pieces of the position, each in the classes of its side', () => {
    const { container } = render(<HeroBoard />);

    expect(container.querySelectorAll('.board-picture__piece')).toHaveLength(32);
    expect(container.querySelectorAll('.board-picture__piece.ec-piece')).toHaveLength(32);
    expect(container.querySelectorAll('.ec-piece--white')).toHaveLength(16);
    expect(container.querySelectorAll('.ec-piece--black')).toHaveLength(16);
    expect(
      container.querySelector('.board-picture__square--last-move .board-picture__piece')
    ).not.toBe(null);
  });

  it('preloads the font of the pieces', () => {
    render(<HeroBoard />);

    const preload = document.head.querySelector('link[rel="preload"][as="font"]');
    expect(preload?.getAttribute('href')).toBe(PIECES_FONT_URL);
  });

  it('highlights the two squares of the last move', () => {
    const { container } = render(<HeroBoard />);

    expect(container.querySelectorAll('.board-picture__square--last-move')).toHaveLength(2);
  });

  it('writes the ranks and the files in the corners of the edge squares', () => {
    const { container } = render(<HeroBoard />);

    const ranks = [...container.querySelectorAll('.board-picture__rank')].map(
      ({ textContent }) => textContent
    );
    const files = [...container.querySelectorAll('.board-picture__file')].map(
      ({ textContent }) => textContent
    );
    expect(ranks).toEqual(['8', '7', '6', '5', '4', '3', '2', '1']);
    expect(files.join('')).toBe('abcdefgh');
  });

  it('floats the last move and the side to move over the board, without a time', () => {
    const { container } = render(<HeroBoard />);

    const [lastMove, turn] = container.querySelectorAll('.hero-board__card');
    expect(lastMove.textContent).toBe('Dernier coup2. Cf3');
    expect(turn.textContent).toBe('Aux noirs de jouer');
  });
});
