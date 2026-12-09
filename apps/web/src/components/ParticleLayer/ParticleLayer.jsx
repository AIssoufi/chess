import { useImperativeHandle, useRef } from 'react';
import { isMotionReduced } from '../../design-system/motion/utils.js';
import { PARTICLE_COLOR_TOKENS } from './constants.js';
import { useParticleLoop } from './hooks/useParticleLoop/useParticleLoop.js';
import { getCenterInLayer, readTokenColors } from './utils/canvas.js';
import { createCaptureBurst, createConfettiRain } from './utils/effects.js';
import './ParticleLayer.css';

/**
 * @typedef {object} ParticleLayerHandle
 * @property {(box: import('./types.js').ScreenBox) => void} burst Bursts a captured piece into
 *   its ripple and its 12 shards, from the center of the box of its square on the screen.
 * @property {() => void} rain Drops the 3 s of confetti of a win across the layer.
 * @property {() => void} clear Wipes every particle at once, such as the confetti of a game that
 *   gives way to a new one.
 */

/**
 * @typedef {object} ParticleLayerProps
 * @property {import('react').Ref<ParticleLayerHandle>} [ref] Receives `burst`, `rain` and `clear`.
 */

/**
 * The layer of the particles and the confetti of the "Effets" artboard: one canvas over the whole
 * of its positioned parent, such as the game screen, above its board and its cards. It draws the
 * shards of a capture and the confetti of a win when its handle asks for them, in the colors of
 * the theme, and draws nothing when the page reduces its motion, for the device or the setting
 * « Réduire les animations ». Screen readers skip it, and it never takes the focus nor a click.
 *
 * @param {ParticleLayerProps} props
 */
export function ParticleLayer({ ref }) {
  const canvasRef = useRef(null);
  const loopRef = useParticleLoop(canvasRef);

  useImperativeHandle(ref, () => {
    /**
     * Adds the particles of an effect, unless the page reduces its motion.
     *
     * @param {(params: { canvas: HTMLCanvasElement, colors: Record<string, string>,
     *   startMs: number }) => import('./types.js').Particle[]} createParticles Builds the
     *   particles of the effect.
     */
    const play = (createParticles) => {
      const canvas = canvasRef.current;
      const loop = loopRef.current;
      const canPlay = canvas !== null && loop !== null && !isMotionReduced();
      if (!canPlay) return;
      const colors = readTokenColors({ element: canvas, tokens: PARTICLE_COLOR_TOKENS });
      loop.add(createParticles({ canvas, colors, startMs: window.performance.now() }));
    };
    return {
      burst: (box) => {
        if (!box) return;
        play(({ canvas, colors, startMs }) =>
          createCaptureBurst({
            center: getCenterInLayer({ box, layerBox: canvas.getBoundingClientRect() }),
            squareSize: box.width,
            colors,
            startMs,
          })
        );
      },
      rain: () =>
        play(({ canvas, colors, startMs }) =>
          createConfettiRain({
            width: canvas.clientWidth,
            height: canvas.clientHeight,
            colors,
            startMs,
          })
        ),
      clear: () => loopRef.current?.clear(),
    };
  }, [loopRef]);

  return <canvas className="particle-layer" ref={canvasRef} aria-hidden="true" />;
}
