import { act, render } from '@testing-library/react';
import { StrictMode } from 'react';
import { createMemoryRouter, Outlet, RouterProvider } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { useScrollToTop } from './useScrollToTop.js';

/** The id of the section of the settings screen that the tests target. */
const SECTION_ID = 'jeu';

/** The frame of the screens of the tests, which calls the hook as `AppShell` does. */
function ScrollFrame() {
  useScrollToTop();
  return <Outlet />;
}

/** The screens of the tests: the home, the computer, and settings that hold one section. */
const ROUTES = Object.freeze([
  {
    element: <ScrollFrame />,
    children: [
      { path: '/', element: <main>Accueil</main> },
      { path: '/ordinateur', element: <main>Contre l’ordinateur</main> },
      {
        path: '/parametres',
        element: (
          <main>
            <section id={SECTION_ID}>Jeu</section>
          </main>
        ),
      },
    ],
  },
]);

/**
 * @typedef {object} OpenAtParams
 * @property {string} [address] The path of the first address, with its fragment if any.
 * @property {string} [loadType] How the browser loaded the page, as the Performance API names it:
 *   `navigate` for a link or a typed address, `reload`, or `back_forward`.
 * @property {boolean} [isStrict] Whether the app renders in React's strict mode, as in the page.
 */

/**
 * Opens the screens of the tests at an address, and spies on every way the hook moves the window.
 *
 * @param {OpenAtParams} [params]
 */
function openAt({ address = '/', loadType = 'navigate', isStrict = false } = {}) {
  vi.spyOn(window.performance, 'getEntriesByType').mockReturnValue([{ type: loadType }]);
  const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
  const scrollIntoView = vi.spyOn(Element.prototype, 'scrollIntoView').mockImplementation(() => {});
  const router = createMemoryRouter(ROUTES, { initialEntries: [address] });
  const view = render(<RouterProvider router={router} />, {
    wrapper: isStrict ? StrictMode : undefined,
  });
  return { router, view, scrollTo, scrollIntoView };
}

/**
 * @typedef {object} GoParams
 * @property {import('react-router').DataRouter} router The router of the test.
 * @property {string | number} to The address, or the step in the history: `-1` for the back
 *   button, `1` for the forward one.
 * @property {boolean} [replace] Whether the address replaces the current entry of the history.
 */

/**
 * Follows an address, as a link, a replace or the buttons of the browser do.
 *
 * @param {GoParams} params
 */
function go({ router, to, replace = false }) {
  return act(() => router.navigate(to, { replace }));
}

/**
 * Gives the page of the test fonts that are still loading, as `document.fonts`, which jsdom
 * lacks.
 *
 * @returns {() => void} Ends their load.
 */
function loadFontsLater() {
  const { promise, resolve } = Promise.withResolvers();
  Object.defineProperty(document, 'fonts', { configurable: true, value: { ready: promise } });
  return resolve;
}

/** Waits until the hook has stopped listening to the reader, once the fonts have loaded. */
function waitForFontsSettled(removeEventListener) {
  return vi.waitFor(() => expect(removeEventListener).toHaveBeenCalledWith('wheel', ...anyArgs()));
}

/** Matches the handler and the options of a listener, whatever they are. */
function anyArgs() {
  return [expect.any(Function), expect.anything()];
}

