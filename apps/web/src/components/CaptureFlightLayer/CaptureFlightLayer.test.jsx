import { render } from '@testing-library/react';
import { createRef } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { MOTION_ATTRIBUTE, MOTIONS } from '../../design-system/motion/constants.js';
import { CAPTURE_FLIGHT } from './constants.js';
import { CaptureFlightLayer } from './CaptureFlightLayer.jsx';

/** A knight of black, taken. */
const BLACK_KNIGHT = Object.freeze({ type: 'knight', color: 'black' });

/** The flying piece, 60 px tall, laid at the top left corner of the window. */
const PIECE_BOX = Object.freeze({ left: 0, top: 0, width: 60, height: 60 });

/** The glyph of the piece taken on its square, centered on (130, 130). */
const SQUARE_GLYPH_BOX = Object.freeze({ left: 100, top: 100, width: 60, height: 60 });

/** Its place in the reserve, 18 px tall, centered on (408, 29). */
const RESERVE_GLYPH_BOX = Object.freeze({ left: 400, top: 20, width: 16, height: 18 });

/**
 * Renders the layer with its handle, and a glyph of the reserve where the piece lands, whose
 * animations a spy records.
 */
function renderLayer() {
  const ref = createRef();
  const view = render(<CaptureFlightLayer ref={ref} />);
  const layer = view.container.querySelector('.capture-flight-layer');
  const landing = document.body.appendChild(document.createElement('span'));
  landing.getBoundingClientRect = () => RESERVE_GLYPH_BOX;
  landing.animate = vi.fn(() => ({}));
  return { ...view, ref, layer, landing };
}

/** Lets each flying piece measure PIECE_BOX, and records its animation. */
function stubFlyingPieces() {
  const animations = [];
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockReturnValue(PIECE_BOX);
  const animate = vi.spyOn(Element.prototype, 'animate').mockImplementation(() => {
    const animation = {};
    animations.push(animation);
    return animation;
  });
  return { animate, animations };
}

describe('CaptureFlightLayer', () => {
  let flyingPieces;

  beforeEach(() => {
    flyingPieces = stubFlyingPieces();
  });

  afterEach(() => {
    vi.restoreAllMocks();
    document.body.replaceChildren();
    document.documentElement.removeAttribute(MOTION_ATTRIBUTE);
  });

  it('renders an empty layer that screen readers skip, without props', () => {
    const { container } = render(<CaptureFlightLayer />);

    const layer = container.firstElementChild;
    expect(layer.className).toBe('capture-flight-layer');
    expect(layer.getAttribute('aria-hidden')).toBe('true');
    expect(layer.childElementCount).toBe(0);
  });

  it('flies the piece taken from its square to its place in the reserve', () => {
    const { ref, layer, landing } = renderLayer();

    ref.current.fly({ piece: BLACK_KNIGHT, from: SQUARE_GLYPH_BOX, to: landing });

    const piece = layer.firstElementChild;
    expect(piece.className).toBe('capture-flight-layer__piece ec-piece ec-piece--black');
    expect(piece.textContent).toMatch(/^♞/);
    expect(flyingPieces.animate).toHaveBeenCalledTimes(1);
    expect(flyingPieces.animate.mock.contexts[0]).toBe(piece);
    expect(flyingPieces.animate).toHaveBeenCalledWith(
      [
        { transform: 'translate(100px, 100px) scale(1)' },
        { transform: 'translate(378px, -1px) scale(0.3)' },
      ],
      { duration: CAPTURE_FLIGHT.durationMs, easing: CAPTURE_FLIGHT.easing, fill: 'forwards' }
    );
  });

  it('hides its place in the reserve until it lands', () => {
    const { ref, landing } = renderLayer();

    ref.current.fly({ piece: BLACK_KNIGHT, from: SQUARE_GLYPH_BOX, to: landing });

    expect(landing.animate).toHaveBeenCalledWith([{ opacity: 0 }, { opacity: 0 }], {
      duration: CAPTURE_FLIGHT.durationMs,
    });
  });

  it.each(['onfinish', 'oncancel'])('removes the flying piece on %s', (handler) => {
    const { ref, layer, landing } = renderLayer();
    ref.current.fly({ piece: BLACK_KNIGHT, from: SQUARE_GLYPH_BOX, to: landing });

    flyingPieces.animations[0][handler]();

    expect(layer.childElementCount).toBe(0);
  });

  it('flies several pieces at once, each removed as it lands', () => {
    const { ref, layer, landing } = renderLayer();

    ref.current.fly({ piece: BLACK_KNIGHT, from: SQUARE_GLYPH_BOX, to: landing });
    ref.current.fly({
      piece: { type: 'pawn', color: 'white' },
      from: SQUARE_GLYPH_BOX,
      to: landing,
    });
    expect(layer.childElementCount).toBe(2);

    flyingPieces.animations[0].onfinish();
    expect(layer.childElementCount).toBe(1);
    expect(layer.firstElementChild.className).toContain('ec-piece--white');
  });

  it('flies nothing when the page reduces its motion, and leaves the reserve as it is', () => {
    document.documentElement.setAttribute(MOTION_ATTRIBUTE, MOTIONS.reduced);
    const { ref, layer, landing } = renderLayer();

    ref.current.fly({ piece: BLACK_KNIGHT, from: SQUARE_GLYPH_BOX, to: landing });

    expect(layer.childElementCount).toBe(0);
    expect(landing.animate).not.toHaveBeenCalled();
  });

  it.each([
    ['no place in the reserve', { piece: BLACK_KNIGHT, from: SQUARE_GLYPH_BOX, to: null }],
    ['a place that cannot animate', { piece: BLACK_KNIGHT, from: SQUARE_GLYPH_BOX, to: {} }],
    ['no piece', { from: SQUARE_GLYPH_BOX }],
    ['a piece of an unknown type', { piece: { type: 'dragon', color: 'black' } }],
  ])('flies nothing for %s', (_, flight) => {
    const { ref, layer } = renderLayer();

    expect(() => ref.current.fly(flight)).not.toThrow();
    expect(() => ref.current.fly()).not.toThrow();

    expect(layer.childElementCount).toBe(0);
    expect(flyingPieces.animate).not.toHaveBeenCalled();
  });

  it('flies nothing and hides nothing when the square has no box', () => {
    const { ref, layer, landing } = renderLayer();

    ref.current.fly({ piece: BLACK_KNIGHT, from: undefined, to: landing });

    expect(layer.childElementCount).toBe(0);
    expect(landing.animate).not.toHaveBeenCalled();
  });

  it('flies nothing and hides nothing in a browser that cannot animate the piece', () => {
    flyingPieces.animate.mockRestore();
    const animate = Element.prototype.animate;
    Element.prototype.animate = undefined;
    const { ref, layer, landing } = renderLayer();

    try {
      ref.current.fly({ piece: BLACK_KNIGHT, from: SQUARE_GLYPH_BOX, to: landing });
    } finally {
      Element.prototype.animate = animate;
    }

    expect(layer.childElementCount).toBe(0);
    expect(landing.animate).not.toHaveBeenCalled();
  });
});
