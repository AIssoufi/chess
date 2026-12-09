import { describe, expect, it, vi } from 'vitest';
import { reloadPage } from './utils.js';

describe('reloadPage', () => {
  it('reloads the page of the location', () => {
    const location = { reload: vi.fn() };

    expect(reloadPage(location)).toBe(true);
    expect(location.reload).toHaveBeenCalledOnce();
  });

  it.each([
    ['null', null],
    ['a location without reload', {}],
    ['a reload that is not a function', { reload: 'yes' }],
  ])('does nothing with %s', (_, location) => {
    expect(reloadPage(location)).toBe(false);
  });

  it('reloads the page of the window by default', () => {
    const reload = vi.fn();
    vi.stubGlobal('location', { reload });

    expect(reloadPage()).toBe(true);
    expect(reload).toHaveBeenCalledOnce();
    vi.unstubAllGlobals();
  });
});
