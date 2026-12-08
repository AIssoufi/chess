import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SwitchRow } from './SwitchRow.jsx';

/** The switch of the row. */
function getSwitch() {
  return screen.getByRole('switch');
}

describe('SwitchRow', () => {
  it('renders without props, as a switch that is off', () => {
    render(<SwitchRow />);

    expect(getSwitch().getAttribute('aria-checked')).toBe('false');
    expect(getSwitch().disabled).toBe(false);
    expect([...getSwitch().classList]).toEqual(['ec-switch', 'switch-row__switch']);
  });

  it('names its switch after the setting and describes it with the hint', () => {
    render(<SwitchRow label="Afficher les coordonnées" hint="Lettres et chiffres" />);

    const toggle = screen.getByRole('switch', { name: 'Afficher les coordonnées' });
    expect(toggle.getAttribute('type')).toBe('button');
    expect(document.getElementById(toggle.getAttribute('aria-describedby')).textContent).toBe(
      'Lettres et chiffres'
    );
  });

  it.each([undefined, '', null, 42])('shows no hint for %j', (hint) => {
    const { container } = render(<SwitchRow label="Promotion" hint={hint} />);

    expect(container.querySelector('.switch-row__hint')).toBeNull();
    expect(getSwitch().getAttribute('aria-describedby')).toBeNull();
  });

  it('shows the state of the setting', () => {
    render(<SwitchRow label="Promotion" isChecked />);

    expect(getSwitch().getAttribute('aria-checked')).toBe('true');
  });

  it.each([
    [false, true],
    [true, false],
  ])('asks, when on is %s, for the other state', (isChecked, next) => {
    const onChange = vi.fn();
    render(<SwitchRow label="Promotion" isChecked={isChecked} onChange={onChange} />);

    fireEvent.click(getSwitch());

    expect(onChange).toHaveBeenCalledExactlyOnceWith(next);
  });

  it('keeps its state on a press: the screen decides', () => {
    render(<SwitchRow label="Promotion" onChange={() => {}} />);

    fireEvent.click(getSwitch());

    expect(getSwitch().getAttribute('aria-checked')).toBe('false');
  });

  it('cannot change while disabled', () => {
    const onChange = vi.fn();
    render(<SwitchRow label="Réduire" isChecked isDisabled onChange={onChange} />);

    fireEvent.click(getSwitch());

    expect(getSwitch().disabled).toBe(true);
    expect(onChange).not.toHaveBeenCalled();
  });

  it('takes a press without a handler', () => {
    render(<SwitchRow label="Promotion" />);

    expect(() => fireEvent.click(getSwitch())).not.toThrow();
  });
});
