import { useImperativeHandle, useRef } from 'react';
import { isMotionReduced } from '../../design-system/motion/utils.js';
import { toPieceGlyph } from '../../utils/pieces.js';
import { getFlightAnimation, getLandingAnimation } from './utils.js';
import './CaptureFlightLayer.css';

/**
 * @typedef {object} CaptureFlight
 * @property {import('../../game/types.js').Piece} piece The piece taken.
 * @property {import('./utils.js').ScreenBox} from The box of its glyph on its square, on the
 *   screen.
 * @property {HTMLElement | null} to The glyph of the reserve where it lands, hidden until then.
 */

/**
 * @typedef {object} CaptureFlightLayerHandle
 * @property {(flight: CaptureFlight) => void} fly Flies a piece taken from its square to its glyph
 *   in the reserve, unless the page reduces its motion.
 */

/**
 * @typedef {object} CaptureFlightLayerProps
 * @property {import('react').Ref<CaptureFlightLayerHandle>} [ref] Receives `fly`.
 */

/**
 * Creates the glyph that flies: a piece of the design system, in the color of the piece taken.
 *
 * @param {import('../../game/types.js').Piece} piece The piece taken.
 * @returns {HTMLSpanElement} The glyph, not yet in the page.
 */
function createFlyingPiece(piece) {
  const element = document.createElement('span');
  element.className = `capture-flight-layer__piece ec-piece ec-piece--${piece.color}`;
  element.textContent = toPieceGlyph(piece.type);
  return element;
}

/**
 * The layer of the flights of the pieces taken: over the whole of its positioned parent, such as
 * the game screen, above its board, its strips and the layer of the particles. When its handle asks
 * for it, a piece taken flies from its square to its place in the reserve of the player who took
 * it, with the Web Animations API, moving and scaling only, while that place stays hidden until
 * it lands. Several pieces may fly at once, and none holds up a move. It flies nothing when the
 * page reduces its motion, for the device or the setting « Réduire les animations », and the board
 * then fades the piece out on its square. Screen readers skip it, and it never takes the focus
 * nor a click.
 *
 * @param {CaptureFlightLayerProps} props
 */
export function CaptureFlightLayer({ ref }) {
  const layerRef = useRef(null);

  useImperativeHandle(
    ref,
    () => ({
      fly: ({ piece, from, to } = {}) => {
        const layer = layerRef.current;
        const isPiece = toPieceGlyph(piece?.type) !== '';
        const canLand = typeof to?.animate === 'function';
        const canFly = layer !== null && isPiece && canLand && !isMotionReduced();
        if (!canFly) return;

        const flyingPiece = layer.appendChild(createFlyingPiece(piece));
        const flight = getFlightAnimation({
          piece: flyingPiece.getBoundingClientRect(),
          from,
          to: to.getBoundingClientRect(),
        });
        const canAnimate = flight !== null && typeof flyingPiece.animate === 'function';
        if (!canAnimate) {
          flyingPiece.remove();
          return;
        }
        const landing = getLandingAnimation();
        to.animate(landing.keyframes, landing.options);
        const animation = flyingPiece.animate(flight.keyframes, flight.options);
        // Once landed, the glyph of the reserve shows in its place, and the flying one goes.
        const land = () => flyingPiece.remove();
        animation.onfinish = land;
        animation.oncancel = land;
      },
    }),
    []
  );

  return <div className="capture-flight-layer" ref={layerRef} aria-hidden="true" />;
}
