import { act, render, renderHook } from '@testing-library/react';
import { createMemoryRouter, MemoryRouter, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useScrollToTop } from './useScrollToTop.js';

/**
 * Renders the hook under a router that starts at an address.
 *
 * @param {string} address The path of the address, with its fragment if any.
 */
function renderAt(address) {
  return renderHook(() => useScrollToTop(), {
    wrapper: ({ children }) => <MemoryRouter initialEntries={[address]}>{children}</MemoryRouter>,
  });
}

/** A screen that only calls the hook, for a router whose address changes during the test. */
function ScrollProbe() {
  useScrollToTop();
  return null;
}

describe('useScrollToTop', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('brings the window back to the top when the screen opens', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

    renderAt('/confidentialite');

    expect(scrollTo).toHaveBeenCalledOnce();
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
  });

  it('brings it back to the top for an address with an empty fragment', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

    renderAt('/confidentialite#');

    expect(scrollTo).toHaveBeenCalledWith(0, 0);
  });

  it('leaves the window on the element that the fragment of the address targets', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

    renderAt('/confidentialite#cookies');

    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('does not move the window again when the screen renders again', () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const { rerender } = renderAt('/confidentialite');

    rerender();

    expect(scrollTo).toHaveBeenCalledOnce();
  });

  it('goes back to the top when the fragment is dropped, not when it is set', async () => {
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    const router = createMemoryRouter([{ path: '/confidentialite', element: <ScrollProbe /> }], {
      initialEntries: ['/confidentialite'],
    });
    render(<RouterProvider router={router} />);
    scrollTo.mockClear();

    await act(() => router.navigate('/confidentialite#cookies'));
    expect(scrollTo).not.toHaveBeenCalled();

    await act(() => router.navigate('/confidentialite'));
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
  });
});
