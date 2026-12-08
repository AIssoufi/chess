import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { toPieceGlyph } from '../../../utils/pieces.js';
import { ColorField } from './ColorField.jsx';

/** The glyph of a king, as the tiles draw it. */
const KING = toPieceGlyph('king');

describe('ColorField', () => {
  it('offers white, chance and black, under its legend', () => {
    render(<ColorField choice="random" />);

    expect(document.querySelector('legend').textContent).toBe('Vous jouez');
    expect(screen.getByRole('radiogroup', { name: 'Couleur' })).toBeDefined();
    expect(screen.getAllByRole('radio').map(({ textContent }) => textContent)).toEqual([
      `${KING} Blancs`,
      '? Au hasard',
      `${KING} Noirs`,
    ]);
    expect(screen.getByRole('radio', { name: 'Au hasard' }).getAttribute('aria-checked')).toBe(
      'true'
    );
  });

  it('draws a king of each side, and a question mark for chance, hidden from screen readers', () => {
    render(<ColorField />);

    const [white, random, black] = screen.getAllByRole('radio');
    expect(white.querySelector('.ec-piece--white').getAttribute('aria-hidden')).toBe('true');
    expect(black.querySelector('.ec-piece--black').getAttribute('aria-hidden')).toBe('true');
    expect(random.querySelector('.color-field__random').textContent).toBe('?');
    expect(screen.getByRole('radio', { name: 'Blancs' })).toBe(white);
  });

  it('tells the color that a click or an arrow chooses', () => {
    const onChoiceChange = vi.fn();
    render(<ColorField choice="black" onChoiceChange={onChoiceChange} />);

    fireEvent.click(screen.getByRole('radio', { name: 'Blancs' }));
    fireEvent.keyDown(screen.getByRole('radio', { name: 'Noirs' }), { key: 'ArrowRight' });

    expect(onChoiceChange.mock.calls).toEqual([['white'], ['white']]);
  });

  it.each([
    ['no choice', undefined],
    ['an unknown choice', 'red'],
  ])('chooses chance for %s, and survives a click without a caller', (_case, choice) => {
    render(<ColorField choice={choice} />);

    fireEvent.click(screen.getByRole('radio', { name: 'Noirs' }));

    expect(screen.getByRole('radio', { name: 'Au hasard' }).getAttribute('aria-checked')).toBe(
      'true'
    );
  });
});
