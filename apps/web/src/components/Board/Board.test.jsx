import { act, fireEvent, render, screen, within } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PIECES_FONT_URL } from '../../design-system/pieces-font/constants.js';
import { BEFORE_EN_PASSANT, playGame } from '../../game/test-utils.js';
import { Board } from './Board.jsx';

/** The box of the board in the tests of a drag: 600 px from the top left, 75 px a square. */
const BOARD_RECT = Object.freeze({ left: 0, top: 0, width: 600, height: 600 });

/** Returns the button of a square. */
function getSquare(square) {
  return document.querySelector(`[data-square="${square}"]`);
}

/** Lists the squares the Tab key reaches. */
function getTabbableSquares() {
  return [...document.querySelectorAll('[data-square][tabindex="0"]')].map(
    (node) => node.dataset.square
  );
}

describe('Board', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('shows the 64 squares of an empty board without props, a8 first, seen from white', () => {
    render(<Board />);

    const grid = screen.getByRole('grid', { name: 'Échiquier' });
    expect(within(grid).getAllByRole('row')).toHaveLength(8);
    const squares = within(grid).getAllByRole('gridcell');
    expect(squares).toHaveLength(64);
    expect(squares[0].getAttribute('aria-label')).toBe('a8, vide');
    expect(squares[63].dataset.square).toBe('h1');
    expect(getTabbableSquares()).toEqual(['e2']);
  });

  it('shows the board from black, h1 first, with e7 reached by Tab', () => {
    render(<Board orientation="black" />);

    expect(screen.getAllByRole('gridcell')[0].dataset.square).toBe('h1');
    expect(getTabbableSquares()).toEqual(['e7']);
  });

  it('shows an unknown orientation as seen from white', () => {
    render(<Board orientation="green" />);

    expect(screen.getAllByRole('gridcell')[0].dataset.square).toBe('a8');
    expect(getTabbableSquares()).toEqual(['e2']);
  });

  it('names each piece and shows its glyph', () => {
    render(<Board pieces={playGame().view.pieces} />);

    expect(getSquare('g1').getAttribute('aria-label')).toBe('g1, cavalier blanc');
    expect(getSquare('g1').querySelector('[data-piece]').textContent).toMatch(/^♞/);
    expect(getSquare('e4').getAttribute('aria-label')).toBe('e4, vide');
  });

  it('preloads the font of the pieces, even without a piece yet', () => {
    render(<Board />);

    const preload = document.head.querySelector('link[rel="preload"][as="font"]');
    expect(preload?.getAttribute('href')).toBe(PIECES_FONT_URL);
  });

  it('writes the files along the bottom row and the ranks along the left column', () => {
    render(<Board />);

    const files = [...document.querySelectorAll('.board__coordinate--file')];
    const ranks = [...document.querySelectorAll('.board__coordinate--rank')];
    expect(files.map((node) => node.textContent).join('')).toBe('abcdefgh');
    expect(ranks.map((node) => node.textContent).join('')).toBe('87654321');
    expect(getSquare('a1').textContent).toBe('a1');
  });

  it('writes no coordinate when told not to, and keeps the name of each square', () => {
    render(<Board showsCoordinates={false} />);

    expect(document.querySelectorAll('.board__coordinate')).toHaveLength(0);
    expect(getSquare('a1').textContent).toBe('');
    expect(getSquare('a1').getAttribute('aria-label')).toMatch(/^a1/);
  });

  it('marks the selected piece, its possible moves, the last move and the king in check', () => {
    const { view } = playGame(['e2e4', 'f7f6', 'd1h5']);
    render(
      <Board
        pieces={view.pieces}
        selectedSquare="g7"
        targets={['g6']}
        lastMove={view.lastMove}
        checkSquare="e8"
      />
    );

    expect(getSquare('g7').className).toContain('board__square--selected');
    expect(getSquare('g7').getAttribute('aria-label')).toBe('g7, pion noir, sélectionnée');
    expect(getSquare('g6').getAttribute('aria-label')).toBe('g6, vide, coup possible');
    expect(getSquare('g6').querySelector('.board__hint--dot')).not.toBeNull();
    expect([...document.querySelectorAll('.board__square--target')]).toEqual([getSquare('g6')]);
    expect(getSquare('d1').className).toContain('board__square--last');
    expect(getSquare('h5').className).toContain('board__square--last');
    expect(getSquare('e8').className).toContain('board__square--check');
    expect(getSquare('e8').getAttribute('aria-label')).toBe('e8, roi noir, en échec');
  });

  it('raises the selected square and the squares the last move reached', () => {
    const castling = { ply: 9, from: 'e1', to: 'g1', rook: { from: 'h1', to: 'f1' } };
    render(<Board selectedSquare="a2" lastMove={castling} />);

    const raised = [...document.querySelectorAll('.board__square--raised')];
    expect(raised.map((node) => node.dataset.square).sort()).toEqual(['a2', 'f1', 'g1']);
  });

  it('tips the mated king over, lights both kings on a draw and glows on a win', () => {
    const { pieces } = playGame().view;
    const { rerender } = render(<Board pieces={pieces} fallenKingColor="white" isGlowing />);

    expect(getSquare('e1').querySelector('.board__piece--fallen')).not.toBeNull();
    expect(getSquare('e8').querySelector('.board__piece--fallen')).toBeNull();
    expect(document.querySelector('.board').className).toBe('board board--glowing');

    rerender(<Board pieces={pieces} areKingsLit />);

    expect(document.querySelectorAll('.board__piece--lit')).toHaveLength(2);
    expect(document.querySelector('.board').className).toBe('board');
  });

  it('shows the piece just taken on its square, en passant included', () => {
    const before = playGame(BEFORE_EN_PASSANT).view;
    const after = playGame([...BEFORE_EN_PASSANT, 'e5d6']).view;
    const { rerender } = render(<Board pieces={before.pieces} lastMove={before.lastMove} />);

    expect(document.querySelector('.board__taken')).toBeNull();

    rerender(<Board pieces={after.pieces} lastMove={after.lastMove} />);

    const taken = getSquare('d5').querySelector('.board__taken');
    expect(taken.className).toContain('ec-piece--black');
    expect(taken.textContent).toMatch(/^♟/);
  });

  it('tells onCapture where the piece just taken was on the screen, once', () => {
    const before = playGame(BEFORE_EN_PASSANT).view;
    const after = playGame([...BEFORE_EN_PASSANT, 'e5d6']).view;
    const onCapture = vi.fn();
    const { rerender } = render(
      <Board pieces={before.pieces} lastMove={before.lastMove} onCapture={onCapture} />
    );
    getSquare('d5').getBoundingClientRect = () => BOARD_RECT;
    const glyphBox = { left: 7, top: 7, width: 60, height: 60 };
    vi.spyOn(HTMLSpanElement.prototype, 'getBoundingClientRect').mockReturnValue(glyphBox);
    expect(onCapture).not.toHaveBeenCalled();

    rerender(<Board pieces={after.pieces} lastMove={after.lastMove} onCapture={onCapture} />);
    rerender(<Board pieces={after.pieces} lastMove={after.lastMove} onCapture={onCapture} />);

    expect(onCapture).toHaveBeenCalledTimes(1);
    expect(onCapture).toHaveBeenCalledWith({
      square: 'd5',
      piece: { type: 'pawn', color: 'black' },
      box: BOARD_RECT,
      pieceBox: glyphBox,
    });
    expect(getSquare('d5').querySelector('[data-taken]').className).toContain('board__taken');
  });

  it('calls onSquareClick with the square clicked', () => {
    const onSquareClick = vi.fn();
    render(<Board onSquareClick={onSquareClick} />);

    fireEvent.click(getSquare('e2'));

    expect(onSquareClick).toHaveBeenCalledWith('e2');
  });

  it('lets a square be clicked without onSquareClick', () => {
    render(<Board />);

    expect(() => fireEvent.click(getSquare('e2'))).not.toThrow();
  });

  it('moves the focus with the arrows as the board is shown, and Tab follows it', () => {
    render(<Board orientation="black" />);
    act(() => getSquare('e7').focus());

    fireEvent.keyDown(getSquare('e7'), { key: 'ArrowUp' });

    expect(document.activeElement).toBe(getSquare('e6'));
    expect(getTabbableSquares()).toEqual(['e6']);
  });

  it('remembers the square that takes the focus from a click', () => {
    render(<Board />);

    act(() => getSquare('b7').focus());

    expect(getTabbableSquares()).toEqual(['b7']);
  });

  it('leaves the other keys to the page', () => {
    render(<Board />);
    act(() => getSquare('e2').focus());

    const isNotCancelled = fireEvent.keyDown(getSquare('e2'), { key: 'Enter' });

    expect(isNotCancelled).toBe(true);
    expect(document.activeElement).toBe(getSquare('e2'));
  });

  it('moves the focus to a square through its ref, and ignores what is not a square', () => {
    const ref = createRef();
    render(<Board ref={ref} />);

    act(() => ref.current.focusSquare('c6'));

    expect(document.activeElement).toBe(getSquare('c6'));
    expect(getTabbableSquares()).toEqual(['c6']);

    act(() => ref.current.focusSquare(undefined));
    act(() => ref.current.focusSquare('z9'));

    expect(getTabbableSquares()).toEqual(['c6']);
  });

  it('lets the pieces of draggableSquares alone be dragged, none without it', () => {
    const { rerender } = render(<Board pieces={playGame().view.pieces} />);
    expect(document.querySelectorAll('.board__square--draggable')).toHaveLength(0);

    rerender(<Board pieces={playGame().view.pieces} draggableSquares={['e2', 'g1']} />);
    const draggable = [...document.querySelectorAll('.board__square--draggable')];
    expect(draggable.map((node) => node.dataset.square)).toEqual(['e2', 'g1']);

    rerender(<Board pieces={playGame().view.pieces} draggableSquares={null} />);
    expect(document.querySelectorAll('.board__square--draggable')).toHaveLength(0);
  });

  it('plays a dragged piece through onPieceDrop, and lets it settle where it was let go', () => {
    const onPieceDragStart = vi.fn();
    const onPieceDrop = vi.fn(() => true);
    const { rerender } = render(
      <Board
        pieces={playGame().view.pieces}
        draggableSquares={['e2']}
        onPieceDragStart={onPieceDragStart}
        onPieceDrop={onPieceDrop}
      />
    );
    const grid = screen.getByRole('grid');
    grid.getBoundingClientRect = () => BOARD_RECT;
    const pointer = { pointerId: 1, isPrimary: true, button: 0 };

    fireEvent.pointerDown(getSquare('e2'), { ...pointer, clientX: 337.5, clientY: 487.5 });
    fireEvent.pointerMove(grid, { ...pointer, clientX: 340, clientY: 400 });
    expect(onPieceDragStart).toHaveBeenCalledExactlyOnceWith('e2');
    expect(document.querySelector('.board').classList).toContain('board--dragging');
    expect(getSquare('e2').classList).toContain('board__square--dragged');

    const animate = vi.fn();
    vi.spyOn(HTMLElement.prototype, 'animate').mockImplementation(animate);
    const { view } = playGame(['e2e4']);
    // The move that the drop plays renders at once, as the game screen does.
    onPieceDrop.mockImplementation(() => {
      rerender(<Board pieces={view.pieces} lastMove={view.lastMove} onPieceDrop={onPieceDrop} />);
      return true;
    });
    fireEvent.pointerUp(grid, { ...pointer, clientX: 340, clientY: 330 });

    expect(onPieceDrop).toHaveBeenCalledExactlyOnceWith({ from: 'e2', to: 'e4' });
    expect(document.querySelector('.board').classList).not.toContain('board--dragging');
    const piece = getSquare('e4').querySelector('[data-piece]');
    expect(animate.mock.contexts).toEqual([piece]);
    expect(animate.mock.calls[0][0][0]).toEqual({ transform: 'translate(2.5px, -7.5px)' });
  });

  it('shows its children over the board', () => {
    render(
      <Board>
        <p>Au-dessus</p>
      </Board>
    );

    expect(document.querySelector('.board').lastElementChild.textContent).toBe('Au-dessus');
  });
});
