import { act, renderHook } from '@testing-library/react';
import { renderToString } from 'react-dom/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useMediaQuery } from './useMediaQuery.js';

/** The query of a phone, under the 720 px of the mobile layout. */
const PHONE_QUERY = '(width < 720px)';

/** Gives the window the width of a phone or of a desktop. */
function setWidth(width) {
  act(() => window.happyDOM.setViewport({ width, height: 800 }));
}

afterEach(() => {
  vi.unstubAllGlobals();
  window.happyDOM.setViewport({ width: 1024, height: 768 });
});

describe('useMediaQuery', () => {
  it('matches the query from the first render', () => {
    window.happyDOM.setViewport({ width: 390, height: 844 });

    const { result } = renderHook(() => useMediaQuery(PHONE_QUERY));

    expect(result.current).toBe(true);
  });

  it('follows the window as it crosses the width of the query, at its exact edge', () => {
    const { result } = renderHook(() => useMediaQuery(PHONE_QUERY));
    expect(result.current).toBe(false);

    setWidth(719);
    expect(result.current).toBe(true);

    setWidth(720);
    expect(result.current).toBe(false);
  });

  it('follows a change of the query', () => {
    window.happyDOM.setViewport({ width: 390, height: 844 });
    const { result, rerender } = renderHook(({ query }) => useMediaQuery(query), {
      initialProps: { query: PHONE_QUERY },
    });

    rerender({ query: '(width >= 720px)' });

    expect(result.current).toBe(false);
  });

  it('stops listening once the component is gone', () => {
    const { result, unmount } = renderHook(() => useMediaQuery(PHONE_QUERY));

    unmount();
    setWidth(390);

    expect(result.current).toBe(false);
  });

  it.each(['', null, undefined, 720])('does not match the query %j', (query) => {
    const { result } = renderHook(() => useMediaQuery(query));

    expect(result.current).toBe(false);
  });

  it('reads a list that cannot listen, and leaves it alone once the component is gone', () => {
    vi.stubGlobal('matchMedia', (query) => ({ matches: true, media: query }));

    const { result, unmount } = renderHook(() => useMediaQuery(PHONE_QUERY));

    expect(result.current).toBe(true);
    expect(() => unmount()).not.toThrow();
  });

  it('does not match without matchMedia', () => {
    vi.stubGlobal('matchMedia', undefined);

    const { result } = renderHook(() => useMediaQuery(PHONE_QUERY));

    expect(result.current).toBe(false);
  });

  it('does not match on a render outside the browser', () => {
    window.happyDOM.setViewport({ width: 390, height: 844 });

    /** Writes whether the query matches. */
    function Probe() {
      return String(useMediaQuery(PHONE_QUERY));
    }

    expect(renderToString(<Probe />)).toBe('false');
  });
});
