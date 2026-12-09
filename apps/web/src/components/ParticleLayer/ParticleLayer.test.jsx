import { render } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MOTION_ATTRIBUTE } from '../../design-system/motion/constants.js';
import { CAPTURE_SHARDS, CONFETTI_RAIN } from './constants.js';
import { ParticleLayer } from './ParticleLayer.jsx';
import { stubAnimationFrames, stubCanvasContext } from './test-utils.js';

/**
 * The colors of the dark theme, set on the canvas itself: happy-dom passes no custom property
 * down to the children, as browsers do.
 */
const THEME_RULE = `.particle-layer {
  --brass: #e3b448;
  --piece-white: #fbf8f1;
  --sage: #8fb89f;
  --coral: #f07a62;
  --board-light: #dcd3be;
}`;

/** The box of a square of 64 px on the screen, 100 px from the left and 40 px from the top. */
const SQUARE_BOX = Object.freeze({ left: 100, top: 40, width: 64, height: 64 });

/** The time of the screen when an effect starts, on the clock of `performance.now()`. */
const START_MS = 5000;

/** Renders the layer, 800 × 600 px from the top left corner of the window, with its handle. */
function renderLayer() {
  const ref = createRef();
  const view = render(<ParticleLayer ref={ref} />);
  const canvas = view.container.querySelector('canvas');
  Object.defineProperty(canvas, 'clientWidth', { value: 800 });
  Object.defineProperty(canvas, 'clientHeight', { value: 600 });
  canvas.getBoundingClientRect = () => ({ left: 0, top: 0, width: 800, height: 600 });
  return { ...view, ref, canvas };
}

describe('ParticleLayer', () => {
  let frames;
  let context;

  beforeEach(() => {
    const theme = document.head.appendChild(document.createElement('style'));
    theme.textContent = THEME_RULE;
    frames = stubAnimationFrames();
    context = stubCanvasContext();
    vi.spyOn(window.performance, 'now').mockReturnValue(START_MS);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.head.replaceChildren();
    document.documentElement.removeAttribute(MOTION_ATTRIBUTE);
  });

  it('renders a canvas that screen readers skip and the keyboard never reaches', () => {
    const { canvas } = renderLayer();

    expect(canvas).toHaveProperty('className', 'particle-layer');
    expect(canvas.getAttribute('aria-hidden')).toBe('true');
    expect(canvas.hasAttribute('tabindex')).toBe(false);
  });

  it('renders without props and draws nothing until asked', () => {
    expect(() => render(<ParticleLayer />)).not.toThrow();
    expect(frames.countPending()).toBe(0);
    expect(context.calls).toEqual([]);
  });

  it('bursts a captured piece into its ripple and its 12 shards from the center of its square', () => {
    const { ref } = renderLayer();

    ref.current.burst(SQUARE_BOX);
    frames.runFrame(START_MS + 100);

    const arc = context.calls.find(({ name }) => name === 'arc');
    expect(arc.state).toMatchObject({ strokeStyle: '#fbf8f1', lineWidth: 3 });
    expect(context.calls.find(({ name }) => name === 'translate').args).toEqual([132, 72]);
    const shards = context.calls.filter(({ name }) => name === 'fill');
    expect(shards).toHaveLength(CAPTURE_SHARDS.count);
    expect(new Set(shards.map(({ state }) => state.fillStyle))).toEqual(
      new Set(['#fbf8f1', '#e3b448'])
    );
  });

  it('lets the burst fade, then stops drawing', () => {
    const { ref } = renderLayer();

    ref.current.burst(SQUARE_BOX);
    frames.runFrame(START_MS + CAPTURE_SHARDS.durationMs + 1);

    expect(context.countCalls('fill')).toBe(0);
    expect(frames.countPending()).toBe(0);
  });

  it('drops the confetti of a win across the layer, in the colors of the board', () => {
    const { ref } = renderLayer();

    ref.current.rain();
    frames.runFrame(START_MS + CONFETTI_RAIN.durationMs / 2);

    const fills = context.calls.filter(({ name }) => name === 'fill');
    expect(fills.length).toBeGreaterThan(0);
    expect(fills.length).toBeLessThanOrEqual(CONFETTI_RAIN.count);
    expect(new Set(fills.map(({ state }) => state.fillStyle)).size).toBeGreaterThan(1);
    expect(frames.countPending()).toBe(1);

    frames.runFrame(START_MS + CONFETTI_RAIN.durationMs + 1);
    expect(frames.countPending()).toBe(0);
  });

  it('wipes every particle when asked', () => {
    const { ref } = renderLayer();
    ref.current.rain();

    ref.current.clear();

    expect(frames.countPending()).toBe(0);
  });

  it('draws nothing when the page reduces its motion', () => {
    document.documentElement.setAttribute(MOTION_ATTRIBUTE, 'reduced');
    const { ref } = renderLayer();

    ref.current.burst(SQUARE_BOX);
    ref.current.rain();

    expect(frames.countPending()).toBe(0);
    expect(context.calls).toEqual([]);
  });

  it.each([
    ['no box', undefined],
    ['a box of no size', { left: 0, top: 0, width: 0, height: 0 }],
    ['a box that is not one', 'e4'],
  ])('bursts nothing for %s', (_, box) => {
    const { ref } = renderLayer();

    ref.current.burst(box);

    expect(frames.countPending()).toBe(0);
  });

  it('stops drawing once it leaves the page', () => {
    const { ref, unmount } = renderLayer();
    const handle = ref.current;
    handle.rain();

    unmount();

    expect(frames.countPending()).toBe(0);
    expect(() => {
      handle.rain();
      handle.clear();
    }).not.toThrow();
    expect(frames.countPending()).toBe(0);
  });
});
