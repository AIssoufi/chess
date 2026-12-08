import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { PLAY_MODES } from '../constants.js';
import { ModeCard } from './ModeCard.jsx';

/** The mode of the local game, the first one of the home. */
const LOCAL_MODE = PLAY_MODES[0];

/** The online mode, whose button waits for the lobby. */
const ONLINE_MODE = PLAY_MODES[1];

/**
 * Renders a card inside a router, for the link of its button.
 *
 * @param {import('./ModeCard.jsx').ModeCardProps} props The props of the card.
 */
function renderCard(props) {
  return render(
    <MemoryRouter>
      <ModeCard {...props} />
    </MemoryRouter>
  );
}

describe('ModeCard', () => {
  it('names the mode in the heading of the card, under the glyph of its piece and its pill', () => {
    const { container } = renderCard(LOCAL_MODE);

    expect(screen.getByRole('heading', { level: 3 }).textContent).toBe('Même écran');
    expect(container.querySelector('.home-mode__glyph').textContent).toMatch(/^♚/);
    expect(container.querySelector('.home-mode__tag').textContent).toBe('Hors ligne');
  });

  it('holds the text of each width, for CSS to show one of them', () => {
    const { container } = renderCard(LOCAL_MODE);

    expect(container.querySelector('.home-mode__text.home-wide-only').textContent).toBe(
      'Deux joueurs, un seul appareil. Idéal à la maison ou en classe.'
    );
    expect(container.querySelector('.home-mode__text.home-narrow-only').textContent).toBe(
      'Deux joueurs, un seul appareil.'
    );
  });

  it('lists what the mode offers', () => {
    renderCard(LOCAL_MODE);

    expect(screen.getAllByRole('listitem').map(({ textContent }) => textContent)).toEqual([
      'Plateau retourné à chaque tour (option)',
      'Pendule partagée',
      'Fonctionne sans internet',
    ]);
  });

  it('leads to the screen of the mode with its button', () => {
    renderCard(LOCAL_MODE);

    const link = screen.getByRole('link', { name: 'Lancer une partie locale' });
    expect(link.getAttribute('href')).toBe('/partie/locale');
    expect(link.className).toBe('ec-btn ec-btn--secondary home-mode__action');
  });

  it('keeps the button of a mode whose screen waits for a later phase disabled', () => {
    renderCard(ONLINE_MODE);

    const button = screen.getByRole('button', { name: 'Ouvrir le salon (bientôt)' });
    expect(button.disabled).toBe(true);
    expect(button.className).toBe('ec-btn ec-btn--primary home-mode__action');
  });

  it.each([
    ['an empty list', []],
    ['null', null],
    ['a string', 'Pendule partagée'],
  ])('lists nothing for points given as %s', (_case, points) => {
    renderCard({ ...LOCAL_MODE, points });

    expect(screen.queryByRole('list')).toBeNull();
  });

  it('renders a card with an empty heading and a disabled button without props', () => {
    const { container } = renderCard({});

    expect(screen.getByRole('heading', { level: 3 }).textContent).toBe('');
    expect(container.querySelector('.home-mode__glyph').textContent).toBe('');
    expect(container.querySelector('.home-mode__tag')).toBeNull();
    expect(screen.queryByRole('list')).toBeNull();
    expect(screen.getByRole('button').disabled).toBe(true);
  });

  it('renders a disabled button for a null action', () => {
    renderCard({ ...LOCAL_MODE, action: null });

    expect(screen.getByRole('button', { name: '(bientôt)' }).disabled).toBe(true);
  });
});
