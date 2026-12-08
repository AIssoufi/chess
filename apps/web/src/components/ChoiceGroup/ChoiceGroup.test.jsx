import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { ChoiceGroup } from './ChoiceGroup.jsx';

/** The colors of the settings of a game against the computer, as options of a group. */
const COLORS = Object.freeze([
  { id: 'white', main: '♚', sub: 'Blancs' },
  { id: 'random', main: '?', sub: 'Au hasard' },
  { id: 'black', main: '♚', sub: 'Noirs' },
]);

/** Levels whose tiles show their number and whose radios read their name. */
const LEVELS = Object.freeze([
  { id: '1', main: '1', label: 'Niveau 1, Débutant' },
  { id: '2', main: '2', label: 'Niveau 2, Novice' },
]);

/**
 * A caller that keeps the choice of the group, as a screen does.
 *
 * @param {{ initialIndex: number }} props
 */
function KeptGroup({ initialIndex }) {
  const [selectedIndex, setSelectedIndex] = useState(initialIndex);
  return (
    <ChoiceGroup
      label="Couleur"
      options={COLORS}
      selectedIndex={selectedIndex}
      onSelect={setSelectedIndex}
    />
  );
}

/** The names of the radios of the group, the chosen one with a star. */
function readRadios() {
  return screen
    .getAllByRole('radio')
    .map(
      (radio) => `${radio.getAttribute('aria-checked') === 'true' ? '*' : ''}${radio.textContent}`
    );
}

describe('ChoiceGroup', () => {
  it('lists the options as radios of a named group', () => {
    render(<ChoiceGroup label="Couleur" options={COLORS} selectedIndex={1} />);

    expect(screen.getByRole('radiogroup', { name: 'Couleur' })).not.toBeNull();
    expect(screen.getByRole('radio', { name: '? Au hasard' }).getAttribute('aria-checked')).toBe(
      'true'
    );
    expect(readRadios()).toEqual(['♚ Blancs', '*? Au hasard', '♚ Noirs']);
  });

  it('names a radio by its label rather than by its text, and shows one line alone', () => {
    const { container } = render(<ChoiceGroup label="Niveau" options={LEVELS} />);

    expect(screen.getByRole('radio', { name: 'Niveau 2, Novice' }).textContent).toBe('2');
    expect(container.querySelector('.ec-choice__sub')).toBeNull();
  });

  it('adds the classes of its caller to the group', () => {
    render(<ChoiceGroup label="Niveau" options={LEVELS} className="levels" />);

    expect(screen.getByRole('radiogroup').className).toBe('choice-group levels');
  });

  it('keeps the chosen radio alone in the tab order', () => {
    render(<ChoiceGroup label="Couleur" options={COLORS} selectedIndex={2} />);

    expect(screen.getAllByRole('radio').map(({ tabIndex }) => tabIndex)).toEqual([-1, -1, 0]);
  });

  it('chooses the radio that a click chooses', () => {
    const onSelect = vi.fn();
    render(<ChoiceGroup label="Couleur" options={COLORS} onSelect={onSelect} />);

    fireEvent.click(screen.getByRole('radio', { name: '♚ Noirs' }));

    expect(onSelect).toHaveBeenCalledExactlyOnceWith(2);
  });

  it('chooses the next radio with an arrow and moves the focus to it', () => {
    render(<KeptGroup initialIndex={0} />);
    screen.getByRole('radio', { name: '♚ Blancs' }).focus();

    fireEvent.keyDown(document.activeElement, { key: 'ArrowRight' });

    const random = screen.getByRole('radio', { name: '? Au hasard' });
    expect(random.getAttribute('aria-checked')).toBe('true');
    expect(document.activeElement).toBe(random);
    expect(random.tabIndex).toBe(0);
  });

  it('goes round with the arrows, and to the ends with Home and End', () => {
    render(<KeptGroup initialIndex={0} />);
    screen.getByRole('radio', { name: '♚ Blancs' }).focus();

    fireEvent.keyDown(document.activeElement, { key: 'ArrowLeft' });
    expect(readRadios()).toEqual(['♚ Blancs', '? Au hasard', '*♚ Noirs']);

    fireEvent.keyDown(document.activeElement, { key: 'Home' });
    expect(readRadios()).toEqual(['*♚ Blancs', '? Au hasard', '♚ Noirs']);

    fireEvent.keyDown(document.activeElement, { key: 'End' });
    expect(document.activeElement).toBe(screen.getByRole('radio', { name: '♚ Noirs' }));
  });

  it('lets the other keys through', () => {
    const onSelect = vi.fn();
    render(<ChoiceGroup label="Couleur" options={COLORS} onSelect={onSelect} />);

    const handled = fireEvent.keyDown(screen.getAllByRole('radio')[0], { key: 'Tab' });

    expect(handled).toBe(true);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('renders an empty group without props, and survives a key', () => {
    render(<ChoiceGroup />);

    const group = screen.getByRole('radiogroup');
    expect(group.children).toHaveLength(0);
    fireEvent.keyDown(group, { key: 'ArrowRight' });
  });

  it('renders no radio when the options are not a list', () => {
    render(<ChoiceGroup options="Blancs" />);

    expect(screen.queryAllByRole('radio')).toEqual([]);
  });

  it('chooses with the keyboard without a caller to tell', () => {
    render(<ChoiceGroup label="Couleur" options={COLORS} selectedIndex={0} />);
    screen.getAllByRole('radio')[0].focus();

    fireEvent.keyDown(document.activeElement, { key: 'ArrowRight' });

    expect(document.activeElement).toBe(screen.getByRole('radio', { name: '? Au hasard' }));
  });
});
