import { useEffect, useRef } from 'react';

/**
 * @typedef {object} WinConfettiParams
 * @property {boolean} isWon Whether the game is over on a win that the screen celebrates.
 * @property {import('react').RefObject<import('../../../ParticleLayer/ParticleLayer.jsx')
 *   .ParticleLayerHandle | null>} particlesRef The layer of particles of the screen.
 */

/**
 * Drops the confetti of a win on the layer of particles at the moment the game is won, and wipes
 * them when the win gives way, such as to a new game. A game found won, such as after a reload,
 * drops none: the win happened before.
 *
 * @param {WinConfettiParams} params
 */
export function useWinConfetti({ isWon, particlesRef }) {
  const wasWonRef = useRef(isWon);

  useEffect(() => {
    const isNewWin = isWon && !wasWonRef.current;
    wasWonRef.current = isWon;
    if (!isNewWin) return undefined;
    const particles = particlesRef.current;
    particles?.rain();
    return () => particles?.clear();
  }, [isWon, particlesRef]);
}
