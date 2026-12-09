import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { BoardSquare } from './BoardSquare.jsx';

const WHITE_KNIGHT = Object.freeze({ type: 'knight', color: 'white' });

describe('BoardSquare', () => {
  it('renders an empty dark square, out of the Tab order, without props', () => {
    render(<BoardSquare />);

    const square = screen.getByRole('gridcell');
    expect(square.className).toBe('board__square board__square--dark');
    expect(square.tabIndex).toBe(-1);
    expect(square.textContent).toBe('');
    expect(() => fireEvent.click(square)).not.toThrow();
    expect(() => fireEvent.focus(square)).not.toThrow();
  });

  it('shows its piece as a glyph hidden from screen readers, and names it', () => {
    render(<BoardSquare square="f3" piece={WHITE_KNIGHT} isLight isTabbable />);

    const square = screen.getByRole('gridcell', { name: 'f3, cavalier blanc' });
    expect(square.className).toBe('board__square board__square--light');
    expect(square.tabIndex).toBe(0);
    const piece = square.querySelector('[data-piece]');
    expect(piece.className).toBe('board__piece ec-piece ec-piece--white');
    expect(piece.getAttribute('aria-hidden')).toBe('true');
  });

  it('shows a ring on a piece it can take, and a dot on an empty square', () => {
    const { rerender } = render(<BoardSquare square="f3" piece={WHITE_KNIGHT} isTarget />);

    expect(document.querySelector('.board__hint').className).toBe('board__hint board__hint--ring');

    rerender(<BoardSquare square="f3" isTarget />);

    expect(document.querySelector('.board__hint').className).toBe('board__hint board__hint--dot');
  });

  it('marks a square that the selected piece can move to, empty or not, and no other', () => {
    const { rerender } = render(<BoardSquare square="f3" isTarget />);

    expect(screen.getByRole('gridcell').className).toBe(
      'board__square board__square--dark board__square--target'
    );

    rerender(<BoardSquare square="f3" piece={WHITE_KNIGHT} isTarget />);

    expect(screen.getByRole('gridcell').className).toBe(
      'board__square board__square--dark board__square--target'
    );

    rerender(<BoardSquare square="f3" piece={WHITE_KNIGHT} isTarget={false} />);

    expect(screen.getByRole('gridcell').className).toBe('board__square board__square--dark');
  });

  it('adds the class of each state', () => {
    const king = { type: 'king', color: 'black' };
    render(
      <BoardSquare
        square="e8"
        piece={king}
        isLastMove
        isSelected
        isCheck
        isRaised
        isFallenKing
        isLitKing
      />
    );

    const square = screen.getByRole('gridcell');
    expect(square.className).toBe(
      'board__square board__square--dark board__square--last board__square--selected ' +
        'board__square--check board__square--raised'
    );
    expect(square.querySelector('[data-piece]').className).toBe(
      'board__piece ec-piece ec-piece--black board__piece--fallen board__piece--lit'
    );
  });

  it('marks a piece that may be dragged, and the one being dragged', () => {
    const { rerender } = render(<BoardSquare square="f3" piece={WHITE_KNIGHT} isDraggable />);

    expect(screen.getByRole('gridcell').className).toBe(
      'board__square board__square--dark board__square--draggable'
    );

    rerender(<BoardSquare square="f3" piece={WHITE_KNIGHT} isDraggable isDragged />);

    expect(screen.getByRole('gridcell').className).toBe(
      'board__square board__square--dark board__square--draggable board__square--dragged'
    );
  });

  it('shows the piece just taken behind the piece that took it', () => {
    render(
      <BoardSquare
        square="d5"
        piece={{ type: 'pawn', color: 'white' }}
        takenPiece={{ type: 'queen', color: 'black' }}
        takenKey={3}
      />
    );

    const taken = document.querySelector('.board__taken');
    expect(taken.className).toBe('board__taken ec-piece ec-piece--black');
    expect(taken.dataset.taken).toBe('');
    expect(taken.textContent).toMatch(/^♛/);
    expect(taken.nextElementSibling.dataset.piece).toBe('');
  });

  it('writes its coordinates', () => {
    render(<BoardSquare square="a1" file="a" rank="1" />);

    expect(document.querySelector('.board__coordinate--file').textContent).toBe('a');
    expect(document.querySelector('.board__coordinate--rank').textContent).toBe('1');
  });

  it('colors its coordinates to keep 4.5:1 on each state of the square', () => {
    const { rerender } = render(<BoardSquare square="a1" file="a" rank="1" />);
    const readClasses = () =>
      [...document.querySelectorAll('.board__coordinate')].map((node) => node.className);

    expect(readClasses()).toEqual([
      'ec-coord ec-coord--on-dark board__coordinate board__coordinate--file',
      'ec-coord ec-coord--on-dark board__coordinate board__coordinate--rank',
    ]);

    rerender(<BoardSquare square="a1" file="a" rank="1" isLastMove />);
    expect(readClasses()[0]).toBe(
      'ec-coord ec-coord--on-dark-lit board__coordinate board__coordinate--file'
    );

    rerender(<BoardSquare square="a1" file="a" rank="1" isSelected />);
    expect(readClasses()[0]).toBe(
      'ec-coord ec-coord--on-dark-lit board__coordinate board__coordinate--file'
    );

    rerender(<BoardSquare square="b1" file="b" isLight isSelected />);
    expect(readClasses()).toEqual(['ec-coord board__coordinate board__coordinate--file']);
  });

  it('calls onClick and onFocus with its square', () => {
    const onClick = vi.fn();
    const onFocus = vi.fn();
    render(<BoardSquare square="c3" onClick={onClick} onFocus={onFocus} />);

    fireEvent.focus(screen.getByRole('gridcell'));
    fireEvent.click(screen.getByRole('gridcell'));

    expect(onFocus).toHaveBeenCalledWith('c3');
    expect(onClick).toHaveBeenCalledWith('c3');
  });
});
