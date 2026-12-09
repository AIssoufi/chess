import { describe, expect, it } from 'vitest';
import { CAPTURE_SHARDS, CONFETTI_RAIN, PARTICLE_SHAPES } from '../constants.js';
import { createCaptureBurst, createConfettiRain } from './effects.js';

/** The colors of the dark theme, by token. */
const COLORS = Object.freeze({
  '--brass': '#e3b448',
  '--piece-white': '#fbf8f1',
  '--sage': '#8fb89f',
  '--coral': '#f07a62',
  '--board-light': '#dcd3be',
});

/** A square of 64 px, the size of the squares of the "Effets" artboard. */
const SQUARE_SIZE = 64;

/** The center of the square, in the layer. */
const CENTER = Object.freeze({ x: 300, y: 200 });

/** When the effects start, on the clock of `performance.now()`. */
const START_MS = 1000;

/** Builds the burst of a capture on the square of 64 px. */
function burst(overrides = {}) {
  return createCaptureBurst({
    center: CENTER,
    squareSize: SQUARE_SIZE,
    colors: COLORS,
    startMs: START_MS,
    ...overrides,
  });
}

/** Builds the rain of confetti on a layer of 1,000 × 800 px. */
function rain(overrides = {}) {
  return createConfettiRain({
    width: 1000,
    height: 800,
    colors: COLORS,
    startMs: START_MS,
    ...overrides,
  });
}

describe('createCaptureBurst', () => {
  it('starts with a white ripple as wide as the square, with a line of 3 px', () => {
    const [ripple] = burst();

    expect(ripple).toMatchObject({
      shape: PARTICLE_SHAPES.ring,
      color: '#fbf8f1',
      startMs: START_MS,
      durationMs: 1600,
      from: CENTER,
      to: CENTER,
      width: 64,
      lineWidth: 3,
      scale: [0.3, 1.8],
      opacity: [0.9, 0],
    });
    expect(ripple.easing(1)).toBe(1);
  });

  it('then bursts 12 shards of 6 px with corners of 2 px, white and brass in turn', () => {
    const shards = burst().slice(1);

    expect(shards).toHaveLength(12);
    for (const shard of shards) {
      expect(shard).toMatchObject({
        shape: PARTICLE_SHAPES.rectangle,
        startMs: START_MS,
        durationMs: 1600,
        from: CENTER,
        width: 6,
        height: 6,
        cornerRadius: 2,
        scale: [1, 0.2],
        opacity: [1, 0],
        rotation: [0, 0],
      });
    }
    expect(shards.map(({ color }) => color).slice(0, 4)).toEqual([
      '#fbf8f1',
      '#e3b448',
      '#fbf8f1',
      '#e3b448',
    ]);
  });

  it('sends the shards around an oval, 54 px across and 44 px up or down', () => {
    const shards = burst().slice(1);
    const quarter = CAPTURE_SHARDS.count / 4;

    expect(shards[0].to.x).toBeCloseTo(354);
    expect(shards[0].to.y).toBeCloseTo(200);
    expect(shards[quarter].to.x).toBeCloseTo(300);
    expect(shards[quarter].to.y).toBeCloseTo(244);
    expect(shards[2 * quarter].to.x).toBeCloseTo(246);
    expect(shards[3 * quarter].to.y).toBeCloseTo(156);
  });

  it('follows the size of the square', () => {
    const [ripple, shard] = burst({ squareSize: 128 });

    expect(ripple.width).toBe(128);
    expect(ripple.lineWidth).toBe(6);
    expect(shard.width).toBe(12);
    expect(shard.to.x).toBeCloseTo(408);
  });

  it('eases the shards and the ripple on the curves of the artboard', () => {
    const [ripple, shard] = burst();

    // cubic-bezier(.15,.8,.3,1) and cubic-bezier(.2,.7,.3,1) at half their time.
    expect(shard.easing(0.5)).toBeCloseTo(0.934, 3);
    expect(ripple.easing(0.5)).toBeCloseTo(0.91, 3);
  });

  it('leaves the color of a token the theme does not set empty, so that it draws nothing', () => {
    const particles = burst({ colors: { '--brass': '#e3b448' } });

    expect(particles[0].color).toBe('');
    expect(particles[2].color).toBe('#e3b448');
    expect(burst({ colors: undefined }).every(({ color }) => color === '')).toBe(true);
    expect(burst({ colors: { '--piece-white': 42 } })[0].color).toBe('');
  });

  it.each([
    ['a square of no size', { squareSize: 0 }],
    ['a negative square', { squareSize: -64 }],
    ['a square that is not a number', { squareSize: Number.NaN }],
    ['an infinite square', { squareSize: Number.POSITIVE_INFINITY }],
    ['a missing center', { center: undefined }],
    ['a center that is not a number', { center: { x: Number.NaN, y: 4 } }],
    ['a start that is not a number', { startMs: Number.NaN }],
  ])('bursts nothing for %s', (_, overrides) => {
    expect(burst(overrides)).toEqual([]);
  });
});

