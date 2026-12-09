import { describe, expect, it } from 'vitest';
import { createCubicBezier, interpolate, linear } from './easing.js';

/** The `ease` timing function of CSS. */
const EASE = Object.freeze({ x1: 0.25, y1: 0.1, x2: 0.25, y2: 1 });

describe('createCubicBezier', () => {
  it('follows the curve of CSS, such as ease at half its time', () => {
    const ease = createCubicBezier(EASE);

    expect(ease(0.5)).toBeCloseTo(0.8024, 4);
  });

  it('gives a straight line for the control points of a linear curve', () => {
    const straight = createCubicBezier({ x1: 0, y1: 0, x2: 1, y2: 1 });

    for (const progress of [0.1, 0.3, 0.75]) expect(straight(progress)).toBeCloseTo(progress, 5);
  });

  it('starts at 0 and ends at 1', () => {
    const ease = createCubicBezier(EASE);

    expect(ease(0)).toBe(0);
    expect(ease(1)).toBe(1);
  });

  it('grows with the time, as an ease-out curve that moves most at first', () => {
    const shards = createCubicBezier({ x1: 0.15, y1: 0.8, x2: 0.3, y2: 1 });
    const values = [0.1, 0.25, 0.5, 0.9].map((progress) => shards(progress));

    expect(values).toEqual([...values].sort((first, second) => first - second));
    expect(shards(0.25)).toBeGreaterThan(0.7);
  });

  it('clamps a time before the start or after the end, and a time that is not a number', () => {
    const ease = createCubicBezier(EASE);

    expect(ease(-0.5)).toBe(0);
    expect(ease(1.5)).toBe(1);
    expect(ease(Number.NaN)).toBe(0);
    expect(ease(undefined)).toBe(0);
  });
});

describe('linear', () => {
  it('gives the share of the time spent', () => {
    expect(linear(0.4)).toBe(0.4);
  });

  it('clamps a time out of 0 and 1, and a time that is not a number', () => {
    expect(linear(-1)).toBe(0);
    expect(linear(2)).toBe(1);
    expect(linear(Number.NaN)).toBe(0);
  });
});

describe('interpolate', () => {
  it('finds the value at a share of the way', () => {
    expect(interpolate({ range: [1, 0.2], progress: 0.5 })).toBeCloseTo(0.6);
    expect(interpolate({ range: [-60, 900], progress: 0 })).toBe(-60);
    expect(interpolate({ range: [-60, 900], progress: 1 })).toBe(900);
  });

  it('keeps a value that does not change', () => {
    expect(interpolate({ range: [1, 1], progress: 0.3 })).toBe(1);
  });
});
