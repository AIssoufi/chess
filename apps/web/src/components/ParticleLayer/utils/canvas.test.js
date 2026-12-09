import { afterEach, describe, expect, it, vi } from 'vitest';
import { PARTICLE_SHAPES } from '../constants.js';
import { createFakeContext } from '../test-utils.js';
import { linear } from './easing.js';
import {
  drawParticle,
  fitCanvas,
  getCenterInLayer,
  readPixelRatio,
  readTokenColors,
} from './canvas.js';

/** A shard of 6 px with corners of 2 px. */
const SHARD = Object.freeze({
  shape: PARTICLE_SHAPES.rectangle,
  color: '#e3b448',
  startMs: 0,
  durationMs: 1000,
  easing: linear,
  from: Object.freeze({ x: 0, y: 0 }),
  to: Object.freeze({ x: 0, y: 0 }),
  width: 6,
  height: 10,
  cornerRadius: 2,
  lineWidth: 0,
  scale: Object.freeze([1, 1]),
  opacity: Object.freeze([1, 1]),
  rotation: Object.freeze([0, 0]),
});

/** A white ring as wide as a square of 64 px, with a line of 3 px. */
const RING = Object.freeze({
  ...SHARD,
  shape: PARTICLE_SHAPES.ring,
  color: '#fbf8f1',
  width: 64,
  height: 64,
  lineWidth: 3,
});

/** Where the particle is and how it looks. */
const FRAME = Object.freeze({ x: 40, y: 50, scale: 0.5, opacity: 0.8, rotation: 1 });

/** Builds a canvas whose box on the screen is 300 × 200 CSS pixels. */
function createCanvas() {
  const canvas = document.createElement('canvas');
  Object.defineProperty(canvas, 'clientWidth', { value: 300 });
  Object.defineProperty(canvas, 'clientHeight', { value: 200 });
  return canvas;
}

/** Reads the names of the calls of a fake context, in order. */
function readCallNames(context) {
  return context.calls.map(({ name }) => name);
}

describe('readPixelRatio', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('reads the pixel ratio of the window', () => {
    vi.stubGlobal('devicePixelRatio', 2);

    expect(readPixelRatio()).toBe(2);
  });

  it.each([
    ['no ratio', 0],
    ['a negative ratio', -2],
    ['a ratio that is not a number', Number.NaN],
    ['a missing ratio', undefined],
  ])('falls back to 1 for %s', (_, ratio) => {
    vi.stubGlobal('devicePixelRatio', ratio);

    expect(readPixelRatio()).toBe(1);
  });
});

describe('readTokenColors', () => {
  afterEach(() => {
    document.head.replaceChildren();
  });

  it('reads the colors of the tokens where the element sits, without their spaces', () => {
    // happy-dom passes no custom property down to the children, as browsers do: the rule sets it
    // on the canvas itself.
    const theme = document.head.appendChild(document.createElement('style'));
    theme.textContent = 'canvas { --brass: #e3b448 ; }';
    const canvas = document.body.appendChild(document.createElement('canvas'));

    expect(readTokenColors({ element: canvas, tokens: ['--brass'] })).toEqual({
      '--brass': '#e3b448',
    });
    canvas.remove();
  });

  it('gives an empty color for a token the theme does not set, and nothing for no token', () => {
    const canvas = document.body.appendChild(document.createElement('canvas'));

    expect(readTokenColors({ element: canvas, tokens: ['--missing'] })).toEqual({
      '--missing': '',
    });
    expect(readTokenColors({ element: canvas, tokens: [] })).toEqual({});
    canvas.remove();
  });
});

