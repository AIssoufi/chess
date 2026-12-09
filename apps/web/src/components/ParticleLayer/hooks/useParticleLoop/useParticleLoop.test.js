import { renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { createFakeContext, stubAnimationFrames } from '../../test-utils.js';
import { useParticleLoop } from './useParticleLoop.js';

/** Builds the ref of a canvas that draws on a fake context. */
function createCanvasRef() {
  const context = createFakeContext();
  const canvas = document.createElement('canvas');
  canvas.getContext = () => context;
  return { ref: { current: canvas }, context };
}

describe('useParticleLoop', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('gives a loop once the canvas is on the page', () => {
    const { ref } = createCanvasRef();
    const { result } = renderHook(() => useParticleLoop(ref));

    expect(typeof result.current.current.add).toBe('function');
    expect(typeof result.current.current.clear).toBe('function');
  });

  it('draws on the canvas of its ref', () => {
    const frames = stubAnimationFrames();
    const { ref, context } = createCanvasRef();
    const { result } = renderHook(() => useParticleLoop(ref));

    result.current.current.add([
      {
        shape: 'rectangle',
        color: '#e3b448',
        startMs: 0,
        durationMs: 1000,
        easing: (progress) => progress,
        from: { x: 0, y: 0 },
        to: { x: 10, y: 10 },
        width: 6,
        height: 6,
        cornerRadius: 2,
        lineWidth: 0,
        scale: [1, 1],
        opacity: [1, 1],
        rotation: [0, 0],
      },
    ]);
    frames.runFrame(500);

    expect(context.countCalls('roundRect')).toBe(1);
  });

  it('stops the loop and forgets it when the canvas goes', () => {
    const frames = stubAnimationFrames();
    const { ref } = createCanvasRef();
    const { result, unmount } = renderHook(() => useParticleLoop(ref));
    const loop = result.current.current;
    const clear = vi.spyOn(loop, 'clear');
    loop.add([{ startMs: 0, durationMs: 1000 }]);

    unmount();

    expect(clear).toHaveBeenCalledTimes(1);
    expect(frames.countPending()).toBe(0);
    expect(result.current.current).toBeNull();
  });

  it('draws nothing and throws nothing while its ref holds no canvas', () => {
    const frames = stubAnimationFrames();
    const { result } = renderHook(() => useParticleLoop({ current: null }));

    expect(() => {
      result.current.current.add([{ startMs: 0, durationMs: 1 }]);
      frames.runFrame(0);
    }).not.toThrow();
    expect(frames.countPending()).toBe(0);
  });
});
