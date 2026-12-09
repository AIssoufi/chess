import { vi } from 'vitest';

/**
 * @typedef {object} ContextCall
 * @property {string} name The method called, such as `'roundRect'`.
 * @property {unknown[]} args Its arguments.
 * @property {{ fillStyle: string, strokeStyle: string, lineWidth: number, globalAlpha: number }}
 *   state The colors, line and opacity of the context when it was called.
 */

/** The methods of a 2D context that the particle layer calls. */
const CONTEXT_METHODS = Object.freeze([
  'save',
  'restore',
  'translate',
  'rotate',
  'scale',
  'beginPath',
  'arc',
  'stroke',
  'roundRect',
  'rect',
  'fill',
  'setTransform',
  'clearRect',
]);

/**
 * Builds a 2D context that records its calls, since happy-dom draws nothing on a canvas.
 *
 * @returns {CanvasRenderingContext2D & { calls: ContextCall[], countCalls: (name: string) =>
 *   number }} The context; `calls` lists every call, in order.
 */
export function createFakeContext() {
  const context = {
    calls: [],
    fillStyle: '',
    strokeStyle: '',
    lineWidth: 1,
    globalAlpha: 1,
    countCalls: (name) => context.calls.filter((call) => call.name === name).length,
  };
  for (const name of CONTEXT_METHODS) {
    context[name] = (...args) => {
      const { fillStyle, strokeStyle, lineWidth, globalAlpha } = context;
      context.calls.push({ name, args, state: { fillStyle, strokeStyle, lineWidth, globalAlpha } });
    };
  }
  return context;
}

/**
 * Lets every canvas of the page draw on one fake context, which the test reads.
 *
 * @returns {ReturnType<typeof createFakeContext>} The context.
 */
export function stubCanvasContext() {
  const context = createFakeContext();
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(context);
  return context;
}

/**
 * Gives every element a box on the screen, and every canvas a size, since happy-dom lays nothing
 * out and the layer draws nothing in a box of no size.
 *
 * @param {object} params
 * @param {{ left: number, top: number, width: number, height: number }} params.box The box of
 *   every element on the screen, such as a square of the board.
 * @param {{ width: number, height: number }} params.canvasSize The size of every canvas, in CSS
 *   pixels.
 * @returns {() => void} Takes the sizes of the canvases back; `vi.restoreAllMocks` takes back the
 *   boxes.
 */
export function stubLayout({ box, canvasSize }) {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(box);
  Object.defineProperty(HTMLCanvasElement.prototype, 'clientWidth', {
    configurable: true,
    get: () => canvasSize.width,
  });
  Object.defineProperty(HTMLCanvasElement.prototype, 'clientHeight', {
    configurable: true,
    get: () => canvasSize.height,
  });
  return () => {
    delete HTMLCanvasElement.prototype.clientWidth;
    delete HTMLCanvasElement.prototype.clientHeight;
  };
}

/**
 * @typedef {object} AnimationFrames
 * @property {(nowMs: number) => void} runFrame Runs the frames asked for so far, at a time on the
 *   clock of `performance.now()`.
 * @property {() => number} countPending Counts the frames asked for and not run yet.
 */

/**
 * Holds the frames that the page asks for with `requestAnimationFrame` until the test runs them,
 * at the times it chooses.
 *
 * @returns {AnimationFrames} The frames.
 */
export function stubAnimationFrames() {
  const callbacks = new Map();
  let lastId = 0;
  vi.spyOn(window, 'requestAnimationFrame').mockImplementation((callback) => {
    lastId += 1;
    callbacks.set(lastId, callback);
    return lastId;
  });
  vi.spyOn(window, 'cancelAnimationFrame').mockImplementation((id) => callbacks.delete(id));
  return {
    runFrame(nowMs) {
      const pending = [...callbacks.values()];
      callbacks.clear();
      for (const callback of pending) callback(nowMs);
    },
    countPending: () => callbacks.size,
  };
}