describe('createConfettiRain', () => {
  it('drops 36 confetti in the colors of the board, in turn', () => {
    const confetti = rain();

    expect(confetti).toHaveLength(CONFETTI_RAIN.count);
    expect(confetti.slice(0, 6).map(({ color }) => color)).toEqual([
      '#e3b448',
      '#fbf8f1',
      '#8fb89f',
      '#f07a62',
      '#dcd3be',
      '#e3b448',
    ]);
  });

  it('gives them the sizes of the "Victoire" artboard, with corners of 2 px', () => {
    const confetti = rain();

    expect(confetti.slice(0, 4).map(({ width, height }) => [width, height])).toEqual([
      [6, 10],
      [9, 13],
      [12, 16],
      [6, 19],
    ]);
    expect(confetti.every(({ cornerRadius }) => cornerRadius === 2)).toBe(true);
  });

  it('spreads them across the layer, from 60 px above it to 60 px below it', () => {
    const confetti = rain();

    expect(confetti.slice(0, 3).map(({ from }) => from.x)).toEqual([0, 370, 740]);
    for (const { from, to } of confetti) {
      expect(from.x).toBeGreaterThanOrEqual(0);
      expect(from.x).toBeLessThan(1000);
      expect(to.x).toBe(from.x);
      expect(from.y).toBe(-60);
      expect(to.y).toBe(860);
    }
  });

  it('turns each one by 620° on its way, at a steady pace, whole and opaque', () => {
    const [confetto] = rain();

    expect(confetto.rotation[1]).toBeCloseTo((620 / 180) * Math.PI);
    expect(confetto.easing(0.3)).toBe(0.3);
    expect(confetto.scale).toEqual([1, 1]);
    expect(confetto.opacity).toEqual([1, 1]);
  });

  it('starts them in turn, all gone when the 3 s of the rain end', () => {
    const confetti = rain();
    const starts = confetti.map(({ startMs }) => startMs);
    const ends = confetti.map(({ startMs, durationMs }) => startMs + durationMs);

    expect(Math.min(...starts)).toBe(START_MS);
    expect(Math.max(...ends)).toBeLessThanOrEqual(START_MS + CONFETTI_RAIN.durationMs);
    expect(new Set(starts).size).toBeGreaterThan(CONFETTI_RAIN.count / 2);
    expect(confetti.map(({ durationMs }) => durationMs).slice(0, 5)).toEqual(
      CONFETTI_RAIN.fallDurationsMs
    );
  });

  it.each([
    ['a layer of no width', { width: 0 }],
    ['a layer of no height', { height: 0 }],
    ['a negative height', { height: -10 }],
    ['a width that is not a number', { width: Number.NaN }],
    ['a missing height', { height: undefined }],
    ['a start that is not a number', { startMs: undefined }],
  ])('drops nothing on %s', (_, overrides) => {
    expect(rain(overrides)).toEqual([]);
  });

  it('leaves the colors empty without the colors of the theme', () => {
    expect(rain({ colors: {} }).every(({ color }) => color === '')).toBe(true);
  });
});
