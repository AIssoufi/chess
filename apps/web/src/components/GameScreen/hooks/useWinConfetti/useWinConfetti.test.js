import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useWinConfetti } from './useWinConfetti.js';

/** Renders the hook; its `rerender` takes whether the game is won now. */
function renderConfetti({ isWon, particlesRef }) {
  return renderHook((props) => useWinConfetti({ particlesRef, ...props }), {
    initialProps: { isWon },
  });
}

describe('useWinConfetti', () => {
  let particles;
  let particlesRef;

  beforeEach(() => {
    particles = { burst: vi.fn(), rain: vi.fn(), clear: vi.fn() };
    particlesRef = { current: particles };
  });

  it('drops the confetti at the moment the game is won', () => {
    const { rerender } = renderConfetti({ isWon: false, particlesRef });
    expect(particles.rain).not.toHaveBeenCalled();

    rerender({ isWon: true });

    expect(particles.rain).toHaveBeenCalledTimes(1);
  });

  it('drops them once, however often the screen renders while the game stays won', () => {
    const { rerender } = renderConfetti({ isWon: false, particlesRef });
    rerender({ isWon: true });

    rerender({ isWon: true });

    expect(particles.rain).toHaveBeenCalledTimes(1);
    expect(particles.clear).not.toHaveBeenCalled();
  });

  it('drops none for a game found won, such as after a reload', () => {
    renderConfetti({ isWon: true, particlesRef });

    expect(particles.rain).not.toHaveBeenCalled();
  });

  it('wipes them when the win gives way to a new game, and drops them at the next win', () => {
    const { rerender } = renderConfetti({ isWon: false, particlesRef });
    rerender({ isWon: true });

    rerender({ isWon: false });
    expect(particles.clear).toHaveBeenCalledTimes(1);

    rerender({ isWon: true });
    expect(particles.rain).toHaveBeenCalledTimes(2);
  });

  it('wipes them when the screen goes', () => {
    const { rerender, unmount } = renderConfetti({ isWon: false, particlesRef });
    rerender({ isWon: true });

    unmount();

    expect(particles.clear).toHaveBeenCalledTimes(1);
  });

  it('throws nothing while the screen has no layer of particles', () => {
    const { rerender, unmount } = renderConfetti({ isWon: false, particlesRef: { current: null } });

    expect(() => {
      rerender({ isWon: true });
      unmount();
    }).not.toThrow();
  });
});
