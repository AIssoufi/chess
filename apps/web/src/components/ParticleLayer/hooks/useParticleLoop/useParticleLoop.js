import { useEffect, useRef } from 'react';
import { createParticleLoop } from '../../utils/loop.js';

/**
 * Keeps the loop that draws the particles of a canvas while the canvas is on the page, and stops
 * it, wiping the canvas, when the canvas goes.
 *
 * @param {import('react').RefObject<HTMLCanvasElement | null>} canvasRef The canvas.
 * @returns {import('react').RefObject<import('../../utils/loop.js').ParticleLoop | null>} The
 *   loop, `null` before the canvas is on the page and once it is gone.
 */
export function useParticleLoop(canvasRef) {
  const loopRef = useRef(null);

  useEffect(() => {
    const loop = createParticleLoop({ getCanvas: () => canvasRef.current });
    loopRef.current = loop;
    return () => {
      loop.clear();
      loopRef.current = null;
    };
  }, [canvasRef]);

  return loopRef;
}
