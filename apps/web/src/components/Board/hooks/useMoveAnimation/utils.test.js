import { describe, expect, it } from 'vitest';
import {
  getDropPosition,
  getMoveAnimations,
  getRookJumpAnimation,
  getSlideAnimation,
  getTravel,
} from './utils.js';

const SQUARE_SIZE = 75;

describe('getTravel', () => {
  it('measures where the piece starts from the square it reached, seen from white', () => {
    expect(
      getTravel({ from: 'e2', to: 'e4', orientation: 'white', squareSize: SQUARE_SIZE })
    ).toEqual({ x: 0, y: 150 });
    expect(
      getTravel({ from: 'g1', to: 'f3', orientation: 'white', squareSize: SQUARE_SIZE })
    ).toEqual({ x: 75, y: 150 });
  });

  it('measures it on the turned board, seen from black', () => {
    expect(
      getTravel({ from: 'e2', to: 'e4', orientation: 'black', squareSize: SQUARE_SIZE })
    ).toEqual({ x: 0, y: -150 });
  });

  it('measures nothing for a piece that did not move', () => {
    expect(
      getTravel({ from: 'e4', to: 'e4', orientation: 'white', squareSize: SQUARE_SIZE })
    ).toEqual({ x: 0, y: 0 });
  });
});

describe('getSlideAnimation', () => {
  it('slides the piece from where it was, then bounces 4 px on arrival, in 220 ms', () => {
    const { keyframes, options } = getSlideAnimation({ x: 75, y: 150 });

    expect(keyframes[0]).toEqual({ transform: 'translate(75px, 150px)' });
    expect(keyframes.at(-1)).toEqual({ transform: 'translate(0px, 0px)' });
    expect(keyframes).toContainEqual(
      expect.objectContaining({ transform: 'translate(0px, -4px)' })
    );
    expect(options).toEqual({ duration: 220, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
  });
});

describe('getRookJumpAnimation', () => {
  it('makes the rook jump in an arc half a square high, 80 ms after the king', () => {
    const { keyframes, options } = getRookJumpAnimation({
      travel: { x: 150, y: 0 },
      squareSize: SQUARE_SIZE,
    });

    expect(keyframes).toEqual([
      { transform: 'translate(150px, 0px)' },
      { transform: 'translate(75px, -37.5px)', offset: 0.5 },
      { transform: 'translate(0px, 0px)' },
    ]);
    expect(options).toMatchObject({ duration: 320, delay: 80, fill: 'backwards' });
  });
});

describe('getMoveAnimations', () => {
  const pawnMove = { from: 'e2', to: 'e4', rook: null };
  const castling = { from: 'e1', to: 'g1', rook: { from: 'h1', to: 'f1' } };

  it('slides the moved piece', () => {
    const animations = getMoveAnimations({
      move: pawnMove,
      orientation: 'white',
      squareSize: SQUARE_SIZE,
      reducesMotion: false,
    });

    expect(animations).toEqual([{ square: 'e4', animation: getSlideAnimation({ x: 0, y: 150 }) }]);
  });

  it('slides the king and makes the rook of a castling jump', () => {
    const animations = getMoveAnimations({
      move: castling,
      orientation: 'white',
      squareSize: SQUARE_SIZE,
      reducesMotion: false,
    });

    expect(animations.map(({ square }) => square)).toEqual(['g1', 'f1']);
    expect(animations[1].animation.options.delay).toBe(80);
  });

  it('fades every moved piece in under reduced motion', () => {
    const animations = getMoveAnimations({
      move: castling,
      orientation: 'white',
      squareSize: SQUARE_SIZE,
      reducesMotion: true,
    });
    const fade = {
      keyframes: [{ opacity: 0 }, { opacity: 1 }],
      options: { duration: 150, easing: 'linear' },
    };

    expect(animations).toEqual([
      { square: 'g1', animation: fade },
      { square: 'f1', animation: fade },
    ]);
    expect(
      getMoveAnimations({
        move: pawnMove,
        orientation: 'white',
        squareSize: 0,
        reducesMotion: true,
      })
    ).toEqual([{ square: 'e4', animation: fade }]);
  });

  it('settles a dropped piece from where it was let go, and still makes the rook jump', () => {
    const dropPosition = { x: 9, y: -6 };
    const animations = getMoveAnimations({
      move: castling,
      orientation: 'white',
      squareSize: SQUARE_SIZE,
      reducesMotion: false,
      dropPosition,
    });

    expect(animations[0]).toEqual({ square: 'g1', animation: getSlideAnimation(dropPosition) });
    expect(animations[1].square).toBe('f1');
  });

  it('fades a dropped piece in too under reduced motion', () => {
    const animations = getMoveAnimations({
      move: pawnMove,
      orientation: 'white',
      squareSize: SQUARE_SIZE,
      reducesMotion: true,
      dropPosition: { x: 9, y: -6 },
    });

    expect(animations[0].animation.keyframes).toEqual([{ opacity: 0 }, { opacity: 1 }]);
  });
});

describe('getDropPosition', () => {
  const move = { from: 'e2', to: 'e4', rook: null };
  const position = { x: 9, y: -6 };

  it('gives where the piece of the move just dropped was let go', () => {
    const droppedMove = { from: 'e2', to: 'e4', position };
    expect(getDropPosition({ move, droppedMove })).toBe(position);
  });

  it.each([
    ['another move', { from: 'd2', to: 'd4', position }],
    ['a move that left the same square', { from: 'e2', to: 'e3', position }],
    ['no drop', null],
    ['a missing drop', undefined],
  ])('gives nothing for %s', (_, droppedMove) => {
    expect(getDropPosition({ move, droppedMove })).toBeNull();
  });
});
