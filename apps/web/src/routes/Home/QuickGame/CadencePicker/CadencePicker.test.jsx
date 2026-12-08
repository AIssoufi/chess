import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { CADENCES } from '../constants.js';
import { CadencePicker } from './CadencePicker.jsx';

/**
 * A caller that keeps the choice of the picker, as the quick game does.
 *
 * @param {{ initialIndex: number }} props
 */
function KeptPicker({ initialIndex }) {
  const [selectedIndex, setSelectedIndex] = useState(initialIndex);
  return (
    <CadencePicker
      label="Cadence"
      options={CADENCES}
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

describe('CadencePicker', () => {
  it('lists the time controls as radios of a named group', () => {
    render(<CadencePicker label="Cadence" options={CADENCES} selectedIndex={1} />);

    expect(screen.getByRole('radiogroup', { name: 'Cadence' })).not.toBeNull();
    expect(screen.getByRole('radio', { name: '3+2 Blitz' }).getAttribute('aria-checked')).toBe(
      'true'
    );
    expect(readRadios()).toEqual([
      '1+0 Bullet',
      '*3+2 Blitz',
      '10+0 Rapide',
      '30+0 Classique',
      '∞ Sans limite',
    ]);
  });

  it('keeps the chosen radio alone in the tab order', () => {
    render(<CadencePicker label="Cadence" options={CADENCES} selectedIndex={3} />);

    expect(screen.getAllByRole('radio').map(({ tabIndex }) => tabIndex)).toEqual([
      -1, -1, -1, 0, -1,
    ]);
  });

  it('chooses the radio that a click chooses', () => {
    const onSelect = vi.fn();
    render(
      <CadencePicker label="Cadence" options={CADENCES} selectedIndex={1} onSelect={onSelect} />
    );

    fireEvent.click(screen.getByRole('radio', { name: '30+0 Classique' }));

    expect(onSelect).toHaveBeenCalledExactlyOnceWith(3);
  });

  it('chooses the next radio with an arrow and moves the focus to it', () => {
    render(<KeptPicker initialIndex={1} />);
    screen.getByRole('radio', { name: '3+2 Blitz' }).focus();

    fireEvent.keyDown(document.activeElement, { key: 'ArrowRight' });

    const rapid = screen.getByRole('radio', { name: '10+0 Rapide' });
    expect(rapid.getAttribute('aria-checked')).toBe('true');
    expect(document.activeElement).toBe(rapid);
    expect(rapid.tabIndex).toBe(0);
  });

  it('goes round to the last radio from the first one', () => {
    render(<KeptPicker initialIndex={0} />);
    screen.getByRole('radio', { name: '1+0 Bullet' }).focus();

    fireEvent.keyDown(document.activeElement, { key: 'ArrowLeft' });

    expect(document.activeElement.textContent).toBe('∞ Sans limite');
  });

  it('lets the keys that choose nothing through', () => {
    const onSelect = vi.fn();
    render(
      <CadencePicker label="Cadence" options={CADENCES} selectedIndex={1} onSelect={onSelect} />
    );

    const isDefaultKept = fireEvent.keyDown(screen.getByRole('radio', { name: '3+2 Blitz' }), {
      key: 'Tab',
    });

    expect(isDefaultKept).toBe(true);
    expect(onSelect).not.toHaveBeenCalled();
  });

  it('keeps the first radio in the tab order when none is chosen', () => {
    render(<CadencePicker label="Cadence" options={CADENCES} selectedIndex={-1} />);

    expect(screen.getAllByRole('radio').map(({ tabIndex }) => tabIndex)).toEqual([
      0, -1, -1, -1, -1,
    ]);
    expect(screen.queryByRole('radio', { checked: true })).toBeNull();
  });

  it('chooses without a callback and without failing', () => {
    render(<CadencePicker label="Cadence" options={CADENCES} selectedIndex={1} />);

    const blitz = screen.getByRole('radio', { name: '3+2 Blitz' });
    fireEvent.click(blitz);
    fireEvent.keyDown(blitz, { key: 'End' });

    expect(blitz.getAttribute('aria-checked')).toBe('true');
  });

  it.each([
    ['no props', {}],
    ['null options', { options: null }],
    ['options given as a string', { options: '3+2' }],
  ])('renders an empty group for %s', (_case, props) => {
    render(<CadencePicker {...props} />);

    expect(screen.getByRole('radiogroup').childElementCount).toBe(0);
  });
});
