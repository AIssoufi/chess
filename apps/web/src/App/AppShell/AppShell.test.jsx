import { act, fireEvent, render, screen } from '@testing-library/react';
import { Link, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AccountTestProviders, createAccountWrapper } from '../../account/test-utils.js';
import { THEME_ATTRIBUTE } from '../../design-system/theme/constants.js';
import { DEVICE_APPEARANCES, stubDeviceAppearance } from '../../design-system/theme/test-utils.js';
import { AppShell } from './AppShell.jsx';

/** The window of a phone held sideways, 500 px high at most (deviation #391). */
const SIDEWAYS_PHONE_VIEWPORT = Object.freeze({ width: 568, height: 320 });

/** The same phone held upright. */
const UPRIGHT_PHONE_VIEWPORT = Object.freeze({ width: 320, height: 568 });

/** A window wider than high, but 501 px high, one more than a phone held sideways. */
const LOW_DESKTOP_VIEWPORT = Object.freeze({ width: 1024, height: 501 });

/** The window of a desktop, the default one of the tests. */
const DESKTOP_VIEWPORT = Object.freeze({ width: 1024, height: 768 });

afterEach(() => {
  document.documentElement.removeAttribute(THEME_ATTRIBUTE);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('AppShell', () => {
  it('renders without props the header alone, when no route is below it', () => {
    stubDeviceAppearance(DEVICE_APPEARANCES.dark);

    const { container } = render(<AppShell />, { wrapper: createAccountWrapper() });

    expect(container.childElementCount).toBe(1);
    expect(screen.getByRole('banner')).toBe(container.firstElementChild);
  });

  it('shows the screen of the route below it after the header', () => {
    stubDeviceAppearance(DEVICE_APPEARANCES.dark);

    const { container } = render(
      <AccountTestProviders initialEntries={['/partie/locale']}>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/partie/locale" element={<main>Partie locale</main>} />
          </Route>
        </Routes>
      </AccountTestProviders>
    );

    expect([...container.children].map((element) => element.tagName)).toEqual(['HEADER', 'MAIN']);
    expect(screen.getByRole('main').textContent).toBe('Partie locale');
  });

  it('opens the screen of a link at its top, and moves nothing when the app opens', async () => {
    stubDeviceAppearance(DEVICE_APPEARANCES.dark);
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    render(
      <AccountTestProviders initialEntries={['/']}>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/" element={<Link to="/ordinateur">Défier l’ordinateur</Link>} />
            <Route path="/ordinateur" element={<main>Contre l’ordinateur</main>} />
          </Route>
        </Routes>
      </AccountTestProviders>
    );
    expect(scrollTo).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('link', { name: 'Défier l’ordinateur' }));

    expect(await screen.findByRole('main')).toHaveProperty('textContent', 'Contre l’ordinateur');
    expect(scrollTo).toHaveBeenCalledOnce();
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
  });

  describe('on a phone held sideways', () => {
    /** Renders the shell at a path, with a screen for each route that the tests visit. */
    const renderShellAt = (pathname) =>
      render(
        <AccountTestProviders initialEntries={[pathname]}>
          <Routes>
            <Route element={<AppShell />}>
              <Route path="/" element={<main>Accueil</main>} />
              <Route path="/partie/locale" element={<main>Partie locale</main>} />
              <Route path="/partie/ordinateur" element={<main>Partie</main>} />
              <Route path="/parametres" element={<main>Paramètres</main>} />
            </Route>
          </Routes>
        </AccountTestProviders>
      );

    // The real queries of happy-dom, which read the window, rather than those of the appearance.
    beforeEach(() => {
      window.happyDOM.setViewport(SIDEWAYS_PHONE_VIEWPORT);
    });

    afterEach(() => {
      window.happyDOM.setViewport(DESKTOP_VIEWPORT);
    });

    it.each(['/partie/locale', '/partie/ordinateur'])(
      'shows the game screen at %s without the header',
      (pathname) => {
        const { container } = renderShellAt(pathname);

        expect(screen.queryByRole('banner')).toBeNull();
        expect([...container.children].map((element) => element.tagName)).toEqual(['MAIN']);
      }
    );

    it.each(['/', '/parametres'])('keeps the header above the screen at %s', (pathname) => {
      renderShellAt(pathname);

      expect(screen.getByRole('banner')).toBeDefined();
    });

    // It starts upright: happy-dom misses the first change of a query that matched when its
    // listener came, which a browser does not.
    it('hides the header of a game screen as the phone turns sideways, and back', () => {
      window.happyDOM.setViewport(UPRIGHT_PHONE_VIEWPORT);
      renderShellAt('/partie/locale');
      expect(screen.getByRole('banner')).toBeDefined();

      act(() => window.happyDOM.setViewport(SIDEWAYS_PHONE_VIEWPORT));
      expect(screen.queryByRole('banner')).toBeNull();

      act(() => window.happyDOM.setViewport(UPRIGHT_PHONE_VIEWPORT));
      expect(screen.getByRole('banner')).toBeDefined();
    });
  });

  it('keeps the header above a game screen on a window higher than 500 px', () => {
    window.happyDOM.setViewport(LOW_DESKTOP_VIEWPORT);

    render(
      <AccountTestProviders initialEntries={['/partie/locale']}>
        <AppShell />
      </AccountTestProviders>
    );

    expect(screen.getByRole('banner')).toBeDefined();
    window.happyDOM.setViewport(DESKTOP_VIEWPORT);
  });
});
