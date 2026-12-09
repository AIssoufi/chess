import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { TextPart } from './TextPart.jsx';

/**
 * Renders a piece inside a paragraph, under a router.
 *
 * @param {import('./TextPart.jsx').TextPartProps} props The props of the piece.
 * @returns {HTMLParagraphElement} The paragraph.
 */
function renderPart(props) {
  const { container } = render(
    <MemoryRouter>
      <p>
        <TextPart {...props} />
      </p>
    </MemoryRouter>
  );
  return container.querySelector('p');
}

describe('TextPart', () => {
  it('renders nothing without props', () => {
    expect(renderPart({}).childNodes).toHaveLength(0);
  });

  it('renders a string as text, without an element', () => {
    const paragraph = renderPart({ part: 'Sans compte, aucun cookie.' });

    expect(paragraph.textContent).toBe('Sans compte, aucun cookie.');
    expect(paragraph.childElementCount).toBe(0);
  });

  it('renders a link to a screen of the app, with its class', () => {
    renderPart({
      part: { text: 'Paramètres', to: '/parametres' },
      linkClassName: 'privacy-section__link',
    });

    const link = screen.getByRole('link', { name: 'Paramètres' });
    expect(link.getAttribute('href')).toBe('/parametres');
    expect(link.className).toBe('privacy-section__link');
  });

  it('renders a link outside the app, which the router does not handle', () => {
    renderPart({
      part: { text: 'contact@issoufi.fr', href: 'mailto:contact@issoufi.fr' },
      linkClassName: 'privacy-section__link',
    });

    const link = screen.getByRole('link', { name: 'contact@issoufi.fr' });
    expect(link.getAttribute('href')).toBe('mailto:contact@issoufi.fr');
    expect(link.className).toBe('privacy-section__link');
  });

  it('renders a link without a class when none is given', () => {
    renderPart({ part: { text: 'Paramètres', to: '/parametres' } });

    expect(screen.getByRole('link').hasAttribute('class')).toBe(false);
  });

  it('shows the text of a link that leads nowhere, without a link', () => {
    const paragraph = renderPart({ part: { text: 'Paramètres' } });

    expect(paragraph.textContent).toBe('Paramètres');
    expect(screen.queryByRole('link')).toBeNull();
  });

  it.each([
    ['null', null],
    ['a number', 42],
    ['a link without a text', { to: '/parametres' }],
  ])('renders nothing for %s', (_case, part) => {
    expect(renderPart({ part }).childNodes).toHaveLength(0);
  });
});