describe('getCenterInLayer', () => {
  it('finds the center of a box from the top left corner of the layer', () => {
    expect(
      getCenterInLayer({
        box: { left: 140, top: 90, width: 60, height: 60 },
        layerBox: { left: 40, top: 30, width: 800, height: 600 },
      })
    ).toEqual({ x: 130, y: 90 });
  });

  it('finds a center above or left of the layer, once the page has scrolled', () => {
    expect(
      getCenterInLayer({
        box: { left: 0, top: -100, width: 20, height: 20 },
        layerBox: { left: 10, top: 0, width: 800, height: 600 },
      })
    ).toEqual({ x: 0, y: -90 });
  });
});

describe('fitCanvas', () => {
  it('gives the canvas the pixels of its box, and draws in CSS pixels', () => {
    const canvas = createCanvas();
    const context = createFakeContext();

    fitCanvas({ canvas, context, pixelRatio: 2 });

    expect([canvas.width, canvas.height]).toEqual([600, 400]);
    expect(context.calls).toEqual([
      expect.objectContaining({ name: 'setTransform', args: [2, 0, 0, 2, 0, 0] }),
    ]);
  });

  it('wipes a canvas that has the right size already', () => {
    const canvas = createCanvas();
    const context = createFakeContext();
    fitCanvas({ canvas, context, pixelRatio: 1 });
    context.calls.length = 0;

    fitCanvas({ canvas, context, pixelRatio: 1 });

    expect(readCallNames(context)).toEqual(['setTransform', 'clearRect', 'setTransform']);
    expect(context.calls[1].args).toEqual([0, 0, 300, 200]);
  });

  it('rounds the pixels of a fractional ratio', () => {
    const canvas = createCanvas();

    fitCanvas({ canvas, context: createFakeContext(), pixelRatio: 1.5 });

    expect([canvas.width, canvas.height]).toEqual([450, 300]);
  });
});

describe('drawParticle', () => {
  it('fills a rectangle with rounded corners, centered on its frame', () => {
    const context = createFakeContext();

    drawParticle({ context, particle: SHARD, frame: FRAME });

    expect(readCallNames(context)).toEqual([
      'save',
      'translate',
      'rotate',
      'scale',
      'beginPath',
      'roundRect',
      'fill',
      'restore',
    ]);
    expect(context.calls[1].args).toEqual([40, 50]);
    expect(context.calls[2].args).toEqual([1]);
    expect(context.calls[3].args).toEqual([0.5, 0.5]);
    expect(context.calls[5].args).toEqual([-3, -5, 6, 10, 2]);
    expect(context.calls[6].state).toMatchObject({ fillStyle: '#e3b448', globalAlpha: 0.8 });
  });

  it('fills a plain rectangle where the browser draws no rounded one', () => {
    const context = createFakeContext();
    delete context.roundRect;

    drawParticle({ context, particle: SHARD, frame: FRAME });

    expect(context.countCalls('rect')).toBe(1);
    expect(context.calls.find(({ name }) => name === 'rect').args).toEqual([-3, -5, 6, 10]);
    expect(context.countCalls('fill')).toBe(1);
  });

  it('strokes a ring whose line stays inside its width', () => {
    const context = createFakeContext();

    drawParticle({ context, particle: RING, frame: FRAME });

    const arc = context.calls.find(({ name }) => name === 'arc');
    expect(arc.args).toEqual([0, 0, 30.5, 0, 2 * Math.PI]);
    expect(context.calls.find(({ name }) => name === 'stroke').state).toMatchObject({
      strokeStyle: '#fbf8f1',
      lineWidth: 3,
    });
    expect(context.countCalls('fill')).toBe(0);
  });

  it('draws a ring thinner than its line as a dot, rather than throw', () => {
    const context = createFakeContext();

    drawParticle({ context, particle: { ...RING, width: 2 }, frame: FRAME });

    expect(context.calls.find(({ name }) => name === 'arc').args[2]).toBe(0);
  });

  it('draws nothing of a particle without a color', () => {
    const context = createFakeContext();

    drawParticle({ context, particle: { ...SHARD, color: '' }, frame: FRAME });

    expect(context.calls).toEqual([]);
  });
});
