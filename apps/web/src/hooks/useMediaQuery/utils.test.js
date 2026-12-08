// @vitest-environment happy-dom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { getMediaQueryList } from './utils.js';

afterEach(() => {
  vi.unstubAllGlobals();
  window.happyDOM.setViewport({ width: 1024, height: 768 });
});

describe('getMediaQueryList', () => {
  it('reads a media query of the window', () => {
    window.happyDOM.setViewport({ width: 390, height: 844 });

    expect(getMediaQueryList('(width < 720px)').matches).toBe(true);
    expect(getMediaQueryList('(width >= 720px)').matches).toBe(false);
  });

  it.each(['', '   ', null, undefined, 720, {}])('reads nothing for the query %j', (query) => {
    expect(getMediaQueryList(query)).toBeNull();
  });

  it('reads nothing without matchMedia', () => {
    vi.stubGlobal('matchMedia', undefined);

    expect(getMediaQueryList('(width < 720px)')).toBeNull();
  });
});
