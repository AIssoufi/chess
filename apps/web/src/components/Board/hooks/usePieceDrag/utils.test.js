import { describe, expect, it } from 'vitest';
import { FADE_ANIMATION, MOVE_ANIMATION } from '../../constants.js';
import { PIECE_DRAG_SLOP_PX, SHAKE_ANIMATION } from './constants.js';
import { getReturnAnimation, getShakeAnimation, isDragMove, toTranslate } from './utils.js';

/** Where the player let go of a piece in the tests: a square and a half to its right. */
const POSITION = Object.freeze({ x: 90, y: -12 });

describe('isDragMove', () => {
  const start = { x: 200, y: 300 };

  it('drags a piece once the pointer moved past the slop', () => {
    expect(isDragMove({ start, point: { x: 200, y: 300 + PIECE_DRAG_SLOP_PX + 1 } })).toBe(true);
    expect(isDragMove({ start, point: { x: 206, y: 308 } })).toBe(true);
  });

  it('keeps a press that moved up to the slop a click', () => {
    expect(isDragMove({ start, point: start })).toBe(false);
    expect(isDragMove({ start, point: { x: 200 - PIECE_DRAG_SLOP_PX, y: 300 } })).toBe(false);
    expect(isDragMove({ start, point: { x: 204, y: 303 } })).toBe(false);
  });

  it.each([[{ x: Number.NaN, y: 300 }], [{ x: undefined, y: 300 }], [{}]])(
    'never drags for a point that is not a number: %o',
    (point) => {
      expect(isDragMove({ start, point })).toBe(false);
    }
  );
});

describe('toTranslate', () => {
  it('writes a distance as a value of translate', () => {
    expect(toTranslate({ x: 12, y: -4.5 })).toBe('12px -4.5px');
    expect(toTranslate({ x: 0, y: 0 })).toBe('0px 0px');
  });
});

describe('getReturnAnimation', () => {
  it('slides the piece back to its square from where it was let go, as a move slides', () => {
    expect(getReturnAnimation({ position: POSITION, reducesMotion: false })).toEqual({
      keyframes: [{ translate: '90px -12px' }, { translate: '0px 0px' }],
      options: { duration: MOVE_ANIMATION.durationMs, easing: MOVE_ANIMATION.easing },
    });
  });

  it('fades the piece in on its square when the page reduces its motion', () => {
    const { keyframes, options } = getReturnAnimation({ position: POSITION, reducesMotion: true });

    expect(keyframes).toEqual([{ opacity: 0 }, { opacity: 1 }]);
    expect(options.duration).toBe(FADE_ANIMATION.durationMs);
  });
});

describe('getShakeAnimation', () => {
  const { keyframes, options } = getShakeAnimation({ position: POSITION, reducesMotion: false });
  const shakeEnd = SHAKE_ANIMATION.durationMs / options.duration;

  it('shakes for 200 ms, then slides back to the square in the time of a move', () => {
    expect(options.duration).toBe(SHAKE_ANIMATION.durationMs + MOVE_ANIMATION.durationMs);
    expect(keyframes.at(0)).toEqual({ translate: '90px -12px', offset: 0 });
    expect(keyframes.at(-2)).toEqual({
      translate: '90px -12px',
      offset: shakeEnd,
      easing: MOVE_ANIMATION.easing,
    });
    expect(keyframes.at(-1)).toEqual({ translate: '0px 0px', offset: 1 });
  });

  it('swings 6 px to the right and to the left, in turn, where the piece was let go', () => {
    const swings = keyframes.slice(1, -2);

    expect(swings.map(({ translate }) => translate)).toEqual([
      '96px -12px',
      '84px -12px',
      '96px -12px',
      '84px -12px',
    ]);
    expect(swings).toHaveLength(SHAKE_ANIMATION.swingCount);
  });

  it('spreads the swings evenly over the shake, in order', () => {
    const offsets = keyframes.map(({ offset }) => offset);

    expect(offsets).toEqual([...offsets].sort((a, b) => a - b));
    const swingOffsets = keyframes.slice(1, -2).map(({ offset }) => offset);
    expect(swingOffsets[0]).toBeCloseTo(shakeEnd / (SHAKE_ANIMATION.swingCount + 1));
    expect(swingOffsets.at(-1)).toBeLessThan(shakeEnd);
  });

  it('fades the piece in on its square when the page reduces its motion', () => {
    const reduced = getShakeAnimation({ position: POSITION, reducesMotion: true });

    expect(reduced.keyframes).toEqual([{ opacity: 0 }, { opacity: 1 }]);
    expect(reduced.options.duration).toBe(FADE_ANIMATION.durationMs);
  });
});
