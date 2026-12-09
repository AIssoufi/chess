import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { PLAY_MODES } from '../constants.js';
import { ModeCard } from './ModeCard.jsx';

/** The mode of the local game, the first one of the home. */
const LOCAL_MODE = PLAY_MODES[0];

/** The mode of the game against the computer, the last one of the home. */
const COMPUTER_MODE = PLAY_MODES.at(-1);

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
    expect(container.querySelector('.home-mode__tag').textContent).toBe('À deux');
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
      'Sans limite de temps',
      'Aucun compte nécessaire',
    ]);
  });

  it('leads to the screen of the mode with its button', () => {
    renderCard(LOCAL_MODE);

    const link = screen.getByRole('link', { name: 'Lancer une partie locale' });
    expect(link.getAttribute('href')).toBe('/partie/locale');
    expect(link.className).toBe('ec-btn ec-btn--secondary home-mode__action');
  });

  it('leads to the settings against the computer with the button of that mode', () => {
    renderCard(COMPUTER_MODE);

    const link = screen.getByRole('link', { name: 'Défier l’ordinateur' });
    expect(link.getAttribute('href')).toBe('/ordinateur');
    expect(link.className).toBe('ec-btn ec-btn--secondary home-mode__action');
  });

  it('promises nothing of the game against the computer that is still to build', () => {
    const { container } = renderCard(COMPUTER_MODE);

    expect(screen.getAllByRole('listitem').map(({ textContent }) => textContent)).toEqual([
      'Blancs, noirs ou au hasard',
      'Huit niveaux de difficulté',
      'Aucun compte nécessaire',
    ]);
    expect(container.querySelector('.home-mode__text.home-narrow-only').textContent).toBe(
      'Du débutant au grand maître.'
    );
  });

  it('shows no button for an action without the path of its screen', () => {
    renderCard({ ...LOCAL_MODE, action: { label: 'Ouvrir le salon', variant: 'primary' } });

    expect(screen.getByRole('heading', { level: 3 }).textContent).toBe('Même écran');
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it.each([
    ['an empty list', []],
    ['null', null],
    ['a string', 'Pendule partagée'],
  ])('lists nothing for points given as %s', (_case, points) => {
    renderCard({ ...LOCAL_MODE, points });

    expect(screen.queryByRole('list')).toBeNull();
  });

  it('renders a card with an empty heading and no button without props', () => {
    const { container } = renderCard({});

    expect(screen.getByRole('heading', { level: 3 }).textContent).toBe('');
    expect(container.querySelector('.home-mode__glyph').textContent).toBe('');
    expect(container.querySelector('.home-mode__tag')).toBeNull();
    expect(screen.queryByRole('list')).toBeNull();
    expect(screen.queryByRole('link')).toBeNull();
    expect(screen.queryByRole('button')).toBeNull();
  });

  it('renders no button for a null action', () => {
    renderCard({ ...LOCAL_MODE, action: null });

    expect(screen.getByRole('heading', { level: 3 }).textContent).toBe('Même écran');
    expect(screen.queryByRole('link')).toBeNull();
  });
});
