import { describe, expect, it } from 'vitest';
import { MIN_DISMISS_OFFSET_PX } from './constants.js';
import { getDragOffset, isDismissDrag } from './utils.js';

describe('getDragOffset', () => {
  it('measures a drag down', () => {
    expect(getDragOffset({ startY: 600, y: 680 })).toBe(80);
    expect(getDragOffset({ startY: 600, y: 601 })).toBe(1);
  });

  it('leaves the sheet in place for a drag up or no drag', () => {
    expect(getDragOffset({ startY: 600, y: 600 })).toBe(0);
    expect(getDragOffset({ startY: 600, y: 550 })).toBe(0);
  });

  it.each([
    [Number.NaN, 600],
    [600, Number.NaN],
    [undefined, 600],
    [600, undefined],
    [Number.POSITIVE_INFINITY, 600],
    [600, Number.POSITIVE_INFINITY],
  ])('leaves the sheet in place for the positions %j and %j', (startY, y) => {
    expect(getDragOffset({ startY, y })).toBe(0);
  });
});

describe('isDismissDrag', () => {
  it('closes a tall sheet past a quarter of its height, at its exact edge', () => {
    expect(isDismissDrag({ offset: 99, height: 400 })).toBe(false);
    expect(isDismissDrag({ offset: 100, height: 400 })).toBe(true);
    expect(isDismissDrag({ offset: 101, height: 400 })).toBe(true);
  });

  it('asks a short sheet for the least distance, at its exact edge', () => {
    expect(isDismissDrag({ offset: MIN_DISMISS_OFFSET_PX - 1, height: 160 })).toBe(false);
    expect(isDismissDrag({ offset: MIN_DISMISS_OFFSET_PX, height: 160 })).toBe(true);
  });

  it.each([0, -10, Number.NaN, undefined, null, Number.POSITIVE_INFINITY])(
    'asks for the least distance for the height %j',
    (height) => {
      expect(isDismissDrag({ offset: MIN_DISMISS_OFFSET_PX - 1, height })).toBe(false);
      expect(isDismissDrag({ offset: MIN_DISMISS_OFFSET_PX, height })).toBe(true);
    }
  );

  it.each([0, -100, Number.NaN, undefined, null, Number.POSITIVE_INFINITY])(
    'keeps the sheet open for the distance %j',
    (offset) => {
      expect(isDismissDrag({ offset, height: 400 })).toBe(false);
    }
  );
});
