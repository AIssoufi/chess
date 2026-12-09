import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PARTICLE_SHAPES } from '../constants.js';
import { createFakeContext, stubAnimationFrames } from '../test-utils.js';
import { linear } from './easing.js';
import { createParticleLoop } from './loop.js';

/**
 * Builds a confetto that falls over the given time.
 *
 * @param {{ startMs?: number, durationMs?: number }} [times] Its start and its duration.
 */
function createConfetto({ startMs = 0, durationMs = 1000 } = {}) {
  return {
    shape: PARTICLE_SHAPES.rectangle,
    color: '#e3b448',
    startMs,
    durationMs,
    easing: linear,
    from: { x: 10, y: -60 },
    to: { x: 10, y: 860 },
    width: 6,
    height: 10,
    cornerRadius: 2,
    lineWidth: 0,
    scale: [1, 1],
    opacity: [1, 1],
    rotation: [0, 1],
  };
}

/** Builds a canvas of 300 × 200 CSS pixels that draws on a fake context. */
function createCanvas(context) {
  const canvas = document.createElement('canvas');
  Object.defineProperty(canvas, 'clientWidth', { value: 300 });
  Object.defineProperty(canvas, 'clientHeight', { value: 200 });
  canvas.getContext = vi.fn(() => context);
  return canvas;
}

describe('createParticleLoop', () => {
  let frames;
  let context;
  let canvas;
  let loop;

  beforeEach(() => {
    frames = stubAnimationFrames();
    context = createFakeContext();
    canvas = createCanvas(context);
    loop = createParticleLoop({ getCanvas: () => canvas });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('asks for no frame while it has no particle', () => {
    expect(frames.countPending()).toBe(0);
  });

  it('asks for one frame when particles come, however many come', () => {
    loop.add([createConfetto()]);
    loop.add([createConfetto(), createConfetto()]);

    expect(window.requestAnimationFrame).toHaveBeenCalledTimes(1);
    expect(frames.countPending()).toBe(1);
  });

  it('draws each moving particle on a wiped canvas of the size of its box', () => {
    loop.add([createConfetto(), createConfetto()]);

    frames.runFrame(500);

    expect(canvas.getContext).toHaveBeenCalledWith('2d');
    expect([canvas.width, canvas.height]).toEqual([300, 200]);
    expect(context.countCalls('roundRect')).toBe(2);
    expect(frames.countPending()).toBe(1);
  });

  it('skips a particle that has not started yet, and keeps it', () => {
    loop.add([createConfetto({ startMs: 800 })]);

    frames.runFrame(500);
    expect(context.countCalls('roundRect')).toBe(0);
    expect(frames.countPending()).toBe(1);

    frames.runFrame(900);
    expect(context.countCalls('roundRect')).toBe(1);
  });

  it('forgets the particles past their end, wipes them and stops asking for frames', () => {
    loop.add([createConfetto({ durationMs: 1000 }), createConfetto({ durationMs: 2000 })]);
    frames.runFrame(1500);
    expect(context.countCalls('roundRect')).toBe(1);

    context.calls.length = 0;
    frames.runFrame(2500);

    expect(context.countCalls('roundRect')).toBe(0);
    expect(context.countCalls('clearRect')).toBe(1);
    expect(frames.countPending()).toBe(0);
  });

  it('starts again when particles come after it stopped', () => {
    loop.add([createConfetto()]);
    frames.runFrame(2000);
    expect(frames.countPending()).toBe(0);

    loop.add([createConfetto({ startMs: 2000 })]);

    expect(frames.countPending()).toBe(1);
  });

  it.each([
    ['no list', undefined],
    ['an empty list', []],
    ['a value that is not a list', 'confetti'],
  ])('asks for no frame for %s', (_, particles) => {
    loop.add(particles);

    expect(frames.countPending()).toBe(0);
  });

  it('clears the particles, stops the frames and wipes the canvas', () => {
    loop.add([createConfetto()]);
    frames.runFrame(100);
    context.calls.length = 0;

    loop.clear();

    expect(window.cancelAnimationFrame).toHaveBeenCalledTimes(1);
    expect(frames.countPending()).toBe(0);
    expect(context.countCalls('clearRect')).toBe(1);
  });

  it('clears an idle loop without cancelling a frame', () => {
    loop.clear();

    expect(window.cancelAnimationFrame).not.toHaveBeenCalled();
    expect(frames.countPending()).toBe(0);
  });

  it('forgets its particles when the canvas is gone or draws nothing, and clears quietly', () => {
    const gone = createParticleLoop({ getCanvas: () => null });
    gone.add([createConfetto()]);
    frames.runFrame(100);
    expect(frames.countPending()).toBe(0);
    expect(() => gone.clear()).not.toThrow();

    const blank = createParticleLoop({ getCanvas: () => createCanvas(null) });
    blank.add([createConfetto()]);
    frames.runFrame(100);
    expect(frames.countPending()).toBe(0);
  });
});
