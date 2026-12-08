import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { THEME_ATTRIBUTE } from '../../design-system/theme/constants.js';
import { DEVICE_APPEARANCES, stubDeviceAppearance } from '../../design-system/theme/test-utils.js';
import { AppShell } from './AppShell.jsx';

afterEach(() => {
  document.documentElement.removeAttribute(THEME_ATTRIBUTE);
  vi.unstubAllGlobals();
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
});
