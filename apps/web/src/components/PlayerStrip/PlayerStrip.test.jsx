import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { NBSP } from '../../game/labels/constants.js';
import { PlayerStrip } from './PlayerStrip.jsx';

describe('PlayerStrip', () => {
  it('renders an inactive strip of white without a name nor captures, without props', () => {
    const { container } = render(<PlayerStrip />);

    const strip = container.firstElementChild;
    expect(strip.className).toBe('ec-player player-strip');
    expect(strip.dataset.color).toBe('white');
    expect(strip.querySelector('.player-strip__name').textContent).toBe('');
    expect(strip.querySelector('.player-strip__captured').childElementCount).toBe(0);
    expect(strip.querySelector('.player-strip__advantage')).toBeNull();
    expect(strip.querySelector('.visually-hidden')).toBeNull();
  });

  it('shows the name and a king of its color, and stands out when it is its turn', () => {
    const { container } = render(<PlayerStrip name="Noirs" color="black" isActive />);

    const strip = container.firstElementChild;
    expect(strip.className).toBe('ec-player ec-player--active player-strip');
    expect(screen.getByText('Noirs').className).toContain('ec-player__name');
    expect(strip.querySelector('.player-strip__avatar--black').getAttribute('aria-hidden')).toBe(
      'true'
    );
  });

  it('keeps less room above and below its content when compact, on its turn too', () => {
    const { container } = render(<PlayerStrip name="Blancs" isActive isCompact />);

    expect(container.firstElementChild.className).toBe(
      'ec-player ec-player--active player-strip player-strip--compact'
    );
  });

  it('shows what follows the name, such as the level of the computer', () => {
    render(<PlayerStrip name="Ordinateur" detail="niveau 4" color="black" />);

    const name = document.querySelector('.player-strip__name');
    expect(name.textContent).toBe('Ordinateur niveau 4');
    expect(screen.getByText('niveau 4').className).toBe('ec-player__elo player-strip__detail');
  });

  it('shows the name alone without a detail', () => {
    render(<PlayerStrip name="Vous" />);

    expect(document.querySelector('.player-strip__name').textContent).toBe('Vous');
    expect(document.querySelector('.player-strip__detail')).toBeNull();
  });

  it('shows the pieces taken in the other color, and names them for screen readers', () => {
    const { container } = render(
      <PlayerStrip name="Blancs" color="white" capturedTypes={['pawn', 'bishop']} advantage={4} />
    );

    const glyphs = [...container.querySelectorAll('.player-strip__captured > span')];
    expect(glyphs.map((glyph) => glyph.className)).toEqual([
      'player-strip__glyph--black',
      'player-strip__glyph--black',
    ]);
    expect(container.querySelector('.player-strip__advantage').textContent).toBe('+4');
    expect(container.querySelector('.visually-hidden').textContent).toBe(
      `Prisonniers${NBSP}: pion noir, fou noir`
    );
  });

  it('tells the type of each piece taken, and keeps its element when one is taken among them', () => {
    const { container, rerender } = render(<PlayerStrip capturedTypes={['pawn', 'rook']} />);
    const [pawn, rook] = container.querySelectorAll('.player-strip__captured > span');

    rerender(<PlayerStrip capturedTypes={['pawn', 'knight', 'rook']} />);

    const glyphs = [...container.querySelectorAll('.player-strip__captured > span')];
    expect(glyphs.map((glyph) => glyph.dataset.capturedType)).toEqual(['pawn', 'knight', 'rook']);
    expect(glyphs[0]).toBe(pawn);
    expect(glyphs[2]).toBe(rook);
  });

  it.each([0, -3])('hides an advantage of %i', (advantage) => {
    const { container } = render(<PlayerStrip capturedTypes={['pawn']} advantage={advantage} />);

    expect(container.querySelector('.player-strip__advantage')).toBeNull();
  });

  it('takes the pieces of black for an unknown color', () => {
    const { container } = render(<PlayerStrip color="green" capturedTypes={['knight']} />);

    expect(container.querySelector('.visually-hidden').textContent).toBe(
      `Prisonniers${NBSP}: cavalier noir`
    );
  });

  it('shows its children at the end of the strip', () => {
    const { container } = render(
      <PlayerStrip>
        <span>10:00</span>
      </PlayerStrip>
    );

    expect(container.firstElementChild.lastElementChild.textContent).toBe('10:00');
  });
});
