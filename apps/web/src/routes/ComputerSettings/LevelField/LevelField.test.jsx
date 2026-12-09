import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { NBSP } from '../../../game/labels/constants.js';
import { LevelField } from './LevelField.jsx';

/** The narrow no-break space that groups the digits of a rating in French. */
const NARROW_NBSP = String.fromCodePoint(0x202f);

/** The number of the chosen radio, read from its tile. */
function readChosenLevel() {
  return screen.getByRole('radio', { checked: true }).textContent;
}

describe('LevelField', () => {
  it('names the chosen level, and describes it', () => {
    render(<LevelField level={4} />);

    expect(document.querySelector('legend').textContent).toBe(
      `Niveau · Joueur de club, environ 1${NARROW_NBSP}300${NBSP}Elo`
    );
    expect(screen.getByRole('radiogroup', { name: 'Niveau' })).toBeDefined();
    expect(readChosenLevel()).toBe('4');
    expect(
      screen.getByText(
        'Développe ses pièces, voit les tactiques à deux coups et punit les pièces non protégées.'
      )
    ).toBeDefined();
  });

  it.each([
    [1, `Débutant, environ 500${NBSP}Elo`],
    [5, `Confirmé, environ 1${NARROW_NBSP}600${NBSP}Elo`],
  ])('gives the rating of level %i, measured or aimed at', (level, description) => {
    render(<LevelField level={level} />);

    expect(document.querySelector('legend').textContent).toBe(`Niveau · ${description}`);
  });

  it('lists the 8 levels, from Débutant to Grand maître, named for screen readers', () => {
    render(<LevelField level={1} />);

    const radios = screen.getAllByRole('radio');
    expect(radios.map(({ textContent }) => textContent)).toEqual([
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
      '7',
      '8',
    ]);
    expect(radios[0].getAttribute('aria-label')).toBe('Niveau 1, Débutant');
    expect(radios[7].getAttribute('aria-label')).toBe('Niveau 8, Grand maître');
    expect(document.querySelector('.level-field__scale').textContent).toBe('DébutantGrand maître');
  });

  it('tells the level that a click or an arrow chooses', () => {
    const onLevelChange = vi.fn();
    render(<LevelField level={8} onLevelChange={onLevelChange} />);

    fireEvent.click(screen.getByRole('radio', { name: 'Niveau 2, Novice' }));
    fireEvent.keyDown(screen.getByRole('radio', { checked: true }), { key: 'ArrowRight' });

    expect(onLevelChange.mock.calls).toEqual([[2], [1]]);
  });

  it.each([
    ['no level', undefined],
    ['a level out of range', 9],
    ['a level as text', '6'],
    ['NaN', Number.NaN],
  ])('shows the default level, 4, for %s', (_case, level) => {
    render(<LevelField level={level} />);

    expect(readChosenLevel()).toBe('4');
  });

  it('chooses without a caller to tell', () => {
    render(<LevelField />);

    fireEvent.click(screen.getByRole('radio', { name: 'Niveau 5, Confirmé' }));

    expect(readChosenLevel()).toBe('4');
  });
});
