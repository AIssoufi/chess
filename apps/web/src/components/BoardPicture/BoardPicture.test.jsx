import { STARTING_FEN } from '@chess/rules';
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { PIECES_FONT_URL } from '../../design-system/pieces-font/constants.js';
import { BoardPicture } from './BoardPicture.jsx';

/** The number of squares of a board. */
const SQUARE_COUNT = 64;

/** A position after 1. e4 e5 2. Cf3, and the squares of its last move. */
const SAMPLE_FEN = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/5N2/PPPP1PPP/RNBQKB1R b KQkq - 1 2';
const SAMPLE_LAST_MOVE = Object.freeze(['g1', 'f3']);

describe('BoardPicture', () => {
  it('shows the board as a picture, named by its label, without buttons', () => {
    render(<BoardPicture fen={STARTING_FEN} label="Échiquier, position de départ" />);

    const board = screen.getByRole('img', { name: 'Échiquier, position de départ' });
    expect(board.children).toHaveLength(SQUARE_COUNT);
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('draws the 32 pieces of the position, each in the classes of its side', () => {
    const { container } = render(<BoardPicture fen={SAMPLE_FEN} lastMove={SAMPLE_LAST_MOVE} />);

    expect(container.querySelectorAll('.board-picture__piece.ec-piece')).toHaveLength(32);
    expect(container.querySelectorAll('.ec-piece--white')).toHaveLength(16);
    expect(container.querySelectorAll('.ec-piece--black')).toHaveLength(16);
    expect(
      container.querySelector('.board-picture__square--last-move .board-picture__piece')
    ).not.toBeNull();
  });

  it('preloads the font of the pieces', () => {
    render(<BoardPicture fen={STARTING_FEN} />);

    const preload = document.head.querySelector('link[rel="preload"][as="font"]');
    expect(preload?.getAttribute('href')).toBe(PIECES_FONT_URL);
  });

  it('highlights the two squares of the last move', () => {
    const { container } = render(<BoardPicture fen={SAMPLE_FEN} lastMove={SAMPLE_LAST_MOVE} />);

    expect(container.querySelectorAll('.board-picture__square--last-move')).toHaveLength(2);
  });

  it('writes the ranks and the files in the corners of the edge squares', () => {
    const { container } = render(<BoardPicture fen={STARTING_FEN} />);

    const ranks = [...container.querySelectorAll('.board-picture__rank')].map(
      ({ textContent }) => textContent
    );
    const files = [...container.querySelectorAll('.board-picture__file')].map(
      ({ textContent }) => textContent
    );
    expect(ranks).toEqual(['8', '7', '6', '5', '4', '3', '2', '1']);
    expect(files.join('')).toBe('abcdefgh');
  });

  it('shows an empty board without props', () => {
    const { container } = render(<BoardPicture />);

    expect(container.querySelectorAll('.board-picture__square')).toHaveLength(SQUARE_COUNT);
    expect(container.querySelector('.board-picture__piece')).toBeNull();
    expect(container.querySelector('.board-picture__square--last-move')).toBeNull();
  });
});
