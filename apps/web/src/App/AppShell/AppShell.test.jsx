import { fireEvent, render, screen } from '@testing-library/react';
import { Link, MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { THEME_ATTRIBUTE } from '../../design-system/theme/constants.js';
import { DEVICE_APPEARANCES, stubDeviceAppearance } from '../../design-system/theme/test-utils.js';
import { AppShell } from './AppShell.jsx';

afterEach(() => {
  document.documentElement.removeAttribute(THEME_ATTRIBUTE);
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe('AppShell', () => {
  it('renders without props the header alone, when no route is below it', () => {
    stubDeviceAppearance(DEVICE_APPEARANCES.dark);

    const { container } = render(<AppShell />, { wrapper: MemoryRouter });

    expect(container.childElementCount).toBe(1);
    expect(screen.getByRole('banner')).toBe(container.firstElementChild);
  });

  it('shows the screen of the route below it after the header', () => {
    stubDeviceAppearance(DEVICE_APPEARANCES.dark);

    const { container } = render(
      <MemoryRouter initialEntries={['/partie/locale']}>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/partie/locale" element={<main>Partie locale</main>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );

    expect([...container.children].map((element) => element.tagName)).toEqual(['HEADER', 'MAIN']);
    expect(screen.getByRole('main').textContent).toBe('Partie locale');
  });

  it('opens the screen of a link at its top, and moves nothing when the app opens', async () => {
    stubDeviceAppearance(DEVICE_APPEARANCES.dark);
    const scrollTo = vi.spyOn(window, 'scrollTo').mockImplementation(() => {});
    render(
      <MemoryRouter initialEntries={['/']}>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/" element={<Link to="/ordinateur">Défier l’ordinateur</Link>} />
            <Route path="/ordinateur" element={<main>Contre l’ordinateur</main>} />
          </Route>
        </Routes>
      </MemoryRouter>
    );
    expect(scrollTo).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('link', { name: 'Défier l’ordinateur' }));

    expect(await screen.findByRole('main')).toHaveProperty('textContent', 'Contre l’ordinateur');
    expect(scrollTo).toHaveBeenCalledOnce();
    expect(scrollTo).toHaveBeenCalledWith(0, 0);
  });
});