describe('useScrollToTop', () => {
  afterEach(() => {
    vi.restoreAllMocks();
    delete document.fonts;
  });

  it.each([
    ['without a fragment', '/'],
    ['whose screen has no element of the fragment', '/ordinateur#jeu'],
    ['with a fragment alone', '/parametres#'],
  ])('moves nothing when the app opens at an address %s', (_case, address) => {
    const { scrollTo, scrollIntoView } = openAt({ address });

    expect(scrollTo).not.toHaveBeenCalled();
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it('scrolls to the section that the fragment targets when the app opens at it', () => {
    const { scrollTo, scrollIntoView } = openAt({ address: `/parametres#${SECTION_ID}` });

    expect(scrollIntoView.mock.contexts).toEqual([document.getElementById(SECTION_ID)]);
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('brings that section back into view once the fonts have loaded', async () => {
    const endFontLoad = loadFontsLater();
    const { scrollIntoView } = openAt({ address: `/parametres#${SECTION_ID}` });
    expect(scrollIntoView).toHaveBeenCalledOnce();

    endFontLoad();

    await vi.waitFor(() => expect(scrollIntoView).toHaveBeenCalledTimes(2));
    const section = document.getElementById(SECTION_ID);
    expect(scrollIntoView.mock.contexts).toEqual([section, section]);
  });

  it('leaves the window where the reader moved it before the fonts loaded', async () => {
    const endFontLoad = loadFontsLater();
    const removeEventListener = vi.spyOn(window, 'removeEventListener');
    const { scrollIntoView } = openAt({ address: `/parametres#${SECTION_ID}` });

    window.dispatchEvent(new Event('wheel'));
    endFontLoad();
    await waitForFontsSettled(removeEventListener);

    expect(scrollIntoView).toHaveBeenCalledOnce();
  });

  it('brings that section back once in strict mode, whose effects run twice', async () => {
    const endFontLoad = loadFontsLater();
    const removeEventListener = vi.spyOn(window, 'removeEventListener');
    const { scrollIntoView } = openAt({ address: `/parametres#${SECTION_ID}`, isStrict: true });

    endFontLoad();
    await waitForFontsSettled(removeEventListener);

    expect(scrollIntoView).toHaveBeenCalledTimes(2);
  });

  it.each([
    ['without a fragment', '/'],
    ['whose screen has no element of the fragment', '/ordinateur#jeu'],
  ])('does not wait for the fonts when the app opens at an address %s', (_case, address) => {
    loadFontsLater();
    const addEventListener = vi.spyOn(window, 'addEventListener');

    openAt({ address });

    expect(addEventListener).not.toHaveBeenCalledWith('wheel', ...anyArgs());
  });

  it('does not wait for the fonts after a reload, whose position the browser restores', () => {
    loadFontsLater();
    const addEventListener = vi.spyOn(window, 'addEventListener');

    openAt({ address: `/parametres#${SECTION_ID}`, loadType: 'reload' });

    expect(addEventListener).not.toHaveBeenCalledWith('wheel', ...anyArgs());
  });

  it('does not wait for the fonts after a link to a section', async () => {
    loadFontsLater();
    const addEventListener = vi.spyOn(window, 'addEventListener');
    const { router, scrollIntoView } = openAt();

    await go({ router, to: `/parametres#${SECTION_ID}` });

    expect(scrollIntoView).toHaveBeenCalledOnce();
    expect(addEventListener).not.toHaveBeenCalledWith('wheel', ...anyArgs());
  });

  it('scrolls to that section once in strict mode, whose effects run twice', () => {
    const { scrollIntoView } = openAt({ address: `/parametres#${SECTION_ID}`, isStrict: true });

    expect(scrollIntoView).toHaveBeenCalledOnce();
  });

  it.each(['reload', 'back_forward'])(
    'leaves a load of type %s where the browser puts it, fragment or not',
    (loadType) => {
      const { scrollTo, scrollIntoView } = openAt({
        address: `/parametres#${SECTION_ID}`,
        loadType,
      });

      expect(scrollTo).not.toHaveBeenCalled();
      expect(scrollIntoView).not.toHaveBeenCalled();
    }
  );

  it('brings the window back to the top after a link', async () => {
    const { router, scrollTo, scrollIntoView } = openAt();

    await go({ router, to: '/ordinateur' });

    expect(scrollTo).toHaveBeenCalledOnce();
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it('brings the window back to the top after a replace', async () => {
    const { router, scrollTo } = openAt();

    await go({ router, to: '/ordinateur', replace: true });

    expect(scrollTo).toHaveBeenCalledOnce();
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
  });

  it('scrolls to the section that the fragment of a link targets, not to the top', async () => {
    const { router, scrollTo, scrollIntoView } = openAt();

    await go({ router, to: `/parametres#${SECTION_ID}` });

    expect(scrollIntoView).toHaveBeenCalledOnce();
    expect(scrollIntoView.mock.contexts[0]).toBe(document.getElementById(SECTION_ID));
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('scrolls to the section of a fragment that a replace adds to the open screen', async () => {
    const { router, scrollTo, scrollIntoView } = openAt({ address: '/parametres' });

    await go({ router, to: `/parametres#${SECTION_ID}`, replace: true });

    expect(scrollIntoView.mock.contexts).toEqual([document.getElementById(SECTION_ID)]);
    expect(scrollTo).not.toHaveBeenCalled();
  });

  it('brings the window to the top when the screen has no element of the fragment', async () => {
    const { router, scrollTo, scrollIntoView } = openAt();

    await go({ router, to: '/ordinateur#jeu' });

    expect(scrollIntoView).not.toHaveBeenCalled();
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
  });

  it('moves nothing when the back button returns to the screen left', async () => {
    const { router, scrollTo, scrollIntoView } = openAt({ address: `/parametres#${SECTION_ID}` });
    await go({ router, to: '/ordinateur' });
    vi.clearAllMocks();

    await go({ router, to: -1 });

    expect(router.state.location.pathname).toBe('/parametres');
    expect(scrollTo).not.toHaveBeenCalled();
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it('moves nothing when the forward button opens the screen again', async () => {
    const { router, scrollTo, scrollIntoView } = openAt();
    await go({ router, to: `/parametres#${SECTION_ID}` });
    await go({ router, to: -1 });
    vi.clearAllMocks();

    await go({ router, to: 1 });

    expect(router.state.location.hash).toBe(`#${SECTION_ID}`);
    expect(scrollTo).not.toHaveBeenCalled();
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it('does not move the window again when the screen renders again', async () => {
    const { router, view, scrollTo } = openAt();
    await go({ router, to: '/ordinateur' });

    view.rerender(<RouterProvider router={router} />);

    expect(scrollTo).toHaveBeenCalledOnce();
  });

  it('brings the window back to the top after each link of a row', async () => {
    const { router, scrollTo } = openAt();

    await go({ router, to: '/ordinateur' });
    await go({ router, to: '/parametres' });

    expect(scrollTo).toHaveBeenCalledTimes(2);
  });

  it('brings the window back to the top after a link to the screen already open', async () => {
    const { router, scrollTo } = openAt({ address: '/ordinateur' });

    await go({ router, to: '/ordinateur' });

    expect(scrollTo).toHaveBeenCalledOnce();
  });
});
